// Run separately from the offline build. Optionally supply a directory of
// previously captured public TMDB pages for a repeatable import.
import { readFile, writeFile } from "node:fs/promises";
import { logoFrom, trailerFrom } from "./media.js";
const root = new URL("./", import.meta.url);
const rows = JSON.parse(await readFile(new URL("site/data.json", root)));
const file = new URL("media.json", root);
const media = JSON.parse(await readFile(file));
const seen = new Map();
async function load(path) {
    if (seen.has(path)) return seen.get(path);
    let html = "";
    if (process.argv[2])
        html = await readFile(
            process.argv[2] + "/" + path.replaceAll("/", "_"),
            "utf8"
        ).catch(() => "");
    else {
        await new Promise((r) => setTimeout(r, 2000));
        const response = await fetch("https://www.themoviedb.org/" + path, {
            signal: AbortSignal.timeout(12000),
        });
        if ([429, 403].includes(response.status))
            throw Error("Stop on provider throttle");
        if (response.ok) html = await response.text();
    }
    seen.set(path, html);
    return html;
}
// Private, removed or age-gated YouTube sources observed 2026-12-12.
const unavailable = new Set([
    "uRTPGNlf2T0",
    "DHyGrsoAUVM",
    "MuNk8x9piIU",
    "cW1fKV3TfNo",
    "FyKWUTwSYAs",
]);
for (const r of rows) {
    const k =
        r.tmdb ||
        r.type +
            "/" +
            r.slug
                .replace(/-season-\d+$/, "")
                .split("-")
                .pop();
    if (!/^(movie|tv)\/\d+$/.test(k) || k === "movie/1474568") continue;
    const entry = media[k] || {};
    const field = r.season || "trailer";
    if (unavailable.has(entry[field]?.id)) delete entry[field];
    const trailer = trailerFrom(
        await load(k + "/videos"),
        r.season,
        unavailable
    );
    if (trailer && !entry[field]?.reviewed) entry[field] = trailer;
    if (
        !entry.art?.reviewed &&
        (!r.logo || r.artKey || ["movie/758025", "tv/69088"].includes(k))
    ) {
        const art = logoFrom(await load(k + "/images/logos"));
        if (art) entry.art = art;
    }
    if (Object.keys(entry).length) media[k] = entry;
    else delete media[k];
}
await writeFile(file, JSON.stringify(media, null, 2) + "\n");
