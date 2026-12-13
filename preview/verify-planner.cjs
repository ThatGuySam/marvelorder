const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2];
(async () => {
    const b = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: ["--no-sandbox", "--disable-gpu"],
    });
    try {
        const p = await b.newPage({
            viewport: { width: 390, height: 844 },
            isMobile: true,
            hasTouch: true,
        });
        p.setDefaultTimeout(10000);
        p.on("pageerror", console.error);
        await p.goto(base + "/planner/");
        await p.waitForSelector("#route .pick");
        assert(
            await p.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth
            )
        );
        await p.waitForFunction(() =>
            [...document.querySelectorAll("#route .logo img")].filter(
                (img) => img.naturalWidth > 0
            ).length >= 2
        );
        await p.screenshot({ path: ".artifacts/planner/mobile.png" });
        assert(
            await p.evaluate(
                () =>
                    document.querySelector("#depth").offsetWidth >
                    innerWidth * 0.85
            )
        );
        await p.click("#after");
        await p.selectOption("#pace", "1");
        await p.locator("#depth").press("Home");
        assert.equal(await p.locator("#route > .pick").count(), 1);
        await p.waitForSelector("#route [data-id=avengers-doomsday-1003596]");
        await p.locator("#depth").press("End");
        assert.equal(await p.locator("#route > .pick").count(), 19);
        await p.locator("#route > .pick .logo").nth(1).click();
        await p.waitForFunction(
            () => document.querySelectorAll("#route > .pick").length === 18
        );
        await p.click("#extras summary");
        await p.locator("#optional .pick button:last-child").first().click();
        await p.click("#save");
        assert.equal(await p.locator("#saved .pick").count(), 19);
        const [file] = await Promise.all([
            p.waitForEvent("download"),
            p.click("[data-download]"),
        ]);
        assert.equal(
            (
                require("node:fs")
                    .readFileSync(await file.path(), "utf8")
                    .match(/BEGIN:VEVENT/g) || []
            ).length,
            18
        );
        await p.fill("#search", "fantastic four");
        assert.match(await p.innerText("#results"), /2005/);
        assert.match(await p.innerText("#results"), /2015/);
        await p.locator("#results .info").first().click();
        await p.click("dialog button");
        await p.reload();
        await p.waitForSelector("#saved .pick");
        assert.equal(
            await p.locator("#saved .logo[aria-pressed=true]").count(),
            1
        );
        await p.goto(
            base + "/guides/what-can-i-skip-before-avengers-doomsday/"
        );
        await p.click(".save button");
        await p.click(".save a");
        await p.waitForSelector("#saved .pick");
        assert.equal(await p.locator("#saved .pick").count(), 19);
        await p.click("#exports a");
        await p.waitForSelector(".workspace .png:enabled");
        for (const slug of ["disc-two", "a-bit-of-everything", "techradar"]) {
            await p.goto(base + "/for/" + slug + "/");
            const target = p.locator(
                '.watch-mode button[data-key="seen-1003596"]:enabled'
            );
            await target.waitFor();
            assert.equal(
                await p.locator(".watch-mode button[data-key]").count(),
                10
            );
            assert.equal(p.url(), base + "/for/" + slug + "/");
            const previous = await target.getAttribute("aria-pressed");
            await target.click();
            await p.waitForFunction(() =>
                document.querySelector(
                    '.watch-mode button[data-key="seen-1003596"]:enabled'
                )
            );
            assert.notEqual(await target.getAttribute("aria-pressed"), previous);
            console.log("PASS", slug);
        }
        for (const [hash, n] of [
            [
                "1.2.8ol3-1.z8pa.169ow.qgcs.8htx.8ol3-2.1z1eg.15kf6.95a7~VisionQuest",
                9,
            ],
            ["1.0.1kki.1kkk.5gw2~X-Men%20rewatch", 3],
            ["1.0.jfom.qgcs~Before%20Secret%20Wars", 2],
        ]) {
            await p.goto("about:blank");
            await p.goto(base + "/#studio=" + hash);
            await p.waitForSelector(".workspace .png:enabled");
            assert((await p.innerText(".selected")).endsWith(String(n)));
            assert.equal(await p.isChecked(".dates input"), n !== 9);
            console.log("PASS", n, "titles", p.url());
        }
    } finally {
        await b.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
