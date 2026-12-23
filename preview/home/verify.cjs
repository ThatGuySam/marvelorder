// Browser checks on the homepage, run after check.mjs.
//   NODE_PATH=<folder with playwright-core> node preview/home/verify.cjs SHOTS_FOLDER [live]
// Without "live" the Workers run locally and the rest comes from the live site.
// RECORD=test/fixtures/release-record.json puts newer release data on top of the build.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { mkdirSync, readFileSync } = require("node:fs");
const site = "https://marvelorder.com";
const [shots = ".artifacts/home", live] = process.argv.slice(2);
mkdirSync(shots, { recursive: true });

(async () => {
    const server = live ? null : await (await import("./local.mjs")).start(0, "timeline",
        process.env.RECORD && { record: readFileSync(process.env.RECORD, "utf8") });
    const local = server && (await server.ready).origin;
    const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
        // The second guard against counting this run as visits. See the route below.
        args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
            "--host-resolver-rules=MAP *.google-analytics.com ~NOTFOUND, MAP *.analytics.google.com ~NOTFOUND, MAP *.doubleclick.net ~NOTFOUND"],
    });
    const open = async (path, viewport, options = {}) => {
        const context = await browser.newContext({ viewport, reducedMotion: "reduce", serviceWorkers: "block", ...options });
        const page = await context.newPage();
        page.problems = [];
        // Cloudflare adds its analytics script to pages on the live site only.
        page.on("request", (request) => { if (request.url().includes("static.cloudflareinsights.com")) page.counted = true; });
        page.on("pageerror", (error) => page.problems.push(error.message));
        page.on("response", (response) => {
            if (response.status() >= 400 && response.url().startsWith(site)) page.problems.push(response.status() + " " + response.url());
        });
        if (local)
            await context.route(site + "/**", async (route) => {
                const url = new URL(route.request().url());
                const response = await fetch(local + url.pathname + url.search, { redirect: "manual" });
                await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) });
            });
        // Load Google's real script, then keep what it would have sent.
        page.hits = [];
        await context.route(/^https:\/\/[^/]*(google|doubleclick)[^/]*\//, (route) => {
            const url = route.request().url();
            if (url.startsWith("https://www.googletagmanager.com/gtag/js?")) return route.continue();
            for (const line of (route.request().postData() || "").split("\n"))
                page.hits.push(Object.fromEntries([...new URL(url).searchParams, ...new URLSearchParams(line)]));
            return route.fulfill({ status: 204 });
        });
        await page.goto(site + path, { waitUntil: "load" });
        return page;
    };
    const views = (page) => page.hits.filter((hit) => hit.en === "page_view").map((hit) => [hit.dl, hit.dt]);
    const ready = (page) => page.waitForFunction(() => document.body.classList.contains("ready"));
    const at = (page) => page.url().replace(site, "");
    const home = "Marvel Movies and Shows in Order | Marvel Order";
    const sizes = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
    const overflow = (page) => page.evaluate(() => {
        const box = document.querySelector("#directory");
        return box.scrollWidth - box.clientWidth;
    });
    try {
        for (const [size, viewport] of Object.entries(sizes)) {
            const plain = await open("/?utm_source=x", viewport, { javaScriptEnabled: false });
            assert.equal(await plain.locator("h1:visible").count(), 1);
            assert(await plain.locator('#directory a[href="https://marvelorder.com/en/iron-man-1726/"]').isVisible());
            await plain.screenshot({ path: shots + "/" + size + "-no-js.png" });
            await plain.locator("#phase-one").scrollIntoViewIfNeeded();
            await plain.screenshot({ path: shots + "/" + size + "-no-js-phase-one.png" });
            await plain.context().close();

            const page = await open("/?utm_source=x", viewport);
            await ready(page);
            await page.waitForTimeout(1500);
            assert.equal(at(page), "/?utm_source=x", "address kept on load");
            if (live) assert(page.counted, "Cloudflare Web Analytics is missing");
            assert.equal(await page.title(), home);
            assert.equal(await page.locator("h1").count(), 1);
            await page.screenshot({ path: shots + "/" + size + "-timeline.png" });

            // A title opened from the homepage closes back to it.
            await page.click("#find");
            await page.locator("input[type=search]").fill("Endgame");
            await page.locator("#matches [role=option]").first().click();
            assert.match(at(page), /^\/timeline\/title\/avengers-endgame-/);
            await page.click("#close");
            assert.equal(at(page), "/");
            assert.equal(await page.title(), home);

            // The full list is one visible tap away and has its own address.
            await page.click("#list");
            await page.waitForFunction(() => document.body.classList.contains("reading"));
            assert.equal(at(page), "/#directory");
            assert(await page.locator("#directory h1").isVisible());
            assert.equal(await overflow(page), 0);
            await page.screenshot({ path: shots + "/" + size + "-list.png" });
            await page.locator('#directory .links a[href="#phase-three"]').click();
            await page.waitForTimeout(200);
            assert.equal(at(page), "/#phase-three");
            await page.screenshot({ path: shots + "/" + size + "-list-phase-three.png" });
            await page.getByRole("button", { name: "Back to timeline" }).click();
            assert.equal(at(page), "/");
            assert(!(await page.locator("#directory").isVisible()));

            // Same list from the menu, then closed with the browser's own Back.
            await page.click("#catalog");
            await page.screenshot({ path: shots + "/" + size + "-menu.png" });
            await page.getByRole("link", { name: "Full list of titles" }).click();
            await page.waitForFunction(() => document.body.classList.contains("reading"));
            assert.equal(await page.locator("dialog[open]").count(), 0);
            await page.goBack();
            await page.waitForFunction(() => !document.body.classList.contains("reading"));

            // Moving to another era takes on that era's address and title.
            await page.keyboard.press("Home");
            await page.waitForFunction(() => location.pathname === "/timeline/before-the-mcu/");
            assert.equal(await page.title(), "Before the MCU — Marvel Order");
            await page.click("#list");
            await page.waitForFunction(() => document.body.classList.contains("reading"));
            assert.equal(at(page), "/#directory");
            assert.equal(await page.title(), home);

            // The logo leads home from another era.
            await page.getByRole("button", { name: "Back to timeline" }).click();
            await page.keyboard.press("End");
            await page.waitForFunction(() => /^\/timeline\/[^/]+\/$/.test(location.pathname));
            await page.click("#home");
            await page.waitForFunction(() => location.pathname === "/");
            assert.equal(await page.title(), home);
            assert.deepEqual(page.problems, []);

            // All of that was one page view. Google waits a second after an
            // address change, and leaving sends whatever it still holds.
            await page.waitForTimeout(2000);
            await page.goto("about:blank");
            await page.waitForTimeout(500);
            assert.deepEqual(views(page), [[site + "/?utm_source=x", home]]);
            await page.context().close();

            // Back from a title returns to the same place in the list.
            const reader = await open("/#phase-three", viewport);
            await reader.waitForFunction(() => document.body.classList.contains("reading"));
            const row = reader.locator('#directory a[href*="/en/avengers-endgame-"]').first();
            await row.scrollIntoViewIfNeeded();
            const { y } = await row.boundingBox();
            await row.click();
            await reader.waitForURL(/\/en\/avengers-endgame-/);
            await reader.goBack();
            await reader.waitForFunction(() => document.body.classList.contains("reading"));
            await reader.waitForTimeout(500);
            assert.equal(at(reader), "/#phase-three");
            const back = (await row.boundingBox()).y;
            assert(Math.abs(back - y) < 4, "list moved from " + y + " to " + back);
            await reader.locator('#directory .links a[href="#phase-one"]').click();
            await reader.waitForTimeout(200);
            assert((await reader.locator("#phase-one").boundingBox()).y < viewport.height / 2);
            await reader.context().close();

            // Arriving straight at a heading, and at the earlier address.
            const deep = await open("/#phase-one", viewport);
            await deep.waitForFunction(() => document.body.classList.contains("reading"));
            assert(await deep.locator("#phase-one").isVisible());
            assert((await deep.locator("#phase-one").boundingBox()).y < viewport.height / 2);
            await deep.getByRole("button", { name: "Back to timeline" }).click();
            await ready(deep);
            assert(!(await deep.locator("#directory").isVisible()));
            assert.equal(at(deep), "/");
            await deep.context().close();
            const earlier = await open("/timeline/", viewport);
            await ready(earlier);
            await earlier.waitForTimeout(500);
            assert.equal(at(earlier), "/timeline/");
            assert.equal(await earlier.locator("link[rel=canonical]").getAttribute("href"), site + "/");
            await earlier.goto(site + "/timeline/phase-one/");
            await ready(earlier);
            assert.equal(at(earlier), "/timeline/phase-one/");
            assert.equal(await earlier.locator("#list").count(), 0);
            assert.deepEqual(earlier.problems, []);
            await earlier.context().close();
            console.log("PASS", size);
        }
        // Google renders with a very tall window. The address and title must hold.
        const tall = await open("/", { width: 412, height: 12000 });
        await ready(tall);
        await tall.waitForTimeout(1000);
        assert.deepEqual([at(tall), await tall.title()], ["/", home]);
        await tall.context().close();

        // The logo again, this time from close by, where the timeline scrolls smoothly.
        const moving = await open("/", sizes.desktop, { reducedMotion: "no-preference" });
        await ready(moving);
        for (let i = 0; i < 12 && at(moving) === "/"; i++) {
            await moving.keyboard.press("ArrowRight");
            await moving.waitForTimeout(700);
        }
        assert.match(at(moving), /^\/timeline\/[^/]+\/$/);
        await moving.click("#home");
        await moving.waitForFunction(() => location.pathname === "/");
        await moving.waitForTimeout(1500);
        assert.deepEqual([at(moving), await moving.title()], ["/", home]);

        // An embedded timeline on someone else's site isn't a homepage visit.
        await moving.goto("about:blank");
        moving.hits.length = 0;
        await moving.setContent('<iframe src="' + site + '/timeline/"></iframe>');
        await moving.waitForTimeout(5000);
        assert(await moving.frames()[1].locator("#rail").count());
        assert.equal(moving.hits.length, 0);
        await moving.context().close();

        // Footer controls stay clear of each other at every width.
        const wide = await open("/", sizes.desktop);
        await ready(wide);
        for (const width of [320, 360, 390, 740, 741, 800, 900, 1000, 1001, 1100, 1101, 1280, 1920]) {
            await wide.setViewportSize({ width, height: 800 });
            await wide.waitForTimeout(150);
            const boxes = await wide.evaluate(() => ["#overview", "#list", "nav", "#zoom"].map((q) => {
                const { left, right, width, height } = document.querySelector(q).getBoundingClientRect();
                return { q, left, right, width, height };
            }).filter((box) => box.width));
            for (let i = 1; i < boxes.length; i++)
                assert(boxes[i].left >= boxes[i - 1].right, width + " " + JSON.stringify(boxes));
            assert(boxes.every((box) => box.left >= 0 && box.right <= width && box.height >= 44), width + " " + JSON.stringify(boxes));
        }
        console.log("PASS tall window, animated logo, embed and footer at 13 widths");
    } finally {
        await browser.close();
        await server?.dispose();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
