// Run after preview/mount/build.mjs. No network. The origin is a stub.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import home from "./worker.js";
import timeline from "../mount/worker.js";

const site = "https://marvelorder.com";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const packaged = {
    ASSETS: { fetch: (url) => new Response(readFileSync(new URL("../mount/dist" + new URL(url).pathname, import.meta.url))) },
};
// The same build with newer release data on top
const record = read("../../test/fixtures/release-record.json");
const updated = { ...packaged, RELEASES: { get: async () => record } };
let mount = packaged;
const TIMELINE = { fetch: (url, init) => timeline.fetch(new Request(url, init), mount) };
const passed = [];
globalThis.fetch = async (request) => {
    passed.push(request);
    return new Response("netlify " + request.url, { status: 418 });
};
const get = async (path, { env = {}, ...init } = {}) => {
    const request = new Request(site + path, init);
    passed.length = 0;
    const response = await home.fetch(request, { HOMEPAGE: "timeline", TIMELINE, ...env }, { passThroughOnException() {} });
    // Untouched requests reach Netlify as the same object, and its answer comes back as is.
    const untouched = passed.length === 1 && passed[0] === request && response.status === 418;
    return { response, untouched };
};

// Links on the old homepage, captured from the live page on 21 December 2026.
// Titles match on the trailing ID, so a renamed title still counts.
const previous = JSON.parse(read("./old-links.json"));
const key = (path) => path.match(/^\/en\/.*-(\d+)\/$/)?.[1] ?? path;

// The homepage, with and without the parameters that ads and social sites add.
async function checkHomepage() {
    const { response, untouched } = await get("/");
    assert(!untouched && response.status === 200);
    assert(!response.headers.has("X-Robots-Tag"));
    const html = await response.text();
    for (const path of ["/?utm_source=x", "/?fbclid=x", "/?", "/?scope=mcu"])
        assert.equal(await (await get(path)).response.text(), html, path);
    const head = await get("/", { method: "HEAD" });
    assert(head.response.status === 200 && !(await head.response.text()));
    const old = await timeline.fetch(new Request(site + "/timeline/"), mount);
    assert(old.status === 200 && (await old.text()) === html);

    const all = (pattern) => [...html.matchAll(pattern)].map((match) => match[1]);
    assert.deepEqual(all(/<link rel="canonical" href="([^"]*)"/g), [site + "/"]);
    assert.equal(all(/<(h1)[ >]/g).length, 1);
    const [title] = all(/<title>([^<]*)<\/title>/g);
    assert(/Marvel Movies and Shows in Order/.test(title) && /Marvel Order/.test(title) && title.length <= 60);
    const [description] = all(/<meta name="description" content="([^"]*)"/g);
    assert(description.length > 70 && description.length <= 160, description.length);
    const meta = Object.fromEntries([...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)].map((m) => m.slice(1)));
    assert.equal(meta["og:title"], title);
    assert.equal(meta["og:description"], description);
    assert.equal(meta["og:url"], site + "/");
    assert.equal(meta["twitter:card"], "summary_large_image");
    const image = new URL(meta["og:image"]);
    const png = readFileSync(new URL("../../public" + image.pathname, import.meta.url));
    assert.equal(image.origin, site);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)].map(String), [meta["og:image:width"], meta["og:image:height"]]);
    const schema = all(/<script type="application\/ld\+json">(.*?)<\/script>/gs).map((text) => JSON.parse(text));
    assert.equal(schema.length, 1);
    assert.deepEqual([schema[0]["@type"], schema[0].name, schema[0].url], ["WebSite", "Marvel Order", site + "/"]);

    // The same Google property as the /en/ pages, on the homepage document only.
    const [, property] = readFileSync(new URL("../../src/components/meta/google-analytics.astro", import.meta.url), "utf8").match(/gaMeasurementId = '(G-\w+)'/);
    assert(html.includes('const id = "' + property + '"') && html.includes("googletagmanager.com/gtag/js"));

    const links = new Set(all(/<a [^>]*?href="([^"]*)"/g).filter((href) => href.startsWith(site)).map((href) => key(href.slice(site.length))));
    const missing = previous.filter((path) => !links.has(key(path)));
    // preview/policy.js keeps untitled, unannounced projects off the timeline.
    assert.deepEqual(missing, missing.filter((path) => path.startsWith("/en/untitled-")), "lost links");
    const pages = new URL("../../src/pages/", import.meta.url);
    for (const file of readdirSync(new URL("en/lists/", pages))) assert(links.has("/en/lists/" + file.replace(".md", "/")), file);
    for (const path of links)
        if (path.startsWith("/stories/")) assert(existsSync(new URL("." + path.slice(0, -1) + ".md", pages)), path);
    return { html, links, missing };
}
const { html: before, missing } = await checkHomepage();

// Newer release data changes the list and nothing around it. Every link stays.
mount = updated;
const { html: after, links } = await checkHomepage();
mount = packaged;
const [first, last] = ['<ol class="titles">', '<h2 id="lists">'];
assert.equal(after.slice(0, after.indexOf(first)), before.slice(0, before.indexOf(first)));
assert.equal(after.slice(after.indexOf(last)), before.slice(before.indexOf(last)));
for (const { title, url, state } of JSON.parse(record).releases) {
    if (state !== "upcoming" && state !== "undated") continue;
    assert(after.includes(">" + title.replaceAll("&", "&amp;")), title);
    if (url) assert(links.has(key(new URL(url).pathname + "/")), url);
}
assert(after !== before);

const others = readdirSync(new URL("../mount/dist/pages/", import.meta.url)).filter((file) => file !== "0.html");
assert(others.length > 200 && !others.some((file) => read("../mount/dist/pages/" + file).includes("googletagmanager")));

// Without an account, wrangler stops when no one is there to pick one.
assert.match(read("./wrangler.jsonc"), /"account_id": "[0-9a-f]{32}"/);

// Every other address is Netlify's, and so is a form post to the homepage.
for (const path of ["/index.html", "//", "/en/", "/en/iron-man-1726/", "/en/iron-man-1726?utm_source=x", "/stories/phase-one/",
    "/marvel-phase-0/", "/api/seen", "/robots.txt", "/sitemap-0.xml", "/sitemap-index.xml", "/og-image.png", "/timeline?utm_source=x", "/nope"])
    assert((await get(path)).untouched, path);
assert((await get("/", { method: "POST", body: "x" })).untouched);

// Rollback, and what happens when the timeline breaks.
const quiet = console.error;
console.error = () => {};
for (const env of [
    { HOMEPAGE: "netlify" },
    { HOMEPAGE: undefined },
    { TIMELINE: { fetch: async () => new Response("", { status: 500 }) } },
    { TIMELINE: { fetch: async () => { throw Error("down"); } } },
]) assert((await get("/", { env })).untouched);
console.error = quiet;

const count = (paths, prefix) => paths.filter((path) => path.startsWith(prefix)).length;
const kept = (prefix) => count(previous, prefix) - count(missing, prefix) + "/" + count(previous, prefix);
console.log("PASS homepage, with and without newer release data. Old links kept:", kept("/en/"), "/en/,", kept("/stories/"), "/stories/,", kept("/marvel-"), "guides.",
    "Not linked:", missing.join(" ") || "none");
