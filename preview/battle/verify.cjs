const { chromium } = require("playwright-core");
const fs = require("node:fs");
const server = require("node:http").createServer((req, res) => {
    const file = req.url.slice(1) || "index.html";
    if (!/^[\w.-]+$/.test(file) || !fs.existsSync(__dirname + "/dist/" + file))
        return res.writeHead(404).end();
    res.setHeader(
        "Content-Type",
        file.endsWith(".css")
            ? "text/css"
            : file.endsWith(".js")
            ? "text/javascript"
            : "text/html"
    );
    fs.createReadStream(__dirname + "/dist/" + file).pipe(res);
});
server.listen(0, "127.0.0.1", async () => {
    let browser;
    try {
        browser = await chromium.launch({
            executablePath: "/usr/bin/chromium",
            args: [
                "--no-sandbox",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
            ],
        });
        const page = await browser.newPage({
            viewport: { width: 1000, height: 660 },
            reducedMotion: "reduce",
        });
        page.on("pageerror", (e) => {
            console.error(e);
            process.exitCode = 1;
        });
        page.on("console", (m) => {
            if (m.type() === "error" && !m.text().includes("404")) {
                console.error(m.text().slice(0, 900));
                process.exitCode = 1;
            }
        });
        await page.goto("http://127.0.0.1:" + server.address().port);
        const snap = async (name) => {
            await page.waitForTimeout(400);
            await page.screenshot({
                path: ".artifacts/battle/" + name + ".jpg",
            });
            console.log(name, await page.title());
        };
        await page.waitForSelector(".pin:visible");
        await snap("orbit");
        await page.click("nav button");
        await snap("three");
        for (const engine of ["Babylon.js", "PlayCanvas", "Three.js"]) {
            await page.selectOption("select", engine);
            await page.waitForSelector("output", { state: "hidden" });
            if ((await page.inputValue("select")) !== engine)
                throw Error(engine);
            await snap(engine);
        }
        await page.setViewportSize({ width: 390, height: 800 });
        for (let i = 1; i < 6; i++) {
            await page.locator("nav button").nth(i).click();
            await snap("mobile" + i);
        }
        await page.click("#back");
        await snap("mobile");
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.click(".pin:visible");
        await page.waitForSelector("#back");
        await page.waitForTimeout(950);
        await snap("landed");
    } catch (e) {
        console.error(e);
        process.exitCode = 1;
    } finally {
        await browser?.close();
        server.close();
    }
});
