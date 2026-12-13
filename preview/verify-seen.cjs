const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2];
async function check() {
    const browser = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: ["--disable-gpu"],
    });
    try {
        const context = await browser.newContext({
            viewport: { width: 393, height: 852 },
            hasTouch: true,
            reducedMotion: "reduce",
            isMobile: true,
        });
        const page = await context.newPage();
        page.setDefaultTimeout(30000);
        page.on("pageerror", (e) => console.error(e));
        // Seed from an independent copy of the original site's storage library.
        const legacy = await context.newPage();
        const seed = new URL("/legacy-test", base).href;
        await legacy.route(seed, (r) =>
            r.fulfill({ contentType: "text/html", body: "<html></html>" })
        );
        await legacy.goto(seed);
        await legacy.addScriptTag({
            path: require.resolve("localforage/dist/localforage.min.js"),
        });
        await legacy.evaluate(() => localforage.setItem("seen-1726", true));
        const title = (slug) =>
            page.goto(base + "/title/" + slug + "/?scroll=native", {
                waitUntil: "domcontentloaded",
            });
        const pressed = (value) =>
            page
                .locator('.seen-actions [aria-pressed="' + value + '"]')
                .waitFor();
        const toggle = page.locator(".seen-actions button").first();
        const openList = () =>
            page
                .getByRole("button", { name: "Seen list", exact: true })
                .click();
        await page.bringToFront();
        await title("iron-man-1726");
        await pressed(true);
        await page.waitForTimeout(400);
        if (process.env.SEEN_SCREENSHOT)
            await page.screenshot({ path: process.env.SEEN_SCREENSHOT });
        const controls = page.locator("dialog #close,dialog .pager button");
        async function checkPlacement(mobile) {
            const bounds = await page.locator("dialog").boundingBox();
            assert.equal(await controls.count(), 3);
            for (const control of await controls.all()) {
                const box = await control.boundingBox();
                assert.ok(
                    box.height >= 44 && box.width >= 44,
                    JSON.stringify(box)
                );
                const center = box.y + box.height / 2;
                const distance = mobile
                    ? bounds.y + bounds.height - center
                    : center - bounds.y;
                assert.ok(
                    distance > 0 && distance < 50,
                    JSON.stringify({ box, bounds })
                );
            }
        }
        await checkPlacement(true);
        await page
            .locator("article")
            .evaluate((a) => (a.scrollTop = a.scrollHeight));
        await checkPlacement(true);
        await page.locator(".pager button").last().tap();
        await pressed(false);
        await page.locator(".pager button").first().tap();
        await pressed(true);
        await toggle.tap();
        await pressed(false);
        assert.equal(
            await legacy.evaluate(() => localforage.getItem("seen-1726")),
            false
        );
        await toggle.tap();
        await pressed(true);
        await page.reload({ waitUntil: "domcontentloaded" });
        await pressed(true);
        await openList();
        await page.getByText(/^1 of \d+ titles seen/).waitFor();
        await title("loki-84958-season-1");
        await pressed(false);
        await toggle.tap();
        await pressed(true);
        await title("loki-84958-season-2");
        await pressed(true);
        await page.locator("#close").tap();
        await page.locator("#catalog").tap();
        await openList();
        await page.getByText(/^2 of \d+ titles seen/).waitFor();
        await page.getByRole("button", { name: /✓.*Loki/ }).tap();
        await pressed(true);
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.waitForTimeout(400);
        await checkPlacement(false);
        console.log(
            "Passed mobile and desktop navigation, legacy reads/writes, reload, series and seen list."
        );
    } finally {
        await browser.close();
    }
}
check().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
