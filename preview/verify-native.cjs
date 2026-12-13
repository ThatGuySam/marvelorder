// Exercise the path that frame counts miss. The row must move with the page
// even before the scroll event, and toolbar resizes must not clear the canvas.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
    const browser = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: ["--disable-gpu"],
    });
    try {
        const page = await browser.newPage({
            viewport: { width: 430, height: 865 },
            deviceScaleFactor: 3,
            isMobile: true,
            hasTouch: true,
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto(process.argv[2] + "/phase-six/?scroll=native");
        await page.waitForSelector("body.ready");
        await page.waitForTimeout(1000);
        const result = await page.evaluate(async () => {
            const rail = document.querySelector("#rail"),
                sky = document.querySelector("#sky");
            const sizes = () => [
                rail.width,
                rail.height,
                sky.width,
                sky.height,
                rail.clientHeight,
            ];
            const before = sizes(),
                start = scrollY,
                initial = innerHeight;
            const line = document.querySelector("#releases");
            const probe = () =>
                line &&
                [...line.children].find(
                    (n) =>
                        Math.abs(n.getBoundingClientRect().top - initial / 2) <
                        80
                );
            const row = probe(),
                top = row?.getBoundingClientRect().top;
            scrollTo(0, start - 65);
            const delta = row?.getBoundingClientRect().top - top;
            const travel = scrollY - start;
            const frame = () => new Promise((r) => requestAnimationFrame(r));
            const changed = [];
            const original = Object.getOwnPropertyDescriptor(
                window,
                "innerHeight"
            );
            for (const offset of [14, 30, 48, 61, 40, 22, 0]) {
                Object.defineProperty(window, "innerHeight", {
                    configurable: true,
                    value: initial - offset,
                });
                dispatchEvent(new Event("resize"));
                await frame();
                if (JSON.stringify(before) !== JSON.stringify(sizes()))
                    changed.push(sizes());
            }
            Object.defineProperty(window, "innerHeight", original);
            return {
                before,
                delta,
                travel,
                changed,
                drift: scrollY - start - travel,
            };
        });
        console.log(result);
        assert.equal(result.changed.length, 0);
        assert.equal(result.drift, 0);
        assert.equal(result.travel, -65);
        assert.equal(result.delta, 65);
        await page.waitForTimeout(350);
        await page.screenshot({
            path: ".artifacts/ios/phone.png",
            scale: "css",
        });
        // Tap the visible artwork after movement, independently of hit-test math.
        const logo = page
            .locator("#releases > div")
            .filter({ hasText: /Jun 24, 2025/i })
            .locator("span");
        const box = await logo.boundingBox();
        const tile = await logo
            .locator("canvas")
            .boundingBox({ timeout: 4000 });
        assert(
            Math.abs(tile.width - box.width) < 1 &&
                Math.abs(tile.height - box.height) < 1
        );
        await page.touchscreen.tap(
            box.x + box.width / 2,
            box.y + box.height / 2
        );
        await page.waitForSelector("dialog.details", { timeout: 3000 });
        assert.match(page.url(), /ironheart/);
        await page.click("#close");
        await page.click("#out");
        await page.waitForFunction(
            () => document.querySelector("#reset").textContent === "75%",
            null,
            { timeout: 6000 }
        );
        assert.equal(await page.textContent("#reset"), "75%");
        await page.click("#overview");
        await page.waitForFunction(
            () =>
                document.querySelector("#releases").hidden &&
                document.querySelector("#overview").ariaLabel ===
                    "Return to timeline"
        );
        assert(await page.isHidden("#releases span"));
        await page.click("#overview");
        await page.waitForSelector("#releases span");
        assert(await page.isVisible("#releases span"));
        await page.setViewportSize({ width: 865, height: 430 });
        await page.waitForSelector("#releases", {
            state: "hidden",
            timeout: 6000,
        });
        assert(await page.isHidden("#releases span"));
        assert.deepEqual(errors, []);
        console.log(
            "PASS toolbar, synchronous row motion, zoom, overview, rotation"
        );
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
