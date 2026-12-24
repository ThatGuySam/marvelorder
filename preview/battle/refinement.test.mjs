import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { refinement } from "./refinement.js";

test("zoom loads one finer field, refines smoothly and keeps geometry stable", async () => {
    const low = new T.Texture(),
        high = new T.Texture(),
        uniforms = {};
    let loads = 0,
        dirty = 0;
    const frame = refinement(
        low,
        uniforms,
        () => dirty++,
        async () => {
            loads++;
            return high;
        }
    );
    frame(0, 220, false);
    assert.equal(loads, 0);
    frame(1, 820, false);
    frame(2, 940, false);
    assert.equal(loads, 1);
    assert.equal(uniforms.fine.value, low);
    await Promise.resolve();
    assert.equal(dirty, 1);
    assert.equal(uniforms.fine.value, high);
    assert.equal(high.wrapS, T.RepeatWrapping);
    frame(20, 820, false);
    frame(180, 820, false);
    assert.equal(uniforms.refinement.value, 0.5);
    frame(341, 820, false);
    frame(365, 110, false);
    frame(390, 2010, false);
    assert.equal(uniforms.refinement.value, 1);
    assert.equal(loads, 1);
});

test("a failed fetch preserves the base and reduced motion skips the fade", async () => {
    const base = new T.Texture(),
        uniforms = {};
    let count = 0;
    const frame = refinement(
        base,
        uniforms,
        () => {},
        async () => {
            if (!count++) throw new Error("offline");
            return new T.Texture();
        }
    );
    frame(0, 710, true);
    await new Promise((resolve) => setImmediate(resolve));
    frame(2, 710, true);
    assert.equal(count, 1);
    assert.equal(uniforms.fine.value, base);
    frame(31000, 710, true);
    await Promise.resolve();
    frame(31040, 710, true);
    assert.equal(uniforms.refinement.value, 1);
    assert.equal(count, 2);
});
