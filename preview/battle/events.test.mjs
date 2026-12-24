import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { createEvents } from "./events.js";

test("all seven generated effects have distinct paths with finite 3D depth", () => {
    const group = new T.Group();
    const update = createEvents(group);
    const mesh = group.children[0],
        geo = mesh.geometry;
    const signatures = new Set();
    for (let i = 0; i < 7; i++) {
        update(i * 5, 9, true, i);
        const n = geo.instanceCount;
        assert.ok(n > 0 && n <= 4096);
        const paths = ["aStart", "aEnd"].map((key) =>
            geo.getAttribute(key).array.slice(0, n * 3)
        );
        assert.ok(paths.every((points) => points.every(Number.isFinite)));
        const radii = paths.flatMap((points) =>
            Array.from({ length: n }, (_, j) =>
                Math.hypot(...points.slice(j * 3, j * 3 + 3))
            )
        );
        assert.ok(Math.max(...radii) - Math.min(...radii) > 0.0001);
        signatures.add(geo.getAttribute("aTint").array.slice(0, 3).join());
    }
    assert.equal(signatures.size, 7);
    update(40, 9, false);
    assert.equal(mesh.visible, false);
    assert.equal(geo.instanceCount, 0);
    update.dispose();
    assert.equal(group.children.length, 0);
});

test("the blast illuminates local terrain and fades completely when motion stops", async () => {
    const { flashUniforms } = await import("./plasma.js");
    const lights = flashUniforms(T);
    const group = new T.Group();
    const update = createEvents(group, lights, () => 0.48);
    update(0, 9, true, 4);
    const a = lights.radiance.value[0].r;
    assert.ok(a > 0);
    const point = lights.flash.value[0];
    assert.ok(Math.abs(Math.hypot(point.x, point.y, point.z) - 1) < 1e-6);
    assert.ok(point.w > 0);
    update(0.7, 9, true, 4);
    assert.ok(lights.radiance.value[0].r < a);
    update(0.8, 9, false);
    assert.ok(lights.radiance.value.every((c) => c.getHex() === 0));
    update.dispose();
});
