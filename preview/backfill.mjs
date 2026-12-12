// Plan locally. Pass --apply explicitly to fetch missing clips from YouTube.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { trailerURL } from "./site/routes.js";

const [, , manifest, mode] = process.argv;
if (!manifest || (mode && mode !== "--apply"))
    throw Error("Expected a Wrangler motion-v1 key list and optional --apply");
const rows = JSON.parse(fs.readFileSync("preview/site/data.json"));
const cached = new Map(
    JSON.parse(fs.readFileSync(manifest)).map((entry) => [
        entry.name,
        entry.metadata?.type,
    ])
);
const missing = new Set();
let local = 0,
    remote = 0,
    noTrailer = 0;
for (const row of rows) {
    const url = trailerURL(row);
    if (!url) {
        noTrailer++;
        continue;
    }
    const { id, start } = row.trailer;
    if (fs.existsSync("preview/site/clips/" + id + ".mp4")) local++;
    else if (cached.get("motion-v1:" + id) === "video/mp4") remote++;
    else {
        if (!Number.isFinite(start) || start < 0)
            throw Error("Bad start for " + id);
        missing.add(url);
    }
}
console.log({ local, remoteOnly: remote, noTrailer, toFetch: missing.size });
if (mode === "--apply" && missing.size)
    execFileSync(process.execPath, ["preview/clip.mjs", ...missing], {
        stdio: "inherit",
    });
