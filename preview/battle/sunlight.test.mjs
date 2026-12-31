import assert from "node:assert/strict";
import test from "node:test";
import { daylightCycle, sunDirection } from "./doomstadt/sunlight.js";

test("Sun travels west and descends continuously to the ridge", () => {
    let [east, height] = sunDirection(0);
    assert.ok(east > 0 && Math.abs(height - .072) < .001);
    for (let i = 1; i <= 100; i++) {
        const direction = sunDirection(i / 100);
        assert.ok(Math.abs(Math.hypot(...direction) - 1) < 1e-12);
        assert.ok(direction[0] < east && direction[1] < height);
        [east, height] = direction;
    }
    assert.ok(east < -.97 && Math.abs(height - .028) < .001);
});

test("Reversal retraces the visible light and stills resolve immediately", () => {
    const cycle = daylightCycle();
    cycle.set(true, 100);
    const quarter = cycle.advance(550);
    assert.equal(cycle.advance(1000), .5);
    cycle.set(false, 1000);
    assert.equal(cycle.advance(1000), .5);
    assert.equal(cycle.advance(1450), quarter);
    assert.equal(cycle.advance(1900), 0);
    assert.equal(cycle.moving, false);
    cycle.set(true, 2000, true);
    assert.equal(cycle.advance(2000), 1);
    cycle.set(false, 2010);
    assert.equal(cycle.advance(2020, true), 0);
    assert.equal(cycle.moving, false);
});
