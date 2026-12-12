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
        return {
            title: r.title,
            description: r.overview || r.description || "",
            type: r.media_type || r.type || (r.first_air_date ? "tv" : "movie"),
            date: date,
            phase: date && date < "2028" ? phase : 7,
            mcu: isMCU(m),
            season: r.homepageSeasonLabel,
            url: new URL(m.endpoint, "https://marvelorder.com").href,
            src: r.logo_on_black,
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
            url.searchParams.set("width", "550");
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
await Bun.write(
    root + "data.json",
    JSON.stringify(
        await atlas(root, enrich(rows.map(({ src, ...row }) => row)))
    )
);
