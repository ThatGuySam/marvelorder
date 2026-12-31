const assert = require("node:assert/strict");
const { join } = require("node:path");
const output = process.env.CITY_SHOTS;

async function shot(page, name) {
    if (output)
        await page.screenshot({
            path: join(output, "gallery-" + name + ".png"),
        });
}

async function frames(page) {
    const result = await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
            [...document.images].map((img) => {
                img.loading = "eager";
                return img.decode();
            })
        );
        return {
            clipped: document.documentElement.scrollWidth - innerWidth,
            images: [...document.images].map((img) => [
                img.getAttribute("src"),
                img.naturalWidth - Number(img.getAttribute("width")),
                img.naturalHeight - Number(img.getAttribute("height")),
            ]),
            missing: document.body.innerText.includes("{{"),
            n: document.querySelectorAll(".cityFiles a[download]").length,
            urls: [...document.querySelectorAll("a")]
                .map((a) => a.href)
                .filter((href) => href.includes("?city=")),
        };
    });
    assert.equal(result.clipped, 0);
    assert.equal(result.missing, false);
    assert.equal(result.n, 3);
    assert.equal(result.images.length, 15);
    assert.equal(
        result.images.filter(([name]) => name.startsWith("tile-")).length,
        12
    );
    for (const [file, dx, dy] of result.images)
        assert.deepEqual([dx, dy], [0, 0], file);
    const { decodeVisit } = await import("./doomstadt/camera.js");
    assert.equal(result.urls.length, 13);
    for (const href of result.urls) {
        const url = new URL(href);
        assert.equal(url.hash, "#doomstadt");
        assert.ok(decodeVisit(url.searchParams.get("city")), url.href);
    }
}

async function exercise(page, width) {
    await page.setViewportSize({ width, height: width > 768 ? 900 : 844 });
    await page.mouse.move(1, 1);
    await page.evaluate(() => scrollTo(0, 0));
    await frames(page);
    await shot(page, width);
    await page
        .locator("#pair")
        .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.click('[data-position="100"]');
    assert.ok(
        await page
            .locator("#pair")
            .evaluate((el) => el.classList.contains("only"))
    );
    await page.click('[data-position="0"]');
    const input = page.locator("#pair input");
    assert.equal(await input.inputValue(), "0");
    await input.press("ArrowRight");
    assert.equal(await input.inputValue(), "1");
    assert.equal(
        await input.getAttribute("aria-valuetext"),
        "1% dusk, 99% daylight"
    );
    await input.press("End");
    assert.equal(await input.inputValue(), "100");
    await page.click('[data-position="50"]');
    assert.equal(await input.inputValue(), "50");
    const { x, y, width: w, height: h } = await input.boundingBox();
    const range = async (f) => {
        const v = Number(await input.inputValue());
        assert.ok(
            Math.abs(v - 100 * f) < 3,
            "range expected " + f + " got " + v
        );
    };
    if (width <= 390) {
        await page.touchscreen.tap(x + w * 0.72, y + h / 2);
        await range(0.72);
        await page.click('[data-position="50"]');
    }
    await page.mouse.move(x + w * 0.5, y + h / 2);
    await page.mouse.down();
    await page.mouse.move(x + w * 0.26, y + h / 2, { steps: 6 });
    await page.mouse.up();
    await range(0.26);
    await page.click('[data-position="50"]');
    // Keep the mouse in the margin. Otherwise the scroll below can leave
    // a hover outline on a different photograph in each browser capture.
    await page.mouse.move(1, 1);
    await shot(page, "pair-" + width);
    await page
        .locator("#studies article")
        .first()
        .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await shot(page, "studies-" + width);
    await page.locator("#models").scrollIntoViewIfNeeded();
    await shot(page, "models-" + width);
}

async function fallback(browser, url, options) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        ...options,
    });
    try {
        if (options.javaScriptEnabled !== false)
            await page.addInitScript(() => {
                const create = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function (
                    name,
                    ...args
                ) {
                    return name === "webgl2"
                        ? null
                        : create.call(this, name, ...args);
                };
            });
        await page.goto(url + "?city=skyline#doomstadt");
        const a = page.locator('#stillView a[href="doomstadt.html"]');
        await a.waitFor({ state: "visible" });
        await page.goto(await a.evaluate((el) => el.href));
        await page.waitForSelector("#pair");
        await frames(page);
        if (options.javaScriptEnabled === false) {
            assert.ok(await page.isHidden("#pair input"));
            const left = await page.locator(".night").boundingBox();
            const right = await page.locator(".day").boundingBox();
            assert.ok(left.x + left.width <= right.x + 1);
        }
    } finally {
        await page.close();
    }
}

module.exports = async function verifyStudies(browser, url) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url() + " " + r.status());
    });
    try {
        await require("./verify-spoilers.cjs").beforeCutoff(page);
        await page.goto(url + "doomstadt.html");
        await page.waitForSelector("#pair.enabled");
        for (const width of [320, 390, 768, 1440]) await exercise(page, width);
        assert.equal(
            await page.evaluate(
                () =>
                    performance
                        .getEntriesByType("resource")
                        .filter((r) => /\.(glb|bin)$|\/orbit\.js/.test(r.name))
                        .length
            ),
            0
        );
        const link = page.locator(".caption > a").first();
        const sample = new URL(
            await link.evaluate((a) => a.href)
        ).searchParams.get("city");
        await link.click();
        await page.click("#allow");
        // The first submitted frame still has three edge samples to come.
        // Use the same settled view as the other camera comparisons.
        await require("./verify-city.cjs").settle(page);
        assert.equal(new URL(page.url()).searchParams.get("city"), sample);
        assert.equal(
            await page.evaluate(
                () =>
                    performance
                        .getEntriesByType("resource")
                        .filter((r) =>
                            /\/(tile-|study-|render-).*\.webp/.test(r.name)
                        ).length
            ),
            0
        );
        await shot(page, "interactive");
        await page.click("#cityInfo");
        await page.waitForSelector('#cityNotes a[href="doomstadt.html#tower"]');
        assert.deepEqual(errors, []);
    } finally {
        await page.close();
    }
    await fallback(browser, url, { javaScriptEnabled: false });
    await fallback(browser, url, {});
    console.log(
        "Gallery: 15 plates, 13 visits, 4 layouts, touch, mouse, keyboard, 3D link, no-JS and no-WebGL fallbacks passed."
    );
};
