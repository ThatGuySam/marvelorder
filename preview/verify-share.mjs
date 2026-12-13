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
