import test from "node:test";
import assert from "node:assert/strict";
import { quality } from "./doomstadt/quality.js";

function simulate(q, width, height, dpr, time) {
    let result = [];
    q.restart();
    for (let i = 0; i < 80 && !q.done; i++) {
        const draw = q.next(i * 50, false, width, height, dpr);
        if (draw) {
            result.push(draw);
            q.complete(time);
        }
    }
    assert.ok(q.done);
    return result;
}
test("A capable 3x phone progresses through a preview to eight full-density samples", () => {
    const q = quality(true, 8192);
    const passes = simulate(q, 390, 844, 3, 27);
    assert.equal(passes[0].ratio, 2);
    assert.deepEqual(
        passes.slice(2).map((p) => p.index),
        [0, 1, 2, 3, 4, 5, 6, 7]
    );
    assert.equal(passes.at(-1).ratio, 3);
    assert.equal(q.next(9000, false, 390, 844, 3), null);
});
test("Large displays stop at UHD or the GPU's side limit, including after recovery", () => {
    for (const [side, limited, expected] of [
        [8192, false, 3840],
        [2048, false, 2048],
        [8192, true, 2716],
    ]) {
        const q = quality(false, side, limited);
        const pixels = simulate(q, 2560, 1440, 2, 18).at(-1).ratio * 2560;
        assert.ok(Math.abs(pixels - expected) < 1);
        q.recover();
        assert.ok(simulate(q, 2560, 1440, 2, 18).at(-1).ratio * 2560 < 2250);
    }
});
test("Slow samples retain the old resting resolution and avoid a second batch", () => {
    const passes = simulate(quality(false, 8192), 1920, 1080, 2, 155);
    assert.equal(passes.length, 4);
    assert.equal(Math.round(passes[3].ratio ** 2 * 1920 * 1080), 2840000);
});
test("Motion responds to sustained workload and can recover sharpness", () => {
    const q = quality(true, 8192);
    function motion(ms) {
        const pass = q.next(0, true, 430, 932, 3);
        assert.equal(pass.index, -1);
        q.complete(ms);
        return pass.ratio;
    }
    const start = motion(75);
    assert.equal(motion(75), start);
    motion(75);
    assert.ok(motion(17) < start);
    for (let i = 0; i < 17; i++) motion(17);
    assert.ok(motion(17) > start);
    q.restart();
    assert.equal(q.next(1, false, 430, 932, 3).index, 0);
});
test("Moving during the refinement pause cancels the pending samples", () => {
    const q = quality(false, 8192);
    const draw = (t, moving = false) => q.next(t, moving, 800, 600, 2);
    for (let i = 0; i < 4; i++) {
        assert.equal(draw(18 * i).index, i);
        q.complete(18);
    }
    assert.equal(draw(260), null);
    assert.equal(draw(270, true).index, -1);
    assert.equal(draw(580).index, 0);
});

test("Near-native estimates finish at native density and never regress after a fast orbit", () => {
    const q = quality(true, 8192);
    assert.equal(simulate(q, 390, 844, 3, 63).at(-1).ratio, 3);
    for (let i = 0; i < 48; i++) {
        q.next(i * 16, true, 390, 844, 3);
        q.complete(16);
    }
    const moving = q.next(800, true, 390, 844, 3);
    assert.equal(moving.ratio, 3);
    assert.equal(q.next(820, false, 390, 844, 3).ratio, moving.ratio);
});
