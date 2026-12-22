import assert from "node:assert/strict";
import worker from "./worker.js";
import routes from "./routes.json" with { type: "json" };
import { readFileSync } from "node:fs";

const origin = "https://marvelorder.com";
const env = {
    ASSETS: {fetch: url => new Response(readFileSync(new URL("./dist" + new URL(url).pathname, import.meta.url)))},
    MEDIA: {fetch: url => new Response(url)},
};
const get = (path, method = "GET") => worker.fetch(new Request(origin + path, {method}), env);
for (const route of routes) {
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
for (const path of ["/", "/timeline-other", "/en/", "/robots.txt", "/timeline/pages/0.html",
    "/timeline/title/missing/", "/timeline/motion?url=https://example.org", "/timeline//main.js"])
    assert.equal((await get(path)).status, 404);
assert.equal((await get("/timeline/", "HEAD")).body, null);
assert.equal((await get("/timeline/", "POST")).status, 405);
const xml = await (await get("/timeline/sitemap.xml")).text();
assert(!xml.includes("/title/"));
assert(!xml.includes("<loc>" + origin + "/timeline/</loc>"));
for (const route of routes.filter(path => path !== "/" && !path.startsWith("/title/"))) {
    assert(xml.includes("<loc>" + origin + "/timeline" + route + "</loc>"));
}
const media = "/motion?url=" + encodeURIComponent("https://youtu.be/Q7GtCsXn1yE");
assert.equal(await (await get("/timeline" + media)).text(), "https://media.invalid" + media);
console.log("PASS", routes.length, "canonical, indexing, redirect, isolation and media checks");
