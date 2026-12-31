// node verify.cjs --links [--webkit] against the local Battleworld build.
const assert = require("node:assert/strict");
const { photograph } = require("./verify-guides.cjs");

module.exports = async function verifyLinks(browser, origin) {
    const context = await browser.newContext({
        viewport: { width: 320, height: 568 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
        serviceWorkers: "block",
    });
    context.setDefaultTimeout(45000);
    await require("./verify-spoilers.cjs").beforeCutoff(context);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await context.route("**/*", (route) => {
        const url = route.request().url();
        if (new URL(url).origin === new URL(origin).origin)
            return route.continue();
        errors.push(url);
        return route.abort();
    });
    const ready = () => page.waitForSelector("[data-phase=orbit]");
    async function visit(query) {
        await page.goto(origin + query);
        await ready();
    }
    async function reload() {
        await page.reload();
        await ready();
    }
    const action = (name) =>
        page.locator("#guide").getByRole("button", { name, exact: true }).tap();
    async function share() {
        const shot = await photograph(page);
        const url = new URL(shot.link);
        assert.equal(url.pathname, "/battleworld/");
        assert.doesNotMatch(
            shot.link + shot.embed,
            /savage-land|helios|avalon-film|consent/i
        );
        return { ...shot, query: url.search + url.hash };
    }
    async function gated() {
        await page.waitForSelector("#consent");
        assert.equal(await page.textContent("#count"), "48");
        assert.equal(await page.locator(".pin.film").count(), 0);
        assert.doesNotMatch(
            await page.innerText("body"),
            /Savage Land|Helios|Who rides the dinosaur/
        );
    }
    async function roundTrip(check) {
        const before = page.url();
        // A real fragment navigation creates an entry. Subsequent edits
        // replace only that entry and may change the query string.
        await page.evaluate(() => {
            location.hash = "doomstadt";
        });
        await page.locator("#detail h2", { hasText: "Doomstadt" }).waitFor();
        assert.equal(await page.textContent("#detail h2"), "Doomstadt");
        await page.tap("#gold");
        const after = page.url();
        await page.goBack();
        assert.equal(page.url(), before);
        await check();
        await page.goForward();
        assert.equal(page.url(), after);
        assert.equal(await page.textContent("#detail h2"), "Doomstadt");
        assert.equal(await page.getAttribute("#gold", "aria-pressed"), "true");
        assert.ok(!(await page.isVisible("#guide")));
        console.log("PASS Back/Forward", before, after);
    }
    try {
        await visit("?view=core");
        await roundTrip(async () => {
            assert.ok(!(await page.isVisible("#detail")), page.url());
            assert.equal(
                await page.getAttribute("#color", "aria-pressed"),
                "true"
            );
            assert.equal(
                await page.getAttribute("#markers", "aria-pressed"),
                "false"
            );
            assert.equal(
                (await share()).query,
                "?view=core&finish=color&pins=0"
            );
        });
        await page.setViewportSize({ width: 390, height: 844 });
        await visit("?explore=reconstruction&step=split-50");
        const split = await share();
        assert.equal(
            split.query,
            "?finish=metal&explore=reconstruction&step=split-50"
        );
        assert.match(split.alt, /Earlier back.*front in metal/);
        await page.setViewportSize({ width: 320, height: 568 });
        await visit(split.query);
        await reload();
        await roundTrip(async () => {
            assert.ok(await page.isVisible("#comparison"));
            assert.equal(await page.inputValue("#divider input"), "50");
            assert.equal(
                await page.getAttribute("#metal", "aria-pressed"),
                "true"
            );
        });
        const pose = "?finish=color&pose=0.5,0,0,2,0,0.000000#greenland";
        await visit(pose);
        await roundTrip(async () => {
            assert.equal(await page.textContent("#detail h2"), "Greenland");
            assert.equal((await share()).query, pose);
        });

        await page.setViewportSize({ width: 390, height: 844 });
        await visit("?explore=mystery");
        await gated();
        await page.tap("#allow");
        await action("Follow the Hulks");
        assert.match(await page.innerText("#guideBody"), /Greenland/);
        await action("Hear the other side");
        assert.match(await page.innerText("#guideBody"), /Savage Land/);
        await action("Compare them");
        const comparison = await share();
        assert.match(comparison.query, /explore=mystery&step=compare/);
        assert.match(comparison.caption, /^Film spoilers.*unresolved/);
        // A fresh embedded document must make its own spoiler choice.
        const article = await browser.newPage({
            viewport: { width: 320, height: 568 },
            isMobile: true,
            hasTouch: true,
        });
        await require("./verify-spoilers.cjs").beforeCutoff(article);
        article.on("pageerror", (e) => errors.push(e.message));
        try {
            const html = comparison.embed.replace(
                "https://marvelorder.com/battleworld/",
                origin
            );
            await article.setContent(
                '<meta name="viewport" content="width=device-width, initial-scale=1">' +
                    '<body style="margin:0">' + html + "</body>"
            );
            const frame = article.frameLocator("iframe");
            const box = await article.locator("iframe").boundingBox();
            assert.equal(box.width, 320);
            await frame.locator("#frameGate").waitFor();
            assert.ok(!(await frame.locator("#guide").isVisible()));
            await frame.locator("#allow").tap();
            await frame.locator("#guide table").waitFor();
            assert.equal(
                await frame.locator("header a").getAttribute("href"),
                comparison.link
            );
        } finally {
            await article.close();
        }
        await visit(comparison.query);
        await page.waitForSelector("#guide table");
        assert.ok(!(await page.isVisible("#consent")));
        await roundTrip(async () => {
            const table = page.locator("#guide table");
            assert.deepEqual(
                await table.locator("thead th").allTextContents(),
                ["Greenland", "Savage Land"]
            );
            assert.deepEqual(
                await table.locator("tbody tr:first-child td").allTextContents(),
                ["The Hulks", "The dinosaur"]
            );
        });
        // Revoke consent on the comic entry. Back must ask again, and
        // Forward while the prompt is open must cancel that pending choice.
        await page.tap("#index");
        await page.tap("#list [data-consent]");
        await page.tap("#dismiss");
        await page.goBack();
        await gated();
        assert.ok(!(await page.isVisible("#guide")));
        await page.goForward();
        assert.ok(!(await page.isVisible("#consent")));
        assert.equal(await page.textContent("#detail h2"), "Doomstadt");
        await page.goBack();
        await gated();
        await page.tap("#allow");
        await action("The dinosaur");
        await action("Could it be both?");
        await action("What did the director say?");
        assert.match(await page.innerText("#guideBody"), /wouldn’t confirm/);
        // Simulate a reader clearing site data before reopening this link.
        await page.evaluate(() => localStorage.clear());
        await reload();
        await gated();
        await page.tap("#avoid");
        assert.ok(!page.url().includes("explore="));

        await visit("?finish=color#savage-land");
        await gated();
        await page.tap("#allow");
        const film = await share();
        assert.equal(film.query, "?finish=color#film-2");
        // Simulate a reader clearing site data before reopening this link.
        await page.evaluate(() => localStorage.clear());
        await reload();
        await gated();
        await page.tap("#avoid");
        assert.equal(new URL(page.url()).hash, "");
        assert.deepEqual(errors, []);
        console.log("PASS illustrated links, competing readings and spoiler gates");
    } catch (error) {
        console.error(page.url(), errors);
        throw error;
    } finally {
        await context.close();
    }
};
