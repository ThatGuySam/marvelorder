// Prove a release changed only what it meant to.
//   node preview/home/compare.mjs save .artifacts/before.json
//   node preview/home/compare.mjs check .artifacts/before.json
// check exits 0 when nothing changed except the homepage's own addresses, and the pages of
// titles whose release data changed in between. It names every one of them.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { guides } from "../site/guides.js";
import { phases, phasePath, titlePath } from "../site/routes.js";

const site = "https://marvelorder.com";
const [mode, file, via = site] = process.argv.slice(2);
if (!["save", "check"].includes(mode) || !file) throw Error("Usage: compare.mjs save|check FILE [ORIGIN]");
const homepage = ["/", "/?utm_source=x", "/?fbclid=x", "/timeline/", "/timeline/sitemap.xml",
    // Creator links open their watchlists in the homepage document.
    ...["disc-two", "techradar", "a-bit-of-everything"].map((name) => "/timeline/for/" + name + "/")];
const data = ["/timeline/data.json", "/timeline/catalog.json", "/timeline/releases.json"];
const eras = phases.map((_, p) => "/timeline" + phasePath(p));
const extra = [
    "/index.html", "/robots.txt", "/sitemap.xml", "/sitemap-index.xml", "/sitemap-0.xml", "/favicon.ico", "/favicon.svg", "/og-image.png",
    "/en", "/en/", "/en/iron-man-1726", "/en/iron-man-1726?utm_source=x", "/en/captain-america-4-894205", "/marvel-phase-0", "/stories/phase-one",
    "/no-such-page", "/api/no-such-endpoint", "/admin/", "/timeline", "/timeline/planner/",
    "/timeline/title/iron-man-1726", "/timeline/title/no-such-title/", "/timeline/api/corrections", "/timeline/api/list", "/timeline/api/calendar",
    "/timeline?utm_source=x", "/battleworld", "/battleworld/", "/battleworld?utm_source=x",
    ...guides.map((guide) => "/timeline" + guide.path),
];
// Code and styles. A release may change these, so they are listed and never counted as wrong.
const files = ["main.js", "ui.js", "space.js", "cinema.js", "routes.js", "guides.js", "share.js", "studio.js", "export.js", "creators.js",
    "planner.js", "watch.js", "schedule.js", "account.js", "corrections.js", "ics.js", "localforage.js",
    "style.css", "studio.css", "guide.css", "planner.css", "schedule.css", "overview.webp"].map((name) => "/timeline/" + name);
const read = async (path) => (await fetch(via + path)).json();
const rows = await read("/timeline/data.json");
const before = mode === "check" ? JSON.parse(readFileSync(file, "utf8")) : null;
const titles = [...rows, ...(before?.rows ?? [])].map((row) => "/timeline" + titlePath(row));
const sitemap = await (await fetch(site + "/sitemap-0.xml")).text();
const listed = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1].replace(site, ""));
const paths = [...new Set([...homepage, ...data, ...eras, ...extra, ...files, ...titles, ...listed])];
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

// The pages that show a title whose data is different now
function touchedPages() {
    const same = (a) => (b) => JSON.stringify(a) === JSON.stringify(b);
    const changed = [
        ...rows.filter((row) => !before.rows.some(same(row))),
        ...before.rows.filter((row) => !rows.some(same(row))),
    ];
    for (const row of rows.filter((row) => !before.rows.some(same(row)))) {
        const old = before.rows.find(({ slug }) => slug === row.slug);
        console.log(old ? "Changed" : "New", "·", [row.title, row.season, old && (old.date || "no date") + " to", row.date || "no date"].filter(Boolean).join(" "));
    }
    for (const row of before.rows.filter(({ slug }) => !rows.some((now) => now.slug === slug))) console.log("Gone ·", row.title, row.season ?? "");
    return new Set(changed.length ? [...data, ...changed.flatMap((row) => ["/timeline" + titlePath(row), eras[row.phase]])] : ["/timeline/releases.json"]);
}

if (mode === "save") {
    writeFileSync(file, JSON.stringify({ rows, result }, null, 1));
    const failed = Object.entries(result).filter(([, value]) => value.error || value.status >= 500);
    console.log("Saved", paths.length, "addresses.", failed.length, "failing:", JSON.stringify(failed));
} else {
    const expected = touchedPages();
    // Cloudflare names the character set of a file uploaded today and not of an older one. Every page
    // names it itself, so that is no change. For code only the content counts.
    const plain = (entry) => entry && { ...entry, "content-type": entry["content-type"]?.replace(/;\s*charset=utf-8$/i, "") };
    const reading = (all, path) => JSON.stringify(files.includes(path) ? [all[path]?.status, all[path]?.body] : plain(all[path]));
    const changed = [...new Set([...Object.keys(before.result), ...paths])]
        .filter((path) => reading(before.result, path) !== reading(result, path))
        // The page of a new title has no earlier reading.
        .filter((path) => before.result[path] || !expected.has(path) || result[path]?.status !== 200);
    const others = changed.filter((path) => ![...homepage, ...files].includes(path) && !expected.has(path));
    for (const path of others.slice(0, 20)) console.log(path, "\n  before", JSON.stringify(before.result[path]), "\n  now   ", JSON.stringify(result[path]));
    const code = changed.filter((path) => files.includes(path));
    if (code.length) console.log("Code and styles that changed:", code.join(" "));
    const pages = changed.filter((path) => !files.includes(path));
    console.log(!pages.length ? "PASS no page changed" : others.length ? "FAIL " + others.length + " other addresses changed" :
        "PASS only " + pages.join(" ") + " changed", "across", paths.length, "addresses");
    process.exitCode = others.length ? 1 : 0;
}
