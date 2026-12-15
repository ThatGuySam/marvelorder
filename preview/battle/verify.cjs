const { chromium } = require("playwright-core");
const fs = require("node:fs");
const server = require("node:http").createServer((req, res) => {
    const file = req.url.slice(1).split("?")[0] || "index.html";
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
            hasTouch: true,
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
        const count = await page.locator("nav button").count();
        const { frames, referenceURL } = await import("./references.js");
        const seen = new Set();
        if (
            count !== Object.keys(frames).length ||
            (await page.locator(".pin").count()) !== count
        )
            throw Error("Unexpected destination count");
        await page.setViewportSize({ width: 390, height: 800 });
        for (let i = 0; i < count; i++) {
            await page.selectOption("select", String(i));
            if (
                !(await page
                    .locator("nav button")
                    .nth(i)
                    .evaluate((b) => b.hasAttribute("aria-current")))
            )
                throw Error("Failed " + i);
            const slug = new URL(page.url()).hash.slice(1);
            if (
                !referenceURL(slug) ||
                seen.has(slug) ||
                (await page.getAttribute("#source", "href")) !==
                    referenceURL(slug)
            )
                throw Error("Missing or incorrect reference for " + slug);
            seen.add(slug);
            if (
                slug === "swamp" &&
                !(await page.locator("#tag").textContent()).includes("1984")
            )
                throw Error("Wrong era");
            await snap("mobile-" + slug);
        }
        const index = (slug) => String([...seen].indexOf(slug));
        await page.evaluate(() => {
            location.hash = "doombase";
        });
        await page.waitForFunction(
            () =>
                !location.hash &&
                document.querySelector("select").value === "-1"
        );
        await page.selectOption("select", index("technopolis"));
        for (let k = 0; k < 3; k++) await page.click("#plus");
        for (let k = 0; k < 5; k++) await page.keyboard.press("ArrowRight");
        await snap("near-tech");
        console.log(count, "destinations");
        await page.click("#back");
        await snap("mobile");
        const cdp = await page.context().newCDPSession(page);
        const touch = (type, r) =>
            cdp.send("Input.dispatchTouchEvent", {
                type,
                touchPoints: r
                    ? [
                          { id: 1, x: 195, y: 400 - r },
                          { id: 2, x: 195, y: 400 + r },
                      ]
                    : [],
            });
        const pinch = async (a, b) => {
            await touch("touchStart", a);
            for (let k = 1; k <= 6; k++)
                await touch("touchMove", a + ((b - a) * k) / 6);
            await touch("touchEnd");
        };
        await pinch(55, 140);
        const approach = await page.getAttribute("#stage", "data-approach");
        if (!approach) throw Error("No pinch destination");
        await pinch(75, 210);
        await snap("pinched");
        if (!page.url().endsWith("#" + approach))
            throw Error("Gesture lost destination");
        await pinch(210, 75);
        await pinch(140, 55);
        await page.waitForSelector('[data-phase="orbit"]');
        if (
            page.url().includes("#") ||
            (await page.getAttribute("#stage", "data-approach"))
        )
            throw Error("Pinch failed to reverse");
        await page.setViewportSize({ width: 320, height: 460 });
        await page.goto(
            "http://127.0.0.1:" + server.address().port + "/?embed=1#manhattan"
        );
        if (
            !(await page
                .locator("header a[href$='#manhattan'][target='_blank']")
                .count())
        )
            throw Error("Missing full link");
        await page.click("#back");
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.click("#notes");
        await page.click("#replay");
        await page.waitForSelector('[data-phase="formation"]');
        await snap("assembly");
        await page.waitForSelector('[data-phase="orbit"]', { timeout: 90000 });
        await page.evaluate(() => {
            window.samples = [];
            function record() {
                if (
                    document.querySelector("#stage").dataset.phase === "flight"
                ) {
                    samples.push([
                        location.hash,
                        document.querySelector("#mist").style.opacity,
                    ]);
                    if (samples.length === 4) {
                        const until = performance.now() + 550;
                        while (performance.now() < until) {}
                    }
                }
                requestAnimationFrame(record);
            }
            requestAnimationFrame(record);
        });
        await page.selectOption("select", index("manhattan"));
        await page.waitForSelector('[data-phase="surface"]', {
            timeout: 90000,
        });
        const samples = await page.evaluate(() => window.samples);
        console.log("flight frames", samples.length);
        for (const hash of ["", "#manhattan"]) {
            const frames = samples.filter(([id]) => id === hash);
            if (frames.length < 16 || new Set(frames.map((f) => f[1])).size < 6)
                throw Error("Skipped flight " + hash);
        }
        await snap("landed");
    } catch (e) {
        console.error(e);
        process.exitCode = 1;
    } finally {
        await browser?.close();
        server.close();
    }
});
