// node preview/verify-share.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { limit, readTimeline, timelineURL } from "./site/share.js";

const catalog = JSON.parse(
    readFileSync(new URL("./site/data.json", import.meta.url))
);
const bySlug = new Map(catalog.map((r) => [r.slug, r]));
const first = bySlug.get("doctor-strange-in-the-multiverse-of-madness-453395");
const second = bySlug.get("the-fantastic-4-first-steps-617126");
const hash = (items, options) => new URL(timelineURL(items, options)).hash;

// Existing links must still work after catalog inserts or reordering.
const link = "#studio=1.0.jfom.qgcs~Before%20Secret%20Wars";
assert.equal(hash([first, second], { label: "Before Secret Wars" }), link);
assert.deepEqual(readTimeline(link, [second, first]).records, [first, second]);
assert.throws(() => readTimeline(link, [first]));
assert.throws(() => hash([]));
assert.throws(() => hash([first, first]));
assert.throws(() => hash(catalog.slice(0, limit + 1)));
for (const bad of [
    "#studio=2.0.jfom",
    "#studio=1.0.jfom.jfom",
    "#studio=1.0.jfom~%ff",
    "#embed=1.0.jfom~%00",
    "#embed=1.0.",
])
    assert.throws(() => readTimeline(bad, catalog));

// Titles that release data adds: no TMDB number, and seasons with names
const zodiac = { tmdb: "title/zodiac", title: "Zodiac" };
const second2 = { ...zodiac, season: "Season 2" };
const winter = { tmdb: "tv/138505", title: "Marvel Zombies", season: "The Winter Soldier" };
const later = { ...winter, season: "Season 2" };
const added = [zodiac, second2, winter, later];
assert.equal(hash(added), "#studio=1.0.-zodiac.-zodiac--2.5xqr--the-winter-soldier.5xqr-2");
assert.deepEqual(readTimeline(hash(added), [...catalog, ...added]).records, added);
assert.deepEqual(readTimeline(link, [...catalog, ...added]).records, [first, second]);
// Once TMDB has a number for it, the old link still finds it.
const numbered = { ...zodiac, tmdb: "tv/999" };
assert.deepEqual(readTimeline(hash([zodiac]), [...catalog, numbered]).records, [numbered]);
// One title no link can name leaves the rest alone.
const odd = { tmdb: "odd", title: "Odd" };
assert.deepEqual(readTimeline(link, [odd, first, second]).records, [first, second]);
assert.throws(() => hash([odd]));

for (let i = 0; i < catalog.length; i += limit) {
    const records = catalog.slice(i, i + limit).reverse();
    for (const sky of ["Aurora", "Nebula", "Stars"])
        for (const seconds of [4, 6, 10])
            for (const frame of ["wide", "tall"])
                for (const dates of [true, false]) {
                    const options = {
                        sky,
                        seconds,
                        frame,
                        dates,
                        label: 'É #雪 ~ <>&? " 🌟',
                        embed: dates,
                    };
                    assert.deepEqual(
                        readTimeline(hash(records, options), catalog),
                        { records, ...options }
                    );
                }
}
console.log(
    "PASS v1 timeline links, all titles, custom order, settings and invalid inputs"
);

import { creatorTimeline, creators } from "./site/creators.js";
for (const key of Object.keys(creators)) {
    const preset = creatorTimeline(key, catalog);
    assert.equal(preset.records.length, 10);
    assert.ok(preset.records.some((r) => r.tmdb === "movie/1003596"));
    const { records, ...settings } = preset;
    assert.deepEqual(readTimeline(hash(records, settings), catalog), {
        ...preset,
        embed: false,
    });
}
assert.equal(creatorTimeline("constructor", catalog), null);
const vision = creatorTimeline("a-bit-of-everything", catalog);
assert.deepEqual(
    vision.records.slice(0, 9),
    readTimeline(
        "#studio=1.2.8ol3-1.z8pa.169ow.qgcs.8htx.8ol3-2.1z1eg.15kf6.95a7~VisionQuest",
        catalog
    ).records
);
assert.equal(vision.dates, false);
console.log(
    "PASS creator watchlists, source order and editable link round trips"
);
