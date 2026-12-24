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
