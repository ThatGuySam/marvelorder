const assert = require("node:assert/strict");

// Keep this test independent of platform support for the Network Information
// API. A saver should see the spoiler choice before any city fetch. Hold
// the photography back until the first complete city frame has been drawn.
async function slowVisit(
    browser,
    url,
    { observe, settle, inspect, checkMarble }
) {
    const page = await browser.newPage({
        viewport: { width: 1366, height: 768 },
        reducedMotion: "reduce",
    });
    await observe(page);
    page.setDefaultTimeout(12000);
    const requests = [];
    let resume;
    const offline = new Promise((resolve) => {
        resume = resolve;
    });
    await page.addInitScript(() => {
        Object.defineProperty(navigator, "connection", {
            value: { saveData: true, effectiveType: "3g" },
        });
        window.fallbacks = 0;
        const Original = window.Worker;
        window.Worker = class extends Original {
            constructor(source, ...args) {
                if (String(source).endsWith("/doomstadt-worker.js")) {
                    window.fallbacks++;
                    throw new Error("No module workers");
                }
                super(source, ...args);
            }
        };
    });
    page.on("request", (request) => {
        const file = new URL(request.url()).pathname.split("/").at(-1);
        if (
            file.endsWith(".webp") ||
            file.endsWith(".glb") ||
            file === "doomstadt-worker.js"
        )
            requests.push(file);
    });
    const photos = [];
    await page.route("**/*.webp", async (route) => {
        photos.push(route.request().url());
        await offline;
        await route.continue();
    });
    try {
        await page.goto(url + "?city=crown#doomstadt");
        await page.waitForSelector("#allow");
        await page.waitForFunction(
            () => performance.getEntriesByName("doomstadt-attached").length > 0
        );
        assert.deepEqual(requests, []);
        assert.equal(await page.evaluate(() => window.fallbacks), 0);
        await page.click("#allow");
        await settle(page);
        assert.ok(await page.isVisible("#city"));
        assert.equal(await page.evaluate(() => window.fallbacks), 1);
        assert.equal(
            requests.filter((f) => f === "doomstadt-worker.js").length,
            1
        );
        assert.ok(photos.length > 0);
        assert.ok(!requests.some((f) => f.endsWith(".glb")));
        await inspect(page, "before-photos");
        const rendered = await page.evaluate(
            () => window.visits.at(-1).frames.length
        );
        resume();
        await page.waitForFunction(
            (n) => window.visits.at(-1).frames.length > n,
            rendered
        );
        await settle(page);
        await inspect(page, "after-photos");
        await checkMarble(page);
        assert.equal(requests.filter((f) => /sky-band/.test(f)).length, 1);
        console.log(
            "PASS Data Saver, blocked module worker, late photos and one sky band"
        );
    } finally {
        resume();
        await page.close();
    }
}

async function restore(browser, url, { observe, settle, checkMarble }) {
    const page = await browser.newPage({
        viewport: { width: 1366, height: 768 },
        reducedMotion: "reduce",
    });
    await observe(page);
    page.setDefaultTimeout(17000);
    try {
        await page.goto(url + "?city=crown#doomstadt");
        await page.click("#allow");
        await settle(page);
        const extension = await page.evaluate(() => {
            const canvas = document.querySelector("#stage canvas");
            const ctrl = canvas
                .getContext("webgl2")
                .getExtension("WEBGL_lose_context");
            if (!ctrl) return false;
            canvas.addEventListener(
                "webglcontextlost",
                () => setTimeout(() => ctrl.restoreContext(), 300),
                { once: true }
            );
            canvas.addEventListener(
                "webglcontextrestored",
                () => (window.recovered = true),
                { once: true }
            );
            ctrl.loseContext();
            return true;
        });
        if (!extension) {
            console.log("WebGL context simulation unavailable");
            return;
        }
        await page.waitForFunction(() => window.recovered);
        await settle(page);
        await checkMarble(page);
        await page.click('[data-shot="court"]');
        await page.waitForFunction(() =>
            location.search.includes("city=court")
        );
        await settle(page);
        await page.click("#cityBack");
        await page.waitForSelector("#enterCity");
        await page.click("#enterCity");
        await settle(page);
        assert.ok(
            await page.isVisible("[data-shot=skyline][aria-pressed=true]")
        );
        console.log(
            "PASS lost WebGL context, recovered exterior, court and globe return"
        );
    } finally {
        await page.close();
    }
}
module.exports = async (browser, url, args) => {
    await slowVisit(browser, url, args);
    await restore(browser, url, args);
};
