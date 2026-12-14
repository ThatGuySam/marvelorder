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

import { optic } from "./optic.js";

test("nine independent orbital events, with paused effects hidden", () => {
    const scene = new T.Scene(),
        advance = planet(T, scene);
    const slots = scene.children.filter((o) => o.isGroup);
    assert.equal(slots.length, 9);
    advance(0);
    for (let i = 0; i < 9; i++) {
        advance(0.38 * i + 0.01);
        assert.equal(slots[i].visible, true);
    }
    advance(4, 1, false);
    assert.ok(slots.every((s) => !s.visible));
});

test("a grazing optic burst sweeps a finite cloud track, a sky burst leaves none", () => {
    for (const low of [true, false]) {
        const scene = new T.Scene();
        const { update, uniforms } = optic(T, scene, () => (low ? 0.3 : 0.8));
        const {
            opticStart: { value: a },
            opticEnd: { value: b },
        } = uniforms;
        const beam = scene.getObjectByName("Optic burst");
        const eye = new T.Vector3(0, 0, 3);
        update(0, true, eye);
        update(1.6, true, eye);
        update(1.74, true, eye);
        assert.ok(beam.visible);
        const midpoint = new T.Vector3().copy(b);
        update(2, true, eye);
        const { origin, tip } = beam.material.uniforms;
        assert.equal(tip.value.length() > 1.2, !low);
        if (low) {
            assert.ok(a.w > 0 && b.w > 0);
            assert.ok(midpoint.distanceTo(b) > 0.1);
            assert.ok(
                new T.Vector3()
                    .copy(b)
                    .distanceTo(tip.value.clone().normalize()) < 1e-6
            );
            assert.ok(
                new T.Vector3()
                    .copy(a)
                    .distanceTo(origin.value.clone().normalize()) < 1e-6
            );
        } else assert.equal(a.w, 0);
        update(3, true, eye);
        assert.ok(!beam.visible && b.w === 0);
        assert.equal(a.w > 0, low);
        update(6.2, true, eye);
        assert.equal(a.w, 0);
    }
});
