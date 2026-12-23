// Proves a build is safe to release. No network. Run after build.mjs.
import assert from "node:assert/strict";
import worker from "./worker.js";
import routes from "./routes.json" with { type: "json" };
import snapshot from "../snapshot.json" with { type: "json" };
import { applyReleases, getCatalogUpcoming } from "../../src/helpers/node/updater/timeline-catalog.ts";
import { isFutureDate } from "../../src/helpers/node/updater/release-date.ts";
import { name, titlePath, when } from "../site/routes.js";
import { listPages } from "./render.js";
import { existsSync, readFileSync } from "node:fs";

const origin = "https://marvelorder.com";
const file = path => readFileSync(new URL("./dist" + path, import.meta.url), "utf8");
const base = {
    ASSETS: {async fetch(url) {
        const path = new URL("./dist" + new URL(url).pathname, import.meta.url);
        if (!existsSync(path)) return new Response(null, {status: 404});
        return new Response(readFileSync(path), {headers: {ETag: '"packaged"', "Cache-Control": "public, max-age=0, must-revalidate"}});
    }},
    MEDIA: {fetch: url => new Response(url)},
};
const fetchWith = env => (path, method = "GET") => worker.fetch(new Request(origin + path, {method}), env);
const packagedRows = JSON.parse(file("/catalog.json"));

// Every page, exactly as it was built
async function isPackaged(env) {
    const get = fetchWith(env);
    for (const [i, route] of routes.entries()) {
        const response = await get("/timeline" + route);
        assert.equal(response.status, 200, route);
        assert.equal(response.headers.get("ETag"), '"packaged"', route);
        assert.equal(await response.text(), file("/pages/" + i + ".html"), route);
    }
    for (const path of ["/timeline/data.json", "/timeline/catalog.json"])
        assert.equal(await (await get(path)).text(), file("/catalog.json"));
    for (const path of ["/timeline/title/zodiac/", "/timeline/releases.json"])
        assert.equal((await get(path)).status, 404);
}

// Whatever happens to the release data, the site is never worse than the build.
const reported = [];
const { error } = console;
console.error = entry => reported.push(entry.event);
const record = JSON.parse(readFileSync(new URL("../../test/fixtures/release-record.json", import.meta.url), "utf8"));
const kv = value => ({...base, RELEASES: {get: async () => value}});
const bad = fields => kv(JSON.stringify({...record, ...fields}));
for (const [label, env, expected] of [
    ["no namespace", base, []],
    ["empty namespace", kv(null), []],
    ["unreadable", {...base, RELEASES: {get: async () => { throw Error("KV is down"); }}}, ["releases unreadable"]],
    ["silent", {...base, RELEASES: {get: () => new Promise(() => {})}}, ["releases unreadable"]],
    ["not JSON", kv("<html>"), ["releases invalid"]],
    ["cut short", kv(JSON.stringify(record).slice(0, 9000)), ["releases invalid"]],
    ["another version", bad({version: 2}), ["releases invalid"]],
    ["no releases", bad({releases: []}), ["releases invalid"]],
    ["markup in a title", bad({releases: [{...record.releases[0], title: "<img src=x>"}]}), ["releases invalid"]],
    ["a script for a link", bad({releases: [{...record.releases[0], source: "javascript:alert(1)"}]}), ["releases invalid"]],
]) {
    reported.length = 0;
    await isPackaged(env);
    assert.deepEqual(reported, expected, label);
}
console.error = error;

// Addresses, headers and isolation, with and without newer data
const media = "/motion?url=" + encodeURIComponent("https://youtu.be/Q7GtCsXn1yE");
const fresh = kv(JSON.stringify(record));
const rows = applyReleases(packagedRows, record.releases, snapshot.date);
const titles = rows.map(titlePath);
const others = routes.filter(route => !route.startsWith("/title/"));
for (const [env, all] of [[base, routes], [fresh, [...others, ...titles]]]) {
    const get = fetchWith(env);
    for (const route of all) {
        const path = "/timeline" + route;
        const response = await get(path);
        assert.equal(response.status, 200);
        assert.equal(response.headers.has("X-Robots-Tag"), route.startsWith("/title/"));
        const canonical = origin + (route === "/" ? "/" : path);
        assert((await response.text()).includes('rel="canonical" href="' + canonical + '"'));
        const redirect = await get(path.slice(0,-1) + "?utm=test");
        assert.equal(redirect.status, 308);
        assert.equal(redirect.headers.get("location"), origin + path + "?utm=test");
    }
    for (const path of ["/", "/timeline-other", "/en/", "/robots.txt", "/timeline/pages/0.html", "/timeline/pages/lists.json",
        "/timeline/title/missing/", "/timeline/title/", "/timeline/missing.css", "/timeline/motion?url=https://example.org", "/timeline//main.js"])
        assert.equal((await get(path)).status, 404, path);
    assert.equal((await get("/timeline/", "HEAD")).body, null);
    assert.equal((await get("/timeline/", "POST")).status, 405);
    const xml = await (await get("/timeline/sitemap.xml")).text();
    assert(!xml.includes("/title/"));
    assert(!xml.includes("<loc>" + origin + "/timeline/</loc>"));
    for (const route of others.filter(path => path !== "/"))
        assert(xml.includes("<loc>" + origin + "/timeline" + route + "</loc>"));
    assert.equal(await (await get("/timeline" + media)).text(), "https://media.invalid" + media);
}

// The live Worker has databases but no secrets and no sender, so these two features are off.
const config = readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf8").replaceAll(/^\s*\/\/.*$/gm, "");
assert.deepEqual(Object.keys(JSON.parse(config)).filter(field => ["send_email", "vars"].includes(field)), []);
for (const [path, answer] of [["/timeline/api/list", {disabled: true}], ["/timeline/api/corrections", {enabled: false, mail: false}]])
    assert.deepEqual(await (await fetchWith({...fresh, ACCOUNT_DB: {}, CORRECTIONS_DB: {}})(path)).json(), answer);

// With newer data: the same titles, seasons and dates in the feed, the catalog and the pages
const get = fetchWith(fresh);
const text = async path => (await get(path)).text();
assert.deepEqual(JSON.parse(await text("/timeline/data.json")), rows);
assert.equal(await text("/timeline/catalog.json"), await text("/timeline/data.json"));
const response = await get("/timeline/releases.json");
assert.equal(response.headers.get("X-Robots-Tag"), "noindex");
assert.equal(response.headers.get("Content-Type"), "application/json");
const feed = await response.json();
const { corrections: _corrections, memory: _memory, ...shared } = record;
assert.deepEqual(feed, shared);
const today = record.checkedAt.slice(0, 10);
const label = ({ title, season = "", date }) => [title, season, date].join("|");
const upcoming = feed.releases.filter(({ state, date }) => state === "undated" || isFutureDate(date, today));
assert(upcoming.length > 5);
assert.deepEqual(getCatalogUpcoming(rows, today).map(label).sort(), upcoming.map(label).sort());

const escape = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
const changed = rows.filter(row => !packagedRows.some(old => JSON.stringify(old) === JSON.stringify(row)));
const home = await text("/timeline/");
assert.equal(home.match(/<ol class="titles">.*?<\/ol>/gs).join("").split("<li>").length - 1, rows.length);
for (const row of rows) {
    const entry = '">' + escape(name(row)) + "</a> <span>" + escape(when(row)) + "</span></li>";
    assert(home.includes(entry), entry);
}
for (const row of changed) {
    const html = await text("/timeline" + titlePath(row));
    assert(html.includes("<h1>" + escape(name(row)) + "</h1><p>" + escape(when(row)) + " · "), row.slug);
    assert(html.includes("<title>" + escape(name(row)).replaceAll("'", "&#39;") + " — Marvel Order</title>"), row.slug);
}
// Nothing else moves.
const touched = new Set(["/"]);
for (const row of packagedRows.filter(old => !rows.some(row => JSON.stringify(old) === JSON.stringify(row))).concat(changed)) {
    touched.add(titlePath(row));
    touched.add([...listPages][row.phase + 1]);
}
for (const [i, route] of routes.entries()) {
    const response = await get("/timeline" + route);
    const isSame = (await response.text()) === file("/pages/" + i + ".html");
    assert.equal(isSame, response.headers.has("ETag"), route);
    assert(isSame || touched.has(route), route + " changed");
}

// A record that goes away or breaks later leaves the last good data up, and then the build.
let clock = Date.now(), stored = JSON.stringify(record);
const real = Date.now;
Date.now = () => clock;
console.error = () => {};
const env = {...base, RELEASES: {get: async () => { if (stored === undefined) throw Error("down"); return stored; }}};
const shows = async () => (await (await fetchWith(env)("/timeline/data.json")).json()).length;
assert.equal(await shows(), rows.length);
stored = undefined;
clock += 61_000;
assert.equal(await shows(), rows.length);
clock += 25 * 3600_000;
assert.equal(await shows(), packagedRows.length);
stored = JSON.stringify(record);
assert.equal(await shows(), packagedRows.length, "looks again only after a minute");
clock += 61_000;
assert.equal(await shows(), rows.length);
stored = null;
clock += 61_000;
assert.equal(await shows(), packagedRows.length);
Date.now = real;
console.error = error;

console.log("PASS", routes.length, "canonical, indexing, redirect, isolation and media checks.",
    upcoming.length, "upcoming titles agree.", rows.length - packagedRows.length, "new titles have pages.", touched.size, "pages change with the saved release data");
