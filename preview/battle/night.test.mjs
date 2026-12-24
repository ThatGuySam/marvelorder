import test from "node:test";
import assert from "node:assert/strict";
import { beacons } from "./night.js";

test("light clusters stay fixed on the sphere and refine in bounded tiers", () => {
    const { position, data } = beacons();
    assert.deepEqual(beacons().position, position);
    assert.equal(data.length, position.length);
    const levels = [0, 0, 0];
    for (let i = 0; i < position.length; i += 3) {
        assert.ok(Math.abs(Math.hypot(...position.slice(i, i + 3)) - 1) < 1e-6);
        levels[data[i + 1]]++;
        assert.ok(data[i + 2] > 0);
    }
    assert.ok(levels[0] > 60 && levels[1] > levels[0] && levels[2] > levels[1]);
    assert.ok(position.length / 3 < 20000);
});
