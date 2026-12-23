// The whole chain in Cloudflare's runtime on this machine: saved source pages, the updater,
// local KV, the timeline, the homepage and the README. Run after preview/mount/build.mjs.
//   node preview/updater/check.mjs
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Response } from "miniflare";
import { start } from "../home/local.mjs";
import { isFutureDate } from "../../src/helpers/node/updater/release-date.ts";
import { getCatalogUpcoming } from "../../src/helpers/node/updater/timeline-catalog.ts";
import { name, when } from "../site/routes.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const fixture = (file) => read("../../test/fixtures/" + file);
const outline = fixture("wikipedia-mcu-outline.html");
const order = fixture("wikipedia-disney-order.html");
const corrections = fixture("release-corrections.json");
const saved = fixture("release-record.json");
const packagedHome = read("../mount/dist/pages/0.html");
const packagedData = read("../mount/dist/catalog.json");
const label = ({ title, season = "", date }) => [title, season, date].join("|");
const today = new Date().toISOString().slice(0, 10);

// What Wikipedia and GitHub answer
const sources = ({ outline: page = outline, corrections: file = corrections } = {}) => ({ url }) => {
    const { hostname, searchParams } = new URL(url);
    if (hostname === "raw.githubusercontent.com") return new Response(file, { status: file ? 200 : 404 });
    assert.equal(hostname, "en.wikipedia.org");
    const text = searchParams.get("page").startsWith("Outline") ? page : order;
    return text ? Response.json({ parse: { text } }) : new Response("", { status: 403 });
};

// A minute has to pass before a running timeline looks at KV again, so every step gets a new one.
async function step(title, { record, world, runs = 1 }, check) {
    const server = await start(0, "timeline", { record, source: sources(world) });
    const origin = await server.ready;
    const get = (path, init) => fetch(new URL(path, origin), { redirect: "manual", ...init });
    try {
        for (let run = 0; run < runs; run++) await server.update();
        const stored = await server.record.get();
        const site = {
            origin: origin.origin, get, record: server.record,
            home: await (await get("/")).text(),
            data: await (await get("/timeline/data.json")).text(),
            feed: await get("/timeline/releases.json").then((r) => (r.ok ? r.json() : null)),
        };
        await check(site);
        console.log("PASS", title);
        return stored;
    } finally {
        await server.dispose();
    }
}

// The same names, seasons and dates in the feed, the catalog and the homepage's list
function agree({ feed, data, home }) {
    const rows = JSON.parse(data);
    const upcoming = feed.releases.filter(({ state, date }) => state === "undated" || isFutureDate(date, today));
    assert.deepEqual(getCatalogUpcoming(rows, today).map(label).sort(), upcoming.map(label).sort());
    for (const row of rows) assert(home.includes(">" + name(row).replaceAll("&", "&amp;") + "</a> <span>" + when(row) + "<"), name(row));
    return upcoming;
}
const find = ({ releases }, id) => releases.find((release) => release.id === id);
const isPackaged = ({ home, data, feed }) => assert(home === packagedHome && data === packagedData && feed === null);

// Lets a change that is waiting for its second look have waited long enough
function age(record) {
    const data = JSON.parse(record);
    for (const seen of Object.values(data.memory.candidates))
        seen.firstSeen = new Date(Date.parse(seen.firstSeen) - 21 * 3600_000).toISOString();
    return JSON.stringify(data);
}

await step("an empty namespace shows the packaged site", { runs: 0 }, isPackaged);
await step("the first run fills it, and the site follows", {}, async (site) => {
    assert(agree(site).length > 5);
    assert.notEqual(site.home, packagedHome);
    assert(!("memory" in site.feed) && !("corrections" in site.feed));
    // A running timeline does not ask KV again for every page.
    await site.record.delete();
    assert.equal(await (await site.get("/")).text(), site.home);
});

const moved = { outline: outline.replaceAll("2027-12-17", "2028-02-18") };
const waiting = await step("a new date waits for a second look", { record: saved, world: moved }, (site) => {
    agree(site);
    assert.equal(find(site.feed, "movie/1003598").date, "2027-12-17");
});
const changed = await step("then it changes everywhere", { record: age(waiting), world: moved }, async (site) => {
    agree(site);
    assert.equal(find(site.feed, "movie/1003598").date, "2028-02-18");
    const page = await (await site.get("/timeline/title/avengers-secret-wars-1003598/")).text();
    assert(page.includes("<p>February 18, 2028 · "));
    for (const [era, isListed] of [["phase-six", false], ["mutant-saga", true]])
        assert.equal((await (await site.get("/timeline/" + era + "/")).text()).includes("Avengers: Secret Wars</a> February 18, 2028"), isListed);
});

const row = outline.lastIndexOf("<tr", outline.indexOf("Zodiac"));
const added = { outline: outline.slice(0, row) +
    '<tr><th scope="row" rowspan="2">Moon Girl &amp; Co</th><td>1</td><td><span class="dtstart">2029-05</span></td></tr>' +
    '<tr><td>2</td><td><span class="dtstart">2030</span></td></tr>' + outline.slice(row) };
const announced = await step("a new show with two seasons waits too", { record: changed, world: added }, (site) =>
    assert.equal(find(site.feed, "title/moon-girl-and-co"), undefined));
await step("then it has its own pages", { record: age(announced), world: added }, async (site) => {
    const upcoming = agree(site);
    assert(upcoming.some(({ id }) => id === "title/moon-girl-and-co/season-2"));
    for (const [slug, title, date] of [["moon-girl-and-co", "Moon Girl &amp; Co · Season 1", "May 2029"], ["moon-girl-and-co-season-2", "Moon Girl &amp; Co · Season 2", "2030"]]) {
        const response = await site.get("/timeline/title/" + slug + "/");
        const html = await response.text();
        assert.equal(response.headers.get("x-robots-tag"), "noindex");
        assert(html.includes("<title>" + title + " — Marvel Order</title>"), html.match(/<title>.*<\/title>/)[0]);
        assert(html.includes('<link rel="canonical" href="https://marvelorder.com/timeline/title/' + slug + '/">'));
        assert(html.includes("<p>" + date + " · "));
        assert.equal((await site.get("/timeline/title/" + slug)).status, 308);
    }
});

const failing = await step("a source that fails changes nothing but the report", { record: saved, world: { outline: "" } }, (site) => {
    agree(site);
    assert.deepEqual(site.feed.releases.map(label), JSON.parse(saved).releases.map(label));
    const [mcu, other] = site.feed.sources;
    assert(mcu.failingSince && mcu.problem.includes("HTTP 403") && !other.failingSince);
});
await step("and recovers by itself", { record: failing }, (site) => assert(site.feed.sources.every((source) => !source.failingSince)));
await step("a damaged record shows the packaged site", { record: saved.slice(0, 9000), runs: 0 }, isPackaged);
await step("until the next run repairs it", { record: saved.slice(0, 9000) }, agree);
await step("a merged correction arrives without a deploy", {
    record: saved,
    world: { corrections: JSON.stringify({ corrections: [...JSON.parse(corrections).corrections,
        { id: "title/zodiac", date: "2028-09-14", source: "https://www.marvel.com/zodiac", checked: today }] }) },
}, async (site) => {
    agree(site);
    assert((await (await site.get("/timeline/title/zodiac/")).text()).includes("September 14, 2028"));
    // A calendar can hold the new title, under the name the visitor sees.
    const headers = { origin: "https://marvelorder.com", "content-type": "application/json", "cf-connecting-ip": "192.0.2.1" };
    const save = (slug) => site.get("/timeline/api/calendar", {
        method: "POST", headers, body: JSON.stringify({ events: [{ slug, start: "2028-09-14T19:00:00.000Z" }] }),
    });
    assert.equal((await save("not-a-title")).status, 400);
    const created = await save("zodiac");
    assert.equal(created.status, 201);
    const calendar = await site.get("/timeline/api/calendar/" + (await created.json()).readToken + ".ics", { headers });
    assert((await calendar.text()).includes("SUMMARY:Zodiac\r\n"));
});
await step("a broken corrections file is ignored", { record: saved, world: { corrections: '{"corrections":[{}]}' } }, (site) => {
    agree(site);
    assert(site.feed.sources.find(({ id }) => id === "corrections").failingSince);
});

// The commands GitHub Actions runs, on a copy of the README and the title pages. The copy has no
// release data, because ours is newer than the saved pages.
const root = fileURLToPath(new URL("../../", import.meta.url));
const copy = mkdtempSync(join(tmpdir(), "marvelorder-readme-"));
const bun = (script, ...args) => new Promise((resolve) =>
    execFile("bun", [join(root, "scripts", script), ...args], { cwd: copy, env: { ...process.env, TMDB_API_KEY: "", GITHUB_ACTIONS: "", GITHUB_STEP_SUMMARY: "" } },
        (error, stdout, stderr) => resolve({ code: error ? error.code : 0, text: stdout + stderr })));
const update = ({ origin }) => bun("update.ts", origin + "/timeline/releases.json");
const compare = ({ origin }) => bun("check-live.ts", "README.md", origin);
try {
    for (const path of ["README.md", "src/json", "src/pages/en"]) cpSync(join(root, path), join(copy, path), { recursive: true });
    for (const name of ["releases", "mcu-releases", "disney-plus-order", "update-state"]) rmSync(join(copy, "src/json", name + ".json"), { force: true });
    await step("bun run update gives the README what the website shows", { record: saved }, async (site) => {
        const updated = await update(site);
        assert(updated.text.includes("Release data: from marvelorder.com"), updated.text);
        const compared = await compare(site);
        assert.equal(compared.code, 0, compared.text);
        assert(compared.text.includes("agree on all " + agree(site).length + " upcoming titles"), compared.text);
    });
    await step("bun run check:live sees a date that moved, and the next update takes it", { record: changed, world: moved }, async (site) => {
        const before = await compare(site);
        assert.equal(before.code, 1, before.text);
        assert(before.text.includes('Avengers: Secret Wars is "December 17, 2027" in the README and "February 18, 2028" on the website'), before.text);
        await update(site);
        const after = await compare(site);
        assert.equal(after.code, 0, after.text);
    });
} finally {
    rmSync(copy, { recursive: true });
}
