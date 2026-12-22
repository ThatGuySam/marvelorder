// Prove a release changed only what it meant to.
//   node preview/home/compare.mjs save .artifacts/before.json
//   node preview/home/compare.mjs check .artifacts/before.json
// check exits 0 when nothing changed outside the homepage's own addresses.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const site = "https://marvelorder.com";
const [mode, file, via = site] = process.argv.slice(2);
if (!["save", "check"].includes(mode) || !file) throw Error("Usage: compare.mjs save|check FILE [ORIGIN]");
const homepage = ["/", "/?utm_source=x", "/?fbclid=x", "/timeline/", "/timeline/sitemap.xml",
    // Creator links open their watchlists in the homepage document.
    ...["disc-two", "techradar", "a-bit-of-everything"].map((name) => "/timeline/for/" + name + "/")];
const extra = [
    "/index.html", "/robots.txt", "/sitemap.xml", "/sitemap-index.xml", "/sitemap-0.xml", "/favicon.ico", "/favicon.svg", "/og-image.png",
    "/en", "/en/", "/en/iron-man-1726", "/en/iron-man-1726?utm_source=x", "/en/captain-america-4-894205", "/marvel-phase-0", "/stories/phase-one",
    "/no-such-page", "/api/no-such-endpoint", "/admin/", "/timeline", "/timeline/phase-one/", "/timeline/planner/", "/timeline/data.json",
    "/timeline/title/iron-man-1726/", "/timeline/api/corrections", "/timeline?utm_source=x", "/battleworld", "/battleworld/", "/battleworld?utm_source=x",
];
const sitemap = await (await fetch(site + "/sitemap-0.xml")).text();
const listed = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1].replace(site, ""));
const paths = [...new Set([...homepage, ...extra, ...listed])];
const kept = ["location", "content-type", "x-robots-tag", "cache-control", "strict-transport-security"];

async function record(path) {
    for (let attempt = 0; ; attempt++) {
        try {
            const response = await fetch(via + path, { redirect: "manual", signal: AbortSignal.timeout(30000) });
            const body = Buffer.from(await response.arrayBuffer());
            if (response.status >= 500 && attempt < 2) continue;
            const headers = Object.fromEntries(kept.map((name) => [name, response.headers.get(name)]));
            return { status: response.status, ...headers, body: createHash("sha256").update(body).digest("hex").slice(0, 16) };
        } catch (error) {
            if (attempt === 2) return { error: String(error) };
        }
    }
}
const result = {};
const queue = [...paths];
await Promise.all(Array.from({ length: 4 }, async () => {
    for (let path; (path = queue.shift()) !== undefined; ) result[path] = await record(path);
}));
if (mode === "save") {
    writeFileSync(file, JSON.stringify(result, null, 1));
    const failed = Object.entries(result).filter(([, value]) => value.error || value.status >= 500);
    console.log("Saved", paths.length, "addresses.", failed.length, "failing:", JSON.stringify(failed));
} else {
    const before = JSON.parse(readFileSync(file, "utf8"));
    const changed = [...new Set([...Object.keys(before), ...paths])].filter((path) => JSON.stringify(before[path]) !== JSON.stringify(result[path]));
    for (const path of changed.slice(0, 20)) console.log(path, "\n  before", JSON.stringify(before[path]), "\n  now   ", JSON.stringify(result[path]));
    const others = changed.filter((path) => !homepage.includes(path));
    console.log(!changed.length ? "PASS nothing changed" : others.length ? "FAIL " + others.length + " other addresses changed" :
        "PASS only " + changed.join(" ") + " changed", "across", paths.length, "addresses");
    process.exitCode = others.length ? 1 : 0;
}
