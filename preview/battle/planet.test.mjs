import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { planet } from "./planet.js";

test("fast flash, small slow pressure wave, and branched lightning", () => {
    const scene = new T.Scene();
    const update = planet(T, scene);
    const [blast, storm] = scene.children.filter((o) => o.isGroup);
    const ring = blast.children.find((o) => o.geometry.type === "RingGeometry");
    const plume = blast.children.find((o) => o.isPoints);
    const bolts = storm.children.find((o) => o.isLineSegments);
    update(0);
    update(0.5);
    const ignition = plume.material.uniforms.age.value;
    assert.ok(ignition > 0.13 && ignition < 0.19);
    const expected = 0.046 * (1 - (1 - (1.6 * ignition) / 5) ** 3);
    assert.ok(Math.abs(ring.scale.x - expected) < 1e-7);
    update(2);
    assert.ok(bolts.visible);
    const { position, color } = bolts.geometry.attributes;
    assert.ok(position.count > 1000 && position.array.every(Number.isFinite));
    assert.ok(
        color.count === position.count && color.array.every((v) => v > 0)
    );
    update(4);
    assert.ok(!plume.visible && blast.visible && ring.scale.x < 0.046);
    update(12);
    assert.ok(blast.visible && Math.abs(ring.scale.x - 0.046) < 1e-7);
    update(12, 1, false);
    assert.ok(!blast.visible && !storm.visible);
});
