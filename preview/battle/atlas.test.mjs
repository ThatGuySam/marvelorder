import assert from "node:assert/strict";
import test from "node:test";
import { comics, points, spoken } from "./atlas.js";
import { frames } from "./references.js";
test("The atlas preserves all prior pins and distinguishes the numbered domains", () => {
    const byId = new Map(points.map((p) => [p.id, p]));
    assert.equal(byId.size, points.length);
    for (const id of Object.keys(frames)) assert.ok(byId.has(id), id);
    assert.equal(
        points.filter((p) => p.group.startsWith("Secret Wars")).length,
        41
    );
    for (const p of points) {
        assert.ok(p.text && p.name && p.url.startsWith("https://"), p.id);
        assert.ok(Math.abs(p.lat) < 90 && Math.abs(p.lon) <= 180);
    }
});

test("The spoiler-free atlas includes all comics and no film readings", () => {
    assert.equal(comics.length, 48);
    for (const p of comics) {
        assert.doesNotMatch(
            p.text,
            /Reed|film|credits scene|montage|Helios|Savage Land/i,
            p.id
        );
        assert.equal(p.placement, undefined);
    }
    assert.equal(comics.find((p) => p.id === "avalon").name, "Higher Avalon");
});

test("Only three names are spoken. Every placement is a separate interpretation", () => {
    assert.deepEqual(spoken.map((p) => p.id), [
        "avalon-film",
        "savage-land",
        "helios",
    ]);
    for (const p of spoken) {
        assert.match(p.url, /^https:\/\/thedirect.com\/article\//);
        assert.match(p.text, /Reed/);
        assert.ok(p.placement);
    }
    assert.match(spoken[1].placement, /notch/);
});
