import media from "./media.json";
import { distinctArt, publishable } from "./policy.js";
import { atlas } from "./atlas";
import { enrich } from "./editorial";
import { bounds } from "./bounds";
import { getHomepageListings } from "../src/helpers/node/homepage-listings";
import { ensureMappedListing } from "../src/helpers/node/listing";
import { isMCU } from "../src/helpers/listing-filters";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const root = "preview/site/";
await mkdir(root + "logos", { recursive: true });
const rows = (await getHomepageListings())
    .map((r) => {
        const m = ensureMappedListing(r);
        const date = m.isoDate?.slice(0, 10) || "";
        const phase = [
            "2008-04",
            "2013-04",
            "2016-04",
            "2021",
            "2023",
            "2025-07",
        ].filter((d) => date >= d).length;
        console.log(date, isMCU(m) ? "+" : "-", r.title, m.endpoint);
        const type =
            r.media_type || r.type || (r.first_air_date ? "tv" : "movie");
        const tmdb = type + "/" + r.id;
        const item = media[tmdb] || {};
        return {
            tmdb,
            backdrop: r.backdrop_path || undefined,
            amazon: /^https:\/\/(?:www\.amazon\.com|amzn\.to)\//.test(
                r.watchLinks?.amazon || ""
            )
                ? r.watchLinks.amazon
                : undefined,
            title: r.title,
            originalTitle: r.original_title !== r.title ? r.original_title : undefined,
            editUrl: m.githubEditUrl,
            description: r.overview || r.description || "",
            type,
            date: date,
            phase: date && date < "2028" ? phase : 7,
            mcu: isMCU(m),
            season: r.homepageSeasonLabel,
            url: new URL(m.endpoint, "https://marvelorder.com").href,
            src: item.art
                ? "https://image.tmdb.org/t/p/w500/" + item.art.key + ".png"
                : r.logo_on_black,
            artKey: item.art?.key,
            artScore: item.art?.score,
            logo: "",
        };
    })
    .sort((a, b) => (a.date || "z").localeCompare(b.date || "z"));
const jobs = rows.slice().reverse();
async function download() {
    while (jobs.length) {
        const r = jobs.pop()!;
        if (!r.src) continue;
        const file =
            "logos/" +
            new Bun.CryptoHasher("sha256")
                .update(r.src)
                .digest("hex")
                .slice(0, 16) +
            ".webp";
        if (!(await Bun.file(root + file).exists())) {
            const url = new URL(r.src, "https://marvelorder.com");
            if (!r.artKey) url.searchParams.set("width", "550");
            try {
                const res = await fetch(url, {
                    signal: AbortSignal.timeout(15000),
                });
                if (!res.ok) throw Error(String(res.status));
                await sharp(await res.arrayBuffer())
                    .trim({ threshold: 6 })
                    .resize({ width: 550, height: 330, fit: "inside" })
                    .webp({ quality: 94 })
                    .toFile(root + file);
            } catch (e) {
                console.warn("MISS", r.title, String(e));
                continue;
            }
        }
        Object.assign(r, { box: await bounds(root + file), logo: file });
    }
}
await Promise.all(Array.from({ length: 4 }, download));
const entries = distinctArt(
    enrich(rows.map(({ src, ...row }) => row)).filter(publishable)
);
for (const r of entries) r.trailer = media[r.tmdb]?.[r.season || "trailer"];
await Bun.write(root + "data.json", JSON.stringify(await atlas(root, entries)));
