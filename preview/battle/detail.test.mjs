import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { lattice } from "./detail.js";

test("repeatable noise and three slopes occupy one MiB, independent of zoom", () => {
    const map = lattice();
    assert.equal(map.format, T.RGBAFormat);
    assert.equal(map.image.data.byteLength, 1024 * 1024);
    assert.deepEqual(lattice().image.data, map.image.data);
    const heights = map.image.data.filter((_, i) => i % 4 === 0);
    assert.equal(new Set(heights).size, 256);
    for (const axis of ["wrapS", "wrapT", "wrapR"])
        assert.equal(map[axis], T.RepeatWrapping);
    assert.equal(map.magFilter, T.LinearFilter);
    assert.equal(map.minFilter, T.LinearFilter);
});

test("gradient channels follow the same continuous field through all six faces", () => {
    const { data, width } = lattice().image;
    const index = ([x, y, z]) => 4 * (x + width * (y + width * z));
    for (let axis = 0; axis < 3; axis++) {
        for (const pos of [0, 1, 17, width - 2, width - 1]) {
            const point = [9, 30, 48];
            point[axis] = pos;
            const value = data[index(point) + axis + 1];
            point[axis] = (pos + 1) % width;
            const hi = data[index(point)];
            point[axis] = (pos + width - 1) % width;
            const lo = data[index(point)];
            assert.equal(value, Math.round((255 + hi - lo) / 2));
        }
    }
});
