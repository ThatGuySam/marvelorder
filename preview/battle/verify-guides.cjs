const assert = require("node:assert/strict");
const sharp = require("sharp");

const site = "https://marvelorder.com/battleworld/";
const phone = { width: 390, height: 844 };
const steps = (p) =>
    p.evaluate(
        () =>
            new Promise((resolve) =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve))
                )
            )
    );

async function ready(page) {
    await page.waitForSelector("[data-phase=orbit]");
    await page.evaluate(() => document.fonts.ready);
    await steps(page);
}

async function range(page, selector, value) {
    await page.locator(selector).evaluate((input, v) => {
        input.value = v;
        input.dispatchEvent(new Event("input", { bubbles: true }));
    }, String(value));
    await steps(page);
}

async function photograph(page) {
    await page.click("#share");
    await page.waitForSelector("#download");
    const link = await page.inputValue("#code");
    assert.ok(link.startsWith(site), link);
    const caption = await page.textContent("#caption");
    assert.match(caption, /AI-assisted.*MarvelOrder.*Not affiliated/);
    const alt = await page.textContent("#description");
    assert.equal(await page.getAttribute("#preview img", "alt"), alt);
    const url = await page.getAttribute("#download", "href");
    // Fetch the generated local blob, not a substitute stock image.
    const data = await page.evaluate(async (url) => {
        const blob = await (await fetch(url)).blob();
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(blob);
        });
    }, url);
    assert.match(data, /^data:image\/png;base64,/);
    const png = Buffer.from(data.split(",")[1], "base64");
    const { width, height } = await sharp(png).metadata();
    assert.ok(width > 250 && height > 200, "Tiny still");
    const stats = await sharp(png).stats();
    assert.ok(stats.channels[1].stdev > 20, "Blank still");
    await page.click("#copyEmbed");
    const embed = await page.inputValue("#code");
    assert.ok(embed.startsWith('<iframe title="Battleworld"'));
    assert.ok(embed.includes("embed=1"));
    await page.click("#dismiss");
    return { link, embed, caption, alt, png };
}

async function geometry(page) {
    return page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        return {
            width: innerWidth,
            scroll: document.documentElement.scrollWidth,
            canvas: r("canvas").width,
            guide: r("#guide").top,
            compare: r("#comparison").width,
            hit: [
                ...document.querySelectorAll("button.annotation:not([hidden])"),
            ].map((el) => {
                const { x, y, width, height } = el.getBoundingClientRect();
                return (
                    document.elementFromPoint(x + width / 2, y + height / 2) ===
                    el
                );
            }),
        };
    });
}

async function embeddedArticle(browser, origin, markup, errors) {
    const article = await browser.newPage({
        viewport: { width: 360, height: 800 },
        reducedMotion: "reduce",
    });
    await require("./verify-spoilers.cjs").beforeCutoff(article);
    article.on("pageerror", (e) => errors.push(e.message));
    try {
        // Mount a real iframe in an unrelated article. The page author
        // has a text input focused before lazy loading the globe.
        await article.setContent(
            '<body style="margin:0"><input aria-label="Article" /><div></div></body>'
        );
        await article.focus("input");
        await article.evaluate((html) => {
            document.querySelector("div").innerHTML = html;
        }, markup.replace(site, origin));
        const iframe = await article.waitForSelector("iframe");
        const frame = await iframe.contentFrame();
        await ready(frame);
        assert.ok(
            await article.evaluate(
                () => document.activeElement.tagName === "INPUT"
            ),
            "The embed stole focus"
        );
        assert.ok(await frame.isVisible("#frameGate"));
        assert.doesNotMatch(
            await frame.innerText("body"),
            /Savage Land|Helios|Reed/
        );
        assert.ok((await iframe.boundingBox()).height >= 640);
        await frame.click("#allow");
        await steps(frame);
        assert.match(await frame.innerText("#guideBody"), /Helios/);
        assert.deepEqual((await geometry(frame)).hit, [true, true, true]);
        const parentLink = new URL(
            await frame.getAttribute("header a", "href")
        );
        assert.equal(parentLink.searchParams.get("embed"), null);
        assert.equal(parentLink.searchParams.get("step"), "film-3");
    } finally {
        await article.close();
    }
}

// Measure the actual rendered pixels after free movement. Ignore controls
// and allow for a fraction of a pixel of pose rounding on sharp ledges.
async function surfacePatch(page) {
    await steps(page);
    const png = await page.screenshot({ scale: "css" });
    return sharp(png)
        .extract({ left: 55, top: 285, width: 265, height: 240 })
        .resize(80, 80)
        .removeAlpha()
        .raw()
        .toBuffer();
}

async function verifyFallbacks(browser, origin) {
    for (const javaScriptEnabled of [false, true]) {
        const page = await browser.newPage({
            viewport: phone,
            javaScriptEnabled,
        });
        try {
            if (javaScriptEnabled) {
                await page.addInitScript(() => {
                    const original = HTMLCanvasElement.prototype.getContext;
                    HTMLCanvasElement.prototype.getContext = function (
                        type,
                        ...args
                    ) {
                        return type.includes("webgl")
                            ? null
                            : original.call(this, type, ...args);
                    };
                });
            }
            await page.goto(origin + "?embed=1&explore=mystery");
            const still = page.locator("#stillView img");
            await still.waitFor({ state: "visible", timeout: 10000 });
            assert.ok(
                await still.evaluate((img) =>
                    img.decode().then(() => img.naturalWidth > 300)
                )
            );
            assert.ok(!(await page.isVisible("#stage")));
            assert.ok(!(await page.isVisible("#consent")));
            assert.doesNotMatch(
                await page.innerText("body"),
                /Savage Land|Helios|Reed/
            );
        } finally {
            await page.close();
        }
    }
    console.log("PASS script-free and WebGL-free article fallbacks");
}

async function narrowSlice(page) {
    for (const viewport of [
        { width: 320, height: 568 },
        { width: 568, height: 320 },
        phone,
    ]) {
        await page.setViewportSize(viewport);
        await page.waitForFunction(
            (w) =>
                innerWidth === w &&
                document.querySelector("canvas").clientWidth === w,
            viewport.width
        );
        await steps(page);
        const report = await page.evaluate(() => {
            const el = (s) => document.querySelector(s).getBoundingClientRect();
            const upper = el("nav").bottom;
            const lower = Math.min(
                el("footer").top,
                el("#guide").left < innerWidth / 2 &&
                    el("#guide").right > innerWidth / 2
                    ? el("#guide").top
                    : innerHeight
            );
            const offscreen = [
                ...document.querySelectorAll(
                    "#guideBody input,#guideBody button"
                ),
            ].filter((control) => {
                const r = control.getBoundingClientRect();
                return !control.contains(
                    document.elementFromPoint(
                        r.left + r.width / 2,
                        r.top + r.height / 2
                    )
                );
            });
            return {
                room: lower - upper,
                missed: offscreen.map((el) => el.textContent || el.ariaLabel),
            };
        });
        assert.ok(
            report.room > 155,
            "Cutaway disappeared at width " + viewport.width
        );
        assert.deepEqual(
            report.missed,
            [],
            "Hidden cutaway actions at width " + viewport.width
        );
    }
}

async function verifyGuides(browser, origin, settledShot) {
    await verifyFallbacks(browser, origin);
    const page = await browser.newPage({
        viewport: phone,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
    });
    await require("./verify-spoilers.cjs").beforeCutoff(page);
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
    });
    const snap = (name) => settledShot(page, name, "css");
    const visit = async (query) => {
        await page.goto(origin + query);
        await ready(page);
    };
    const start = async (name) => {
        await page.click("#explore");
        await page.click('[data-mode="' + name + '"]');
        await steps(page);
    };
    const action = (label) =>
        page
            .locator("#guide")
            .getByRole("button", { name: label, exact: true })
            .click();
    try {
        await visit("?finish=metal&pins=0");
        await page.click("#index");
        assert.equal(await page.locator("#rows button").count(), 48);
        assert.equal(await page.locator(".pin.film").count(), 0);
        await page.fill("#list input", "Helios");
        assert.equal(await page.locator("#rows button").count(), 0);
        await page.click("#dismiss");
        await page.click("#notes");
        assert.doesNotMatch(
            await page.innerText("#journal"),
            /Helios|Savage Land|Hulks|Reed/
        );
        await page.click("#dismiss");

        await page.mouse.move(152, 391);
        await page.mouse.down();
        await page.mouse.move(219, 429);
        await page.mouse.up();
        await page.keyboard.press("ArrowLeft");
        await page.mouse.move(234, 401);
        if (browser.browserType().name() === "webkit") await page.tap("#plus");
        else await page.mouse.wheel(0, -135);
        await page.waitForFunction(
            () =>
                new URLSearchParams(location.search)
                    .get("pose")
                    ?.split(",")[3] > 1
        );
        const before = await surfacePatch(page);
        const free = await photograph(page);
        assert.equal(free.link, page.url().replace(origin, site));
        assert.doesNotMatch(free.alt, /Dots/);
        await visit(free.link.slice(site.length));
        const reopened = await surfacePatch(page);
        const error =
            before.reduce((sum, x, i) => sum + Math.abs(x - reopened[i]), 0) /
            before.length;
        assert.ok(
            error < 1,
            "Camera changed on reload, mean channel error " + error
        );
        await page.click("#reset");
        assert.equal(new URL(page.url()).searchParams.get("pose"), null);
        console.log(
            "PASS free drag, zoom and keyboard share round trip, mean channel difference",
            error.toFixed(3)
        );

        await start("reconstruction");
        await page.locator("#archive img").evaluate((img) => img.decode());
        // The menu item sits over the ring. Park the cursor off it so
        // WebKit captures the same border before comparing both hosts.
        await page.mouse.move(2, 2);
        await snap("guide-earlier");
        await page.click("#stripe");
        const slider = page.locator("#divider input");
        const box = await slider.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.66);
        await page.mouse.down();
        await page.mouse.move(
            box.x + box.width * 0.27,
            box.y + box.height * 0.66,
            { steps: 4 }
        );
        await page.mouse.up();
        assert.ok(
            Math.abs(+(await slider.inputValue()) - 27) < 4,
            "Drag failed to move the comparison"
        );
        await range(page, "#divider input", 42);
        await slider.focus();
        await page.keyboard.press("ArrowRight");
        assert.equal(await slider.inputValue(), "43");
        await page.click("#color");
        const comparison = await photograph(page);
        assert.match(comparison.link, /step=split-43/);
        await visit(comparison.link.slice(site.length));
        assert.equal(await slider.inputValue(), "43");
        await snap("guide-swipe");
        await action("Both stills");
        for (const img of await page.locator("#pair img").all())
            await img.evaluate((el) => el.decode());
        await page.click("#dismiss");
        for (const viewport of [
            { width: 1280, height: 780 },
            { width: 360, height: 650 },
            phone,
        ]) {
            await page.setViewportSize(viewport);
            await page.waitForFunction(
                (w) =>
                    innerWidth === w &&
                    document.querySelector("canvas").clientWidth === w,
                viewport.width
            );
            await steps(page);
            const g = await geometry(page);
            assert.equal(g.scroll, viewport.width);
            assert.ok(g.compare > 215, JSON.stringify(g));
        }
        await action("See the turn");
        await action("See the back");
        assert.match(await page.innerText("#guideBody"), /invented/);
        await snap("guide-hatching");
        await action("Landmarks");
        await steps(page);
        assert.deepEqual((await geometry(page)).hit, [true, true, true]);
        await snap("guide-landmarks");
        await page.click('#annotations [aria-label="Copper shoulder"]');
        assert.match(await page.innerText("#guideBody"), /bronze/);
        console.log(
            "PASS comparison, both stills, viewport changes and landmark targets"
        );

        await action("Film names");
        assert.ok(await page.isVisible("#consent"));
        await page.click("#allow");
        await page.click('#annotations [aria-label="Fighting pits of Helios"]');
        await snap("guide-names");
        const shared = await photograph(page);
        assert.doesNotMatch(
            shared.link + shared.embed,
            /helios|savage-land|spoilers/i
        );
        assert.match(shared.link, /step=film-3/);
        await embeddedArticle(browser, origin, shared.embed, errors);
        await page.click("#index");
        await page.click("#list [data-consent]");
        await page.click("#dismiss");
        assert.ok(!(await page.isVisible("#guide")));
        assert.doesNotMatch(await page.innerText("body"), /Helios|Savage Land/);
        await visit("?finish=color#savage-land");
        assert.ok(await page.isVisible("#consent"));
        assert.ok(!(await page.isVisible("#detail")));
        await page.click("#avoid");
        assert.equal(new URL(page.url()).hash, "");
        await visit("?finish=metal#film-3");
        await page.click("#allow");
        assert.match(await page.innerText("#detail"), /Helios/);
        assert.match(
            await page.getAttribute("#detail a", "href"),
            /thedirect.com/
        );
        await page.click("#clear");
        await page.click("#index");
        await page.fill("#list input", "1602");
        await page.locator("#rows button").first().click();
        await steps(page);
        assert.equal(new URL(page.url()).searchParams.get("pose"), null);
        const selected = await surfacePatch(page);
        await page.reload();
        await ready(page);
        assert.ok(
            (await surfacePatch(page)).equals(selected),
            "The selected pin shifted after reload"
        );
        console.log(
            "PASS consent, neutral film link, article focus and pin reload"
        );

        await start("mystery");
        assert.ok(!(await page.isVisible("#consent")));
        assert.doesNotMatch(
            await page.innerText("#annotations"),
            /Savage|Greenland/
        );
        assert.deepEqual((await geometry(page)).hit, [true, true]);
        await page.tap("#annotations button[aria-label='Follow the dinosaur']");
        assert.match(await page.innerText("#guideBody"), /Savage Land/);
        await action("Back");
        await action("Follow the Hulks");
        await action("Hear the other side");
        await action("Compare them");
        await snap("guide-mystery");
        await action("The dinosaur");
        assert.match(await page.innerText("#guideBody"), /Devil Dinosaur/);
        await action("Could it be both?");
        await action("What did the director say?");
        assert.match(await page.innerText("#guideBody"), /wouldn’t confirm/);

        await start("cutaway");
        await narrowSlice(page);
        await range(page, ".depth input", 0);
        const whole = await surfacePatch(page);
        await range(page, ".depth input", 94);
        const section = await surfacePatch(page);
        assert.ok(
            whole.some((x, i) => Math.abs(x - section[i]) > 50),
            "No section appeared"
        );
        await snap("guide-cutaway");
        await action("Face the cut");
        const sliced = await photograph(page);
        assert.match(sliced.link, /step=face&cut=94/);
        assert.doesNotMatch(sliced.alt, /Dots/);
        await visit(sliced.link.slice(site.length));
        assert.equal(await page.inputValue(".depth input"), "94");
        for (const finish of ["gold", "metal", "color"]) {
            await page.click("#" + finish);
            await snap("guide-section-" + finish);
        }
        await action("Isolate slice");
        assert.equal(await page.textContent(".voidLabel"), "45%");
        await snap("guide-study");
        // Sample a band that is inside the 45% opening but filled in at
        // 30%. Keep the region clear of the numerical overlay.
        const measure = async () => {
            const label = await page.locator(".voidLabel").boundingBox();
            const { channels } = await sharp(
                await page.screenshot({ scale: "css" })
            )
                .extract({
                    left: Math.round(label.x + label.width / 2 + 61),
                    top: Math.round(label.y + label.height / 2 - 14),
                    width: 12,
                    height: 28,
                })
                .png()
                .toBuffer()
                .then((bytes) => sharp(bytes).stats());
            return channels[1].mean;
        };
        const open = await measure();
        await range(page, ".depth input", 35);
        const study = await photograph(page);
        assert.match(study.caption, /35%.*30% empty/);
        assert.match(study.link, /step=study-70/);
        await visit(study.link.slice(site.length));
        assert.equal(await page.textContent(".voidLabel"), "30%");
        await snap("guide-study-thick");
        assert.ok(
            (await measure()) > open + 12,
            "The thicker shell did not fill part of the opening"
        );
        await action("Our model");
        assert.equal(await page.inputValue(".depth input"), "27.5");
        await steps(page);
        assert.ok(
            Math.abs((await measure()) - open) < 2,
            "Reset did not restore the modeled hollow"
        );
        await action("Back to globe");
        await action("Under the rim");
        await action("Return to slice");
        assert.equal(await page.inputValue(".depth input"), "94");
        assert.deepEqual(errors, []);
        console.log(
            "PASS mystery choices, cutaway, rim and three section finishes"
        );
    } finally {
        await page.close();
    }
}

module.exports = verifyGuides;
module.exports.photograph = photograph;
