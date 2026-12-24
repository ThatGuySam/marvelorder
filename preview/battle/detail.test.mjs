import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { lattice } from "./detail.js";

test("one repeatable volume covers all three axes within a 256 KiB budget", () => {
    const map = lattice();
    assert.equal(map.image.data.byteLength, 256 * 1024);
    assert.deepEqual(lattice().image.data, map.image.data);
    assert.equal(new Set(map.image.data).size, 256);
    for (const axis of ["wrapS", "wrapT", "wrapR"])
        assert.equal(map[axis], T.RepeatWrapping);
    assert.equal(map.magFilter, T.LinearFilter);
    assert.equal(map.minFilter, T.LinearFilter);
});
