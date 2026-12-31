const assert = require("node:assert/strict");

const before = new Date("2027-03-31T04:59:59.999Z");

module.exports = async function verifySpoilers(browser, origin) {
    const errors = [];
    const city = origin + "?city=court#doomstadt";
    const after = new Date("2027-03-31T05:00:00Z");

    async function check(time, run) {
        const page = await browser.newPage({
            viewport: { width: 390, height: 844 },
            reducedMotion: "reduce",
        });
        page.setDefaultTimeout(15000);
        page.on("pageerror", (e) => errors.push(e.message));
        try {
            await page.clock.setFixedTime(time);
            await run(page);
        } finally {
            await page.close();
        }
    }
    async function entered(page) {
        await page.waitForSelector('[data-phase="city"]:not([aria-busy])');
        assert.equal(await page.isVisible("#consent"), false);
        assert.equal(await page.getAttribute("[data-shot=court]", "aria-pressed"), "true");
    }

    await check(before, async (page) => {
        await page.goto(city);
        await page.click("#avoid");
        await page.goto(city);
        await page.click("#allow");
        await entered(page);
        await page.reload();
        await entered(page);
        await page.goto(origin);
        await page.click("#index");
        const toggle = page.locator("#list [data-consent]");
        assert.equal(await toggle.getAttribute("aria-pressed"), "true");
        await toggle.click();
        await page.goto(city);
        await page.waitForSelector("#allow");
        console.log("PASS decline, remember across reload, and revoke");
    });

    await check(before, async (page) => {
        await page.addInitScript(() => {
            Object.defineProperty(window, "localStorage", {
                get() { throw new DOMException("Blocked", "SecurityError"); },
            });
        });
        await page.goto(city);
        await page.click("#allow");
        await entered(page);
        await page.reload();
        await page.waitForSelector("#allow");
        console.log("PASS restricted storage");
    });

    await check(after, async (page) => {
        await page.goto(city);
        await entered(page);
        await page.goto(origin + "?embed=1&explore=mystery");
        await page.waitForSelector("#guide");
        assert.equal(await page.isVisible("#frameGate"), false);
        assert.equal(await page.locator("[data-consent]:not([hidden])").count(), 0);
        console.log("PASS permanent cutoff on fresh city and embedded guide");
    });
    assert.deepEqual(errors, []);
};

// Keep tests that exercise the original warning reproducible after March.
// Keep native performance marks and animation frames for the city probes.
module.exports.beforeCutoff = (page) =>
    page.addInitScript((now) => { Date.now = () => now; }, before.getTime());
