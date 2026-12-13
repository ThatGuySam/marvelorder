// The Upcoming rail can paint while every row is clipped. Check actual pixels
// on a cold deep link and reload, plus the extent of the scrolling layer.
const { chromium, webkit } = require("playwright-core");
const assert = require("node:assert/strict");
const sharp = require("sharp");

(async () => {
    const browser = process.env.WEBKIT
        ? await webkit.launch({ executablePath: process.env.WEBKIT })
        : await chromium.launch({
              executablePath: "/usr/bin/chromium",
              args: ["--disable-gpu"],
          });
    try {
        const page = await browser.newPage({
            viewport: { width: 393, height: 852 },
            deviceScaleFactor: 3,
            isMobile: true,
            hasTouch: true,
        });
        page.on("pageerror", (e) => console.error(e.message));
        await page.goto(process.argv[2] + "/upcoming/?scroll=native");
        let visibleBoxes;
        for (const load of ["cold", "reload"]) {
            if (load === "reload") await page.reload();
            await page.waitForSelector(
                "#releases > div:last-child span canvas",
                { timeout: 8000 }
            );
            const shot = await page.screenshot({ scale: "css" });
            const { extent, bottom, boxes } = await page.evaluate(() => {
                const layer = document.querySelector("#releases");
                const logos = [...layer.querySelectorAll("span")].map((el) =>
                    el.getBoundingClientRect()
                );
                return {
                    extent: layer.getBoundingClientRect().bottom,
                    bottom: logos.at(-1).bottom,
                    boxes: logos
                        .filter(
                            (b) => b.top > 80 && b.bottom < innerHeight - 80
                        )
                        .map((b) =>
                            [b.left, b.top, b.width, b.height].map(Math.floor)
                        ),
                };
            });
            visibleBoxes = boxes;
            const bright = await countBright(shot, boxes);
            console.log(load, { extent, bottom, bright });
            assert(
                bright.filter((n) => n > 20).length >= 2,
                "Missing on-screen logos"
            );
            assert(
                extent >= bottom,
                "Release layer ends before the final logo"
            );
        }
        // Simulate stale CSS with the previous one-screen clipping box.
        await page.route("**/style.css", async (route) => {
            const response = await route.fetch();
            await route.fulfill({
                response,
                body:
                    (await response.text()) +
                    "\n#releases{height:100vh;overflow:clip}",
            });
        });
        await page.reload();
        await page.waitForSelector("body.ready");
        await page.waitForFunction(() =>
            performance
                .getEntriesByType("resource")
                .some((r) => r.name.endsWith("/overview.webp"))
        );
        await page.waitForTimeout(900);
        assert(await page.isHidden("#releases"));
        const visible = await countBright(
            await page.screenshot({ scale: "css" }),
            visibleBoxes
        );
        assert(
            visible.filter((n) => n > 20).length >= 2,
            "Missing fallback logos"
        );
        console.log("PASS clipped layer canvas fallback", visible);
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});

async function countBright(shot, boxes) {
    return Promise.all(
        boxes.map(async ([left, top, width, height]) => {
            const pixels = await sharp(shot)
                .extract({ left, top, width, height })
                .greyscale()
                .raw()
                .toBuffer();
            return pixels.filter((v) => v > 145).length;
        })
    );
}
