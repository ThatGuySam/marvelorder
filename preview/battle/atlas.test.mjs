import assert from "node:assert/strict";
import test from "node:test";
import { points } from "./atlas.js";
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
