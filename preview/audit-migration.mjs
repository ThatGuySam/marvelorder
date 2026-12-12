// Compare an archived live urlset with the candidate build, without network calls.
// Matching listing links are review candidates only. Multiple seasons often share a URL.
import { readFileSync } from "node:fs";
import { titlePath } from "./site/routes.js";
const read = (path) => readFileSync(path, "utf8");
const origin = "https://marvelorder.com";
function urls(file) {
    const xml = read(file);
    const result = new Set();
    for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
        const url = new URL(loc);
        if (url.origin !== origin)
            throw Error("Unexpected sitemap origin " + url.origin);
        result.add(url.pathname);
    }
    if (!xml.includes("<urlset") || !result.size)
        throw Error("Expected nonempty sitemap urlset in " + file);
    return result;
}
const live = urls(process.argv[2]),
    candidate = urls("preview/dist/sitemap.xml");
const rows = JSON.parse(read("preview/dist/data.json"));
const inventory = Array.from(live, (path) => {
    const matches = rows
        .filter((row) => {
            if (!row.url) return false;
            const u = new URL(row.url);
            return (
                u.origin === origin && u.pathname.replace(/\/?$/, "/") === path
            );
        })
        .map(titlePath);
    return {
        path,
        action: candidate.has(path)
            ? "shared"
            : matches.length === 1
            ? "review equivalent"
            : matches.length
            ? "keep series hub"
            : "preserve original",
        matches,
    };
});
console.log(JSON.stringify(inventory, null, 2));
console.error({
    live: live.size,
    candidate: candidate.size,
    actions: inventory.reduce((a, r) => {
        a[r.action] = (a[r.action] || 0) + 1;
        return a;
    }, {}),
});
if (inventory.some((r) => r.action !== "shared")) process.exitCode = 1;
