import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { innerRadius } from "./cavity.js";
import {
    emptyPercent,
    modeledWall,
    slicePose,
    sectionClip,
    sectionEnd,
    sectionFace,
    sectionNormal,
    sectionOffset,
    sectionRadius,
    sectionStart,
} from "./section.js";

const kept = (point, cut = 1) =>
    sectionNormal.dot(new T.Vector3(...point)) <= sectionOffset(cut);

test("the cut starts outside the clouds and moves steadily inward", () => {
    assert.equal(sectionOffset(0), sectionStart);
    assert.ok(sectionStart > 1.047);
    assert.ok(Math.abs(sectionOffset(1) - sectionEnd) < 1e-12);
    for (let i = 1; i <= 20; i++)
        assert.ok(sectionOffset(i / 20) < sectionOffset((i - 1) / 20));
});

test("the full cut opens the hollow without passing its center", () => {
    assert.ok(sectionEnd > 0);
    const opening = Math.sqrt(innerRadius ** 2 - sectionEnd ** 2);
    assert.ok(opening > innerRadius * 0.98);
    assert.ok(kept([0, 0, 0]));
});

test("the western scar and vault lights stay while the east opens", () => {
    for (const point of [
        [-0.42, 0.2, 0.77],
        [-0.48, 0.35, 0.76],
        [-0.36, 0, 0.86],
        [-0.221, 0.231, 0.116],
        [-0.242, 0.164, 0.135],
        [-0.034, -0.077, 0.196],
    ])
        assert.ok(kept(point), `${point} should remain`);
    for (const point of [
        [0.9, 0.1, 0.4],
        [0.6, 0.6, 0.5],
        [0.3, 0, 0.95],
    ])
        assert.ok(!kept(point), `${point} should be removed`);
});

test("the shader uses the same plane as the tests", () => {
    const vector = sectionNormal
        .toArray()
        .map((v) => v.toFixed(6))
        .join(",");
    assert.ok(sectionClip.includes(`vec3(${vector})`));
    assert.ok(sectionClip.includes(sectionStart.toFixed(6)));
    assert.ok(sectionClip.includes(sectionEnd.toFixed(6)));
    assert.match(sectionClip, /return cut>0\. &&/);
});

test("the face lies on the plane, looks outward and covers the crust", () => {
    const uniforms = {
        cut: { value: 0 },
        mode: { value: 0 },
        plates: { value: null },
    };
    const face = sectionFace(uniforms, "");
    assert.equal(face.visible, false);
    assert.equal(face.material.uniforms.cut, uniforms.cut);

    const { position } = face.geometry.attributes;
    const { index } = face.geometry;
    const p = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i);
        assert.ok(Math.abs(p.dot(sectionNormal)) < 1e-6);
    }
    const corner = (i) =>
        new T.Vector3().fromBufferAttribute(position, index.getX(i));
    const highestCrust = 1.038;
    for (let i = 0; i < index.count; i += 3) {
        const triangle = new T.Triangle(
            corner(i),
            corner(i + 1),
            corner(i + 2)
        );
        const facing = triangle.getNormal(new T.Vector3());
        assert.ok(facing.dot(sectionNormal) > 0.9999);
        // Each outer edge must clear the terrain, not just its two corners.
        const rim = [triangle.a, triangle.b, triangle.c].filter(
            (v) => v.length() > 0.5
        );
        assert.equal(rim.length, 2);
        const middle = rim[0].clone().add(rim[1]).multiplyScalar(0.5);
        for (const cut of [0.1, 0.5, 1]) {
            const offset = sectionOffset(cut);
            const size = Math.sqrt(sectionRadius ** 2 - offset ** 2);
            const edge = middle
                .clone()
                .multiplyScalar(size)
                .addScaledVector(sectionNormal, offset);
            assert.ok(edge.length() > highestCrust);
        }
    }
});

test("The isolated slice faces the viewer and accounts for two shell walls", () => {
    const [yaw, pitch, roll] = slicePose.map((v) => v * T.MathUtils.DEG2RAD);
    const n = sectionNormal
        .clone()
        .applyEuler(new T.Euler(pitch, yaw, roll, "ZXY"));
    assert.ok(n.distanceTo(new T.Vector3(0, 0, 1)) < 1e-6);
    assert.equal(emptyPercent(modeledWall), innerRadius * 100);
    assert.equal(emptyPercent(20), 60);
    assert.equal(emptyPercent(40), 20);
});
