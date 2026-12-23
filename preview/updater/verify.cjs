// Browser check for titles that release data adds: a title without artwork, seasons with names,
// and dates that moved. Run after preview/mount/build.mjs.
//   NODE_PATH=<folder with playwright-core> node preview/updater/verify.cjs [SHOTS_FOLDER]
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { mkdirSync, readFileSync } = require("node:fs");
const site = "https://marvelorder.com";
const [shots = ".artifacts/shots"] = process.argv.slice(2);
mkdirSync(shots, { recursive: true });

// Two shows no one has drawn yet, one of them with seasons and a long name
const record = JSON.parse(readFileSync("test/fixtures/release-record.json", "utf8"));
const zodiac = record.releases.find(({ id }) => id === "title/zodiac");
const long = { ...zodiac, id: "title/the-extraordinary-young-avengers", title: "The Extraordinary Young Avengers", date: "2028-10-06" };
record.releases.push(long, { ...long, id: long.id + "/season-2", season: "2", date: "2029-10" });

(async () => {
    const { start } = await import("../home/local.mjs");
    const server = await start(0, "timeline", { record: JSON.stringify(record) });
    const local = (await server.ready).origin;
    const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
        args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    });
    const open = async (path, viewport, options = {}) => {
        const context = await browser.newContext({ viewport, reducedMotion: "reduce", serviceWorkers: "block", ...options });
        const page = await context.newPage();
        page.problems = [];
        page.on("pageerror", (error) => page.problems.push(error.message));
        page.on("response", (response) => {
            if (response.status() >= 400 && response.url().startsWith(site) && !response.url().includes("/motion?"))
                page.problems.push(response.status() + " " + response.url());
        });
        await context.route(/^https:\/\/[^/]*(google|doubleclick)[^/]*\//, (route) => route.abort());
        await context.route(site + "/**", async (route) => {
            const url = new URL(route.request().url());
            const response = await fetch(local + url.pathname + url.search, { redirect: "manual" });
            await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) });
        });
        await page.goto(site + path, { waitUntil: "load" });
        return page;
    };
    const ready = (page) => page.waitForFunction(() => document.body.classList.contains("ready"));
    const sizes = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
    try {
        for (const [size, viewport] of Object.entries(sizes)) {
            const shot = async (page, name) => {
                await page.waitForTimeout(700);
                await page.screenshot({ path: shots + "/" + size + "-" + name + ".png" });
            };
            // What a visitor sees first
            const page = await open("/", viewport);
            await ready(page);
            await shot(page, "home");

            // On the canvas, from the title's own page
            await page.goto(site + "/timeline/title/zodiac/");
            await page.waitForSelector("dialog[open]");
            assert.equal(await page.title(), "Zodiac — Marvel Order");
            await shot(page, "title");
            // Wikipedia is both the page and the source, so it is linked once.
            assert.equal(await page.locator('article a[href^="https://en.wikipedia.org/"]').count(), 1);
            await page.click("#close");
            await shot(page, "canvas");
            await page.click("#overview");
            await shot(page, "overview");
            await page.click("#overview");

            await page.click("#find");
            // Results with and without artwork, in line
            await page.locator("input[type=search]").fill("2028");
            const edges = await page.locator("#matches [role=option] > span").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().left)));
            assert(edges.length > 5 && new Set(edges).size === 1, edges.join(" "));
            await shot(page, "search-dates");
            await page.locator("input[type=search]").fill("young");
            await shot(page, "search");
            assert.equal(await page.locator("#matches [role=option]").count(), 2);
            await page.click("#close");

            // The server's list holds the same titles.
            await page.goto(site + "/#mutant-saga");
            await page.waitForFunction(() => document.body.classList.contains("reading"));
            for (const text of ["Zodiac 2028", "Marvel Zombies · The Winter Soldier October 2027", "Ghost Rider July 28, 2028",
                "The Extraordinary Young Avengers · Season 2 October 2029"])
                assert.equal(await page.locator("#directory li", { hasText: text }).count(), 1, text);
            await shot(page, "list");

            // Studio, with a link that names them
            await page.goto(site + "/timeline/#studio=1.0.-zodiac.-the-extraordinary-young-avengers.-the-extraordinary-young-avengers--2.5xqr--the-winter-soldier");
            await page.reload();
            await page.waitForSelector(".png:enabled");
            assert.match(await page.locator(".selected").textContent(), /4/);
            for (const year of await page.locator(".choices small").all()) assert((await year.boundingBox()).height < 24, "a year breaks in two");
            await shot(page, "studio");
            await page.selectOption(".frame", "tall");
            await page.waitForSelector(".png:enabled");
            await shot(page, "studio-tall");
            assert.deepEqual(page.problems, []);
            await page.context().close();

            const planner = await open("/timeline/planner/", viewport);
            await planner.waitForSelector("#results .pick");
            await planner.fill("#search", "young");
            await planner.locator("#results .pick").first().getByRole("button", { name: /^Add / }).click();
            await planner.fill("#search", "zodiac");
            await planner.locator("#results .pick").first().getByRole("button", { name: /^Add / }).click();
            assert.equal(await planner.locator("#saved .pick").count(), 2);
            assert.match(await planner.locator("#exports a").getAttribute("href"), /#studio=1\.0\.-the-extraordinary-young-avengers\.-zodiac~/);
            await planner.locator("#search").scrollIntoViewIfNeeded();
            await shot(planner, "planner");
            await planner.locator("#mine").scrollIntoViewIfNeeded();
            await shot(planner, "planner-list");
            assert.deepEqual(planner.problems, []);
            await planner.context().close();
            console.log("PASS", size);
        }
    } finally {
        await browser.close();
        await server.dispose();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
