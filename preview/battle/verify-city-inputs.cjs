const assert = require("node:assert/strict");
const savedView = (p) => new URL(p.url()).searchParams.get("city");
async function camera(page, action) {
    const before = savedView(page);
    await action();
    await page.waitForFunction(
        (old) => new URL(location.href).searchParams.get("city") !== old,
        before,
        { timeout: 4500 }
    );
    const value = savedView(page);
    assert.ok(value);
    return value
        .replace(/^court,/, "")
        .split(",")
        .map(Number);
}
async function ready(p) {
    await p.waitForSelector("[data-phase=city]:not([aria-busy])");
    await p.evaluate(() => document.fonts.ready);
}

// Small screens need all ten views within reach, even on the side
// where the pan and zoom buttons sit and in short landscape embeds.
async function checkControls(page, inspect) {
    const failures = [];
    for (const [width, height] of [
        [320, 568],
        [360, 740],
        [390, 844],
        [430, 932],
        [499, 678],
        [500, 732],
        [568, 320],
        [649, 375],
        [731, 375],
        [820, 1180],
        [844, 390],
        [884, 660],
        [1024, 768],
        [480, 460],
        [345, 460],
    ]) {
        await page.setViewportSize({ width, height });
        const issues = await page.evaluate(async () => {
            await new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve))
            );
            const problems = [];
            for (const b of document.querySelectorAll("#city button")) {
                const { left, top, right, bottom, width, height } =
                    b.getBoundingClientRect();
                const name = b.id || b.dataset.shot;
                if (
                    left < 0 ||
                    top < 0 ||
                    right > innerWidth + 0.1 ||
                    bottom > innerHeight + 0.1 ||
                    width < 43.95 ||
                    height < 43.95 ||
                    b.scrollWidth > b.clientWidth + 1
                )
                    problems.push(
                        name +
                            " dimensions " +
                            [
                                left,
                                top,
                                right,
                                bottom,
                                width,
                                height,
                                b.scrollWidth,
                            ].join(" ")
                    );
                for (const u of [0.18, 0.5, 0.82])
                    for (const v of [0.25, 0.75]) {
                        const hit = document.elementFromPoint(
                            left + width * u,
                            top + height * v
                        );
                        if (!b.contains(hit))
                            problems.push(
                                name +
                                    " blocked by " +
                                    (hit?.id ||
                                        hit?.dataset?.shot ||
                                        hit?.tagName)
                            );
                    }
            }
            if (document.body.scrollWidth > innerWidth + 1)
                problems.push("horizontal overflow");
            const bars = [
                ".cityViews",
                ".cityTools",
                ".cityActions",
                "#cityBack",
                ".cityTop h2",
            ].map((q) => document.querySelector(q).getBoundingClientRect());
            for (let i = 0; i < bars.length; i++)
                for (let j = i + 1; j < bars.length; j++) {
                    const a = bars[i],
                        b = bars[j];
                    if (
                        Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
                        Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)
                    )
                        problems.push("overlap " + i + " + " + j);
                }
            return [...new Set(problems)];
        });
        if (issues.length || [320, 568, 844].includes(width))
            await inspect(page, "layout-" + width);
        if (issues.length) failures.push([width, height, issues]);
    }
    assert.deepEqual(failures, []);
}
async function interaction(browser, url, { observe, inspect }) {
    const page = await browser.newPage({
        viewport: { width: 1070, height: 680 },
        reducedMotion: "reduce",
    });
    await observe(page);
    const fetched = [];
    page.on("request", (r) => fetched.push(r.url().split("/").pop()));
    page.setDefaultTimeout(11000);
    try {
        await page.goto(url);
        await page.waitForSelector("[data-phase=orbit]");
        assert.ok(
            !fetched.some((f) => f.endsWith(".webp")),
            "No city textures on a plain globe"
        );
        await page.click("button.pin.capital");
        await page.waitForSelector(".pin.capital.on");
        await page.locator(".pin.capital").hover();
        await page.waitForFunction(
            () => performance.getEntriesByName("doomstadt-prepared").length > 0
        );
        for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -132);
        await page.click("#allow");
        await ready(page);
        assert.equal(savedView(page), "skyline");
        assert.equal(
            fetched.filter((f) => f === "doomstadt-worker.js").length,
            1
        );
        // No angle is written while circling. Pausing should preserve the
        // current angle rather than returning to the named starting position.
        const play = page.locator("#cityOrbit");
        await page.keyboard.press("h");
        assert.ok(await play.isHidden());
        assert.equal(
            await page.evaluate(() => document.activeElement.id),
            "stage"
        );
        await page.keyboard.press("Tab");
        assert.ok(await play.isVisible());
        assert.equal(await play.getAttribute("aria-pressed"), "false");
        await play.click();
        const skyline = page.locator('[data-shot="skyline"]');
        await page.waitForTimeout(800);
        assert.equal(await skyline.getAttribute("aria-pressed"), "true");
        assert.equal(await play.getAttribute("aria-pressed"), "true");
        assert.equal(savedView(page), "skyline");
        const paused = await camera(page, () => play.click());
        assert.equal(await play.getAttribute("aria-pressed"), "false");
        assert.equal(await skyline.getAttribute("aria-pressed"), "true");
        assert.ok(paused[0] > -0.738 && paused[0] < -0.72);
        assert.equal(paused[2], 2296);
        await play.click();
        await page.mouse.click(536, 343);
        assert.equal(await play.getAttribute("aria-pressed"), "false");
        await camera(page, () => page.keyboard.press("Home"));
        const drag = async () => {
            await page.mouse.move(530, 346);
            await page.mouse.down();
            await page.mouse.move(602, 389, { steps: 4 });
            await page.mouse.up();
        };
        const a = await camera(page, drag);
        assert.ok(a[0] < -0.8 && a[1] > 0.07);
        await page.click("#cityPan");
        const b = await camera(page, drag);
        assert.equal(a[0], b[0]);
        assert.ok(Math.hypot(b[3] - a[3], b[5] - a[5]) > 10);
        await page.keyboard.press("p");
        assert.equal(
            await page.getAttribute("#cityPan", "aria-pressed"),
            "false"
        );
        const c = await camera(page, () =>
            page.keyboard.press("Shift+ArrowRight")
        );
        assert.equal(c[0], b[0]);
        assert.notEqual(c[3], b[3]);
        const view = savedView(page);
        await page.click("#cityDusk");
        await page.waitForFunction(() =>
            location.search.includes("tower=dark")
        );
        assert.equal(savedView(page), view);
        await page.click("#cityDusk");
        await page.waitForFunction(() => !location.search.includes("tower="));
        assert.equal(savedView(page), view);
        await page.mouse.move(530, 346);
        const d = await camera(page, () => page.mouse.wheel(0, -110));
        assert.ok(d[2] < c[2]);
        const e = await camera(page, () => page.click("#cityPlus"));
        assert.ok(e[2] < d[2]);
        const f = await camera(page, () => page.click("#cityMinus"));
        assert.ok(Math.abs(f[2] - d[2]) < 0.001);
        await camera(page, () => page.keyboard.press("Home"));
        assert.equal(savedView(page), "skyline");
        const tap = await camera(page, () => page.mouse.dblclick(535, 340));
        assert.ok(tap[2] < 1000 && Math.hypot(tap[3], tap[5]) < 110);
        await camera(page, () => page.click('[data-shot="market"]'));
        const close = await camera(page, () => page.mouse.dblclick(535, 340));
        assert.ok(
            Math.abs(close[2] - 82 * 0.42) < 0.001,
            "Zoom toward a market stall"
        );
        const detail = await camera(page, () => page.mouse.dblclick(535, 340));
        assert.equal(detail[2], 18);
        await ready(page);
        await page.waitForTimeout(300);
        await inspect(page, "market-detail");
        await camera(page, () => page.keyboard.press("Home"));
        const up = await camera(page, () => page.keyboard.press("r"));
        assert.equal(up[4], 135);
        const fast = await camera(page, () => page.keyboard.press("Shift+f"));
        assert.equal(fast[4], 70);
        const forward = await camera(page, () => page.keyboard.press("w"));
        assert.ok(Math.abs(Math.hypot(forward[3], forward[5]) - 16) < 0.001);
        const back = await camera(page, () => page.keyboard.press("s"));
        assert.ok(Math.hypot(back[3], back[5]) < 0.001);
        await play.click();
        await camera(page, () => page.click('[data-shot="court"]'));
        assert.ok(await play.isVisible());
        assert.equal(await play.getAttribute("aria-pressed"), "true");
        await camera(page, () => page.keyboard.press("ArrowLeft"));
        assert.equal(await play.getAttribute("aria-pressed"), "false");
        const court = savedView(page);
        assert.match(court, /^court,/);
        await page.click("#cityShare");
        const link = await page.inputValue("#code");
        assert.equal(new URL(link).searchParams.get("city"), court);
        await page.waitForFunction(
            () => document.querySelector("#preview img").naturalWidth >= 900
        );
        const size = await page.evaluate(
            async () =>
                (
                    await (
                        await fetch(document.querySelector("#download").href)
                    ).blob()
                ).size
        );
        assert.ok(size > 50000, "The exported image contains a rendered court");
        await page.click("#copyEmbed");
        assert.match(
            await page.inputValue("#code"),
            /city=court,.*embed=1#doomstadt/
        );
        await page.click("#dismiss");
        await page.click("#cityInfo");
        assert.ok(await page.isVisible("#cityNotes"));
        await page.click("#dismiss");
        await page.keyboard.press("Escape");
        await page.waitForSelector("#enterCity");
        assert.equal(savedView(page), null);
        await page.goForward();
        await ready(page);
        assert.equal(savedView(page), court);
        await camera(page, () => page.keyboard.press("Home"));
        await checkControls(page, inspect);
        console.log(
            "PASS pin zoom, orbit, play/pause, hand, keyboard, focus, still, custom court link and 15 layouts"
        );
    } finally {
        await page.close();
    }
}
module.exports = async (browser, url, options) => {
    await interaction(browser, url, options);
    await touch(browser, url, options);
    await returnWhileLoading(browser, url, options);
};
async function touch(browser, url, { observe }) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
    });
    await observe(page);
    page.setDefaultTimeout(9000);
    try {
        await page.goto(url);
        await page.tap("#explore");
        await page.tap("#tourCity");
        await page.tap("#allow");
        await ready(page);
        await page.touchscreen.tap(195, 404);
        await page.waitForSelector("#cityBack", { state: "hidden" });
        assert.ok(await page.isVisible("[data-phase=city]"));
        assert.ok(await page.isVisible(".cityBottom a"));
        assert.ok(await page.isHidden(".cityTools"));
        await page.touchscreen.tap(195, 404);
        await page.waitForSelector("#cityBack");
        assert.equal(savedView(page), "skyline");
        // A one-finger double tap picks the tower, never browser zoom.
        const aim = await camera(page, async () => {
            await page.touchscreen.tap(195, 404);
            await page.touchscreen.tap(195, 404);
        });
        assert.ok(aim[2] < 1000);
        await camera(page, () => page.tap('[data-shot="skyline"]'));
        if (browser.browserType().name() === "chromium") {
            const client = await page.context().newCDPSession(page);
            const send = (type, ...points) =>
                client.send("Input.dispatchTouchEvent", {
                    type,
                    touchPoints: points.map(([x, y], id) => ({ id, x, y })),
                });
            const moved = await camera(page, async () => {
                await send("touchStart", [130, 354], [260, 354]);
                await send("touchMove", [92, 380], [300, 380]);
                await send("touchMove", [89, 390], [314, 390]);
                await send("touchEnd");
            });
            assert.ok(
                Math.abs(moved[2] - (2296 * 130) / 225) < 0.1,
                "Pinch follows the change in span"
            );
            assert.ok(
                moved[4] > 119 && Math.abs(moved[0] + 0.738) < 0.001,
                "A moving pinch also pans"
            );
            await camera(page, () => page.tap('[data-shot="skyline"]'));
            const orbit = await camera(page, async () => {
                await send("touchStart", [120, 350]);
                await send("touchMove", [188, 346]);
                await send("touchMove", [217, 340]);
                await send("touchEnd");
            });
            assert.ok(orbit[0] < -0.9);
            // Re-enter through a two-finger zoom on the globe. Pick a
            // bearing where both fingertips start on the planet itself.
            await page.tap("#cityBack");
            await page.waitForSelector("#explore");
            await page.tap("button.capital");
            await page.waitForSelector(".capital.on");
            const pair = await page.evaluate(() => {
                const r = document
                    .querySelector(".capital.on")
                    .getBoundingClientRect();
                const x = r.left + r.width / 2,
                    y = r.top + r.height / 2;
                for (let i = 0; i < 12; i++) {
                    const a = (i * Math.PI) / 12;
                    const tips = [-1, 1].map((s) => [
                        x + s * 28 * Math.cos(a),
                        y + s * 28 * Math.sin(a),
                    ]);
                    if (
                        tips.every((t) =>
                            document.elementFromPoint(...t)?.closest("#stage")
                        )
                    )
                        return [x, y, a];
                }
                return null;
            });
            assert.ok(pair, "Two-finger gesture over selected pin");
            const [x, y, angle] = pair;
            const tips = (r) =>
                [-1, 1].map((s) => [
                    x + s * r * Math.cos(angle),
                    y + s * r * Math.sin(angle),
                ]);
            await send("touchStart", ...tips(28));
            for (const r of [41, 63, 88, 104, 127, 141])
                await send("touchMove", ...tips(r));
            await send("touchEnd");
            await ready(page);
            assert.equal(savedView(page), "skyline");
            await client.detach();
        }
        await page.tap("#cityBack");
        await page.waitForSelector("#explore");
        assert.equal(savedView(page), null);
        console.log(
            "PASS Explore, hide/show controls, double tap, return" +
                (browser.browserType().name() === "chromium"
                    ? ", touch orbit, moving pinch and zooming through the selected pin"
                    : "")
        );
    } finally {
        await page.close();
    }
}
async function returnWhileLoading(browser, url, { observe }) {
    const p = await browser.newPage({
        viewport: { width: 920, height: 656 },
        reducedMotion: "reduce",
    });
    await observe(p);
    let resume;
    const pause = new Promise((r) => {
        resume = r;
    });
    await p.route("**/doomstadt-worker.js", async (route) => {
        await pause;
        await route.continue();
    });
    try {
        await p.goto(url + "?city=gate&tower=dark#doomstadt", {
            waitUntil: "domcontentloaded",
        });
        await p.click("#allow");
        await p.waitForSelector("body[data-city=entering]");
        await p.click("#cityBack");
        resume();
        await p.waitForSelector("#enterCity");
        await p.waitForFunction(
            () => performance.getEntriesByName("doomstadt-prepared").length > 0
        );
        assert.ok(await p.isHidden("#city"));
        assert.equal(savedView(p), null);
        await p.click("#enterCity");
        await ready(p);
        assert.equal(savedView(p), "skyline");
        console.log(
            "PASS cancel during worker startup and reuse without stale navigation"
        );
    } finally {
        resume();
        await p.close();
    }
}
