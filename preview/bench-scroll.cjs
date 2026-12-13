// Run against a local /timeline mount, once per build. Synthetic fast scroll,
// not a device FPS claim. Use the same Chromium, hardware and load for both.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2];
const wide = process.argv.includes("--wide");

async function measure(page) {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base + "/phase-six/?scroll=native");
    await page.waitForSelector("body.ready");
    await page.waitForTimeout(900);
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const result = await page.evaluate(
        async (distance) => {
            const start = scrollY,
                frames = [];
            const frame = () =>
                new Promise((resolve) => requestAnimationFrame(resolve));
            const t0 = await frame();
            let previous = t0,
                travel = 0;
            do {
                const now = await frame();
                frames.push(now - previous);
                previous = now;
                travel = Math.max(travel, start - scrollY);
                const fraction = Math.min(1, (now - t0) / 3600);
                scrollTo(0, start - distance * Math.sin(Math.PI * fraction));
            } while (previous - t0 < 3600);
            frames.sort((a, b) => a - b);
            return {
                fps: Math.round((frames.length * 10000) / (previous - t0)) / 10,
                p95ms: Math.round(frames[Math.floor(0.95 * frames.length)]),
                travel,
                start,
            };
        },
        wide ? 12800 : 9600
    );
    await page.waitForTimeout(800);
    assert(result.travel > (wide ? 12000 : 9000));
    assert(Math.abs((await page.evaluate(() => scrollY)) - result.start) < 2);
    assert.deepEqual(errors, []);
    console.log(result);
}
(async () => {
    const browser = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: ["--disable-gpu"],
    });
    try {
        await measure(
            await browser.newPage({
                viewport: wide
                    ? { width: 430, height: 932 }
                    : { width: 390, height: 844 },
                deviceScaleFactor: 3,
                isMobile: true,
                hasTouch: true,
            })
        );
    } finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
