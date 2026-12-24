const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const origin = "https://marvelorder.com";
const timeline = origin + "/timeline/";
const order =
    "1.0.11p4.4a3u.bmdo.cu8w.cu8s.169ow.170rc~Avengers%20to%20Doomsday";
(async () => {
    const browser = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: [
            "--no-sandbox",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
        ],
    });
    try {
        const page = await browser.newPage({
            reducedMotion: "reduce",
            viewport: { width: 390, height: 800 },
        });
        page.on("pageerror", (e) => console.error(e.message));
        if (process.argv.includes("--local")) {
            const routes = require("./mount/routes.json");
            await page.route(origin + "/**", (route) => {
                const path = new URL(route.request().url()).pathname;
                const atlas = path.startsWith("/battleworld/");
                const local = path.replace(/^\/(battleworld|timeline)/, "");
                const file = atlas
                    ? local === "/"
                        ? "/index.html"
                        : local
                    : routes.includes(local)
                    ? "/pages/" + routes.indexOf(local) + ".html"
                    : local;
                if (!/^\/[\w/.-]+$/.test(file) || file.includes(".."))
                    return route.abort();
                const dest =
                    __dirname + (atlas ? "/battle/dist/v2" : "/mount/dist") + file;
                return require("node:fs").existsSync(dest)
                    ? route.fulfill({ path: dest })
                    : route.fulfill({ status: 404 });
            });
        }
        const go = (url) => page.goto(url, { waitUntil: "domcontentloaded" });
        await go(timeline + "?scope=mcu");
        for (let i = 0; i < 2; i++) {
            if (i) await page.reload({ waitUntil: "domcontentloaded" });
            await page.waitForSelector("#catalog span:text('MCU only')");
            assert.equal(new URL(page.url()).searchParams.get("scope"), "mcu");
        }
        await page.click("#find");
        const search = page.locator("input[type=search]");
        await search.fill("War Zone");
        assert.equal(await page.locator("#matches [role=option]").count(), 0);
        await search.fill("Endgame");
        await page.waitForSelector("#matches [role=option]");
        console.log("MCU scope retained");
        assert.equal((await go(timeline + "planner/")).status(), 200);
        await go(timeline + "#studio");
        await page.waitForSelector(".studio .copy-embed", {
            state: "attached",
        });
        await page.goto("about:blank");
        await go(timeline + "#studio=" + order);
        await page.waitForSelector(".studio .png:enabled", {
            state: "attached",
        });
        assert.match(await page.textContent(".studio .selected"), /7/);
        console.log("Planner, studio and seven-film selection");
        await page.route("https://publisher.example/**", (route) =>
            route.fulfill({ contentType: "text/html", body: "<body></body>" })
        );
        await go("https://publisher.example/");
        for (const [src, link] of [
            [timeline + "#embed=" + order, ".embedded article a"],
            [origin + "/battleworld/?embed=1#manhattan", "header a"],
        ]) {
            await page.setContent(
                '<iframe width="360" height="530" src="' + src + '"></iframe>'
            );
            const frame = page.frameLocator("iframe");
            const a = frame.locator(link);
            await a.waitFor();
            assert.equal(await a.getAttribute("target"), "_blank");
            if (src.includes("timeline")) {
                assert.equal(
                    await a.getAttribute("href"),
                    timeline + "#studio=" + order
                );
                await frame.locator(".replay").click();
                await frame.getByText("Skip reveal").click();
                console.log(
                    await frame
                        .locator(".embedded canvas")
                        .getAttribute("aria-label")
                );
            } else {
                await frame.locator("[data-phase=orbit]").waitFor();
                assert.equal(
                    await a.getAttribute("href"),
                    origin + "/battleworld/#manhattan"
                );
                await frame.locator("#notes").click();
                await frame.locator("#embed").click();
                assert.ok(
                    (await frame.locator("textarea").inputValue()).includes(src)
                );
            }
            console.log("PASS iframe", src);
        }
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
