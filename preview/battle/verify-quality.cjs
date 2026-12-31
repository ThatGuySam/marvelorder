const assert = require("node:assert/strict");

module.exports = async (browser, url) => {
    for (const phone of [true, false]) {
        const page = await browser.newPage({
            viewport: phone
                ? { width: 390, height: 844 }
                : { width: 1920, height: 1080 },
            deviceScaleFactor: phone ? 3 : 2,
            isMobile: phone,
            hasTouch: phone,
            reducedMotion: "reduce",
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => {
            if (m.type() === "error" || /GL_INVALID|WebGL:/.test(m.text()))
                errors.push(m.text());
        });
        try {
            await page.addInitScript(() => {
                window.framesDrawn = [];
                const proto = WebGL2RenderingContext.prototype;
                const fence = proto.fenceSync;
                proto.fenceSync = function (...args) {
                    if (
                        document.querySelector("#stage")?.dataset.phase ===
                        "city"
                    )
                        framesDrawn.push([
                            Math.round(performance.now()),
                            this.drawingBufferWidth,
                            this.drawingBufferHeight,
                        ]);
                    return fence.apply(this, args);
                };
            });
            const frames = () => page.evaluate(() => window.framesDrawn);
            async function settled() {
                await page.waitForFunction(
                    () =>
                        framesDrawn.length >= 4 &&
                        performance.now() - framesDrawn.at(-1)[0] > 800
                );
                const shots = await frames();
                const last = shots.at(-1);
                console.log(
                    phone ? "Phone" : "Desktop",
                    shots.length,
                    "frames",
                    shots[0].slice(1).join("x"),
                    "to",
                    last.slice(1).join("x"),
                    "in",
                    last[0] - shots[0][0],
                    "ms"
                );
                assert.ok(last[1] * last[2] <= 3840 * 2160);
                assert.ok(last[1] >= shots[0][1]);
                await page.waitForTimeout(250);
                assert.equal((await frames()).length, shots.length);
                return last;
            }
            await require("./verify-spoilers.cjs").beforeCutoff(page);
            await page.goto(url + "?city=skyline#doomstadt");
            await page.click("#allow");
            await page.waitForSelector("[data-phase=city]:not([aria-busy])");
            await settled();
            if (process.env.CITY_SHOTS)
                await page.screenshot({
                    path:
                        process.env.CITY_SHOTS +
                        (phone ? "/phone.png" : "/desktop.png"),
                });
            await page.evaluate(() => (window.framesDrawn = []));
            await page.click("#cityOrbit");
            await page.waitForFunction(() => framesDrawn.length >= 25);
            const moving = await frames();
            console.log(
                "Orbit",
                Array.from(new Set(moving.map((f) => f[1] + "x" + f[2]))).join(
                    ", "
                )
            );
            await page.evaluate(() => {
                document.querySelector("#cityOrbit").click();
                window.framesDrawn = [];
            });
            const rest = await settled();
            assert.ok(rest[1] >= moving.at(-1)[1]);
            await page.evaluate(() => {
                document.querySelector("[data-shot=court]").click();
                window.framesDrawn = [];
            });
            await settled();
            await page.click("#cityShare");
            await page.waitForSelector("#download");
            assert.deepEqual(errors, []);
        } finally {
            await page.close();
        }
    }
};
