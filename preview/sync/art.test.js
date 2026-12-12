import test from "node:test";
import assert from "node:assert/strict";
import { distinctArt, publishable } from "../policy.js";
import { applyArt, refreshArt } from "./art.js";
import { logoFrom, trailerFrom } from "../media.js";
const key = "abcdefghijk1234567890";
const html =
    '<li data-image-kind="title_logo" data-image-url="https://image.tmdb.org/t/p/original/' +
    key +
    '.png" data-language="en-US" data-image-width="640" data-image-height="245">';
test("keep seasons, distinguish shorts and suppress rumors", () => {
    const row = {
        url: "movie",
        logo: "poster",
        title: "Iron Man 2",
        type: "movie",
    };
    const rows = distinctArt([
        { ...row, title: "Stark Expo Shorts", type: "tv", url: "shorts" },
        row,
        { ...row, season: "Season 2" },
    ]);
    assert.deepEqual(
        rows.map((r) => r.logo),
        ["", "poster", "poster"]
    );
    assert(!publishable({ title: "Untitled New Project" }));
    assert(!publishable({ title: "Secret", status: "Unconfirmed" }));
});
test("restrict logo origins and match trailer season", () => {
    assert.equal(
        logoFrom(html.replace("image.tmdb.org", "example.com")),
        undefined
    );
    const clip =
        'data-site="YouTube" data-id="jNT92z4NGSQ" data-title="Season 2 Trailer"><h3 class="sub">Trailer &#x02022; 2m 30s &#x02022;';
    assert.equal(trailerFrom(clip, "Season 2").start, 75);
    assert.equal(trailerFrom(clip, "Season 1"), undefined);
});
test("two observations before new art, preserve reviewed replacements", async () => {
    const rows = [{ tmdb: "movie/123", logo: "" }];
    const storage = new Map();
    const env = {
        ASSETS: { fetch: async () => Response.json(rows) },
        CATALOG: {
            get: async (k) => JSON.parse(storage.get(k) || "null"),
            put: async (k, v) => storage.set(k, v),
        },
    };
    const original = globalThis.fetch;
    const bytes = new Uint8Array(700);
    bytes.set([137, 80, 78, 71]);
    bytes[25] = 6;
    globalThis.fetch = async (url) =>
        url.endsWith(".png")
            ? new Response(bytes, { headers: { "content-type": "image/png" } })
            : new Response(html);
    try {
        assert.equal((await refreshArt(env, 1)).promoted, 0);
        assert.equal((await refreshArt(env, 86400001)).promoted, 1);
        assert.equal(
            (await applyArt(env, rows))[0].logo,
            "/auto/" + key + ".png"
        );
        rows[0].logo = "/reviewed.png";
        assert.equal((await applyArt(env, rows))[0].logo, "/reviewed.png");
    } finally {
        globalThis.fetch = original;
    }
});
