const { chromium } = require("playwright-core");
const { spawn } = require("child_process"),
    assert = require("node:assert/strict");
require("node:fs").mkdirSync(".artifacts", { recursive: true });
const base = process.argv[2] || "http://127.0.0.1:8252";
const server =
    !process.argv[2] &&
    spawn(
        "python3",
        ["-m", "http.server", "8252", "-b", "127.0.0.1", "-d", "preview/dist"],
        { stdio: "ignore" }
    );
(async () => {
    let b;
    try {
        b = await chromium.launch({
            executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
            args: ["--no-sandbox", "--disable-gpu"],
        });
        const p = await b.newPage({ viewport: { width: 1486, height: 952 } });
        const errors = [];
        p.on("pageerror", (e) => {
            errors.push(e.message);
            console.log(e.message);
        });
        p.setDefaultTimeout(7500);
        if (server)
            await p.route("**/motion?*", (route) =>
                route
                    .fulfill({
                        path:
                            "preview/dist/clips/" +
                            new URL(
                                new URL(route.request().url()).searchParams.get(
                                    "url"
                                )
                            ).pathname.slice(1) +
                            ".mp4",
                        contentType: "video/mp4",
                    })
                    .catch(() => route.abort())
            );
        const shot = async (file) => {
            await p.waitForTimeout(480);
            await p.screenshot({
                path: ".artifacts/" + file + ".jpg",
                quality: 91,
            });
        };
        await p.goto(base + "/phase-six/");
        await p.click("#share");
        await p.waitForSelector(".png:enabled");
        await shot("studio");
        console.log(await p.locator(".selected").textContent());
        for (const ext of ["png", "mp4"]) {
            const dl = p.waitForEvent("download", { timeout: 60000 });
            await p.click("." + ext);
            await (await dl).saveAs(".artifacts/phase6." + ext);
            console.log(
                ext,
                await p.locator("[role=status]").last().textContent()
            );
        }
        await p.click(".play");
        await p.waitForTimeout(1000);
        await shot("playing");
        await p.click(".play");
        await p.selectOption(".kind", "film");
        await p.click(".apply");
        await p.click(".choices label:first-child");
        await p.fill(".settings input", "Film releases");
        await p.selectOption(".frame", "tall");
        await p.waitForSelector(".png:enabled");
        await shot("portrait");
        await p.setViewportSize({ width: 390, height: 844 });
        await shot("phone");
        await p.click("#close");
        for (const width of [390, 1486]) {
            await p.setViewportSize({
                width,
                height: width === 390 ? 844 : 952,
            });
            await p.goto(base + "/title/venom-335983/", {
                waitUntil: "domcontentloaded",
            });
            await p.waitForSelector(".still.playing");
            await shot("sheet" + width);
            await p.click(".pager button:last-child");
            await p.keyboard.press("ArrowLeft");
            assert(p.url().includes("venom"));
            await p.click("#close");
            assert.equal(await p.locator("video").count(), 0);
        }
        assert.deepEqual(errors, []);
        console.log("PASS");
    } finally {
        await b?.close();
        if (server) server.kill();
    }
})();
