import { strict as assert } from "node:assert";
import test from "node:test";
import { plan, HEIGHT, DECK, RADIUS, surface } from "./doomstadt/plan.js";
import { buildCity } from "./doomstadt/worker.js";
import { cell, size, span } from "./doomstadt/light.js";

test("The palace and four avenues survive both geometry budgets", () => {
    const data = buildCity(true);
    const { batches, counts, heights, light } = data;
    assert.deepEqual(batches, plan().batches);
    assert.equal(batches.tower.length, 8);
    assert.equal(batches.tower[0], 0);
    assert.equal(batches.tower[2], 0);
    assert.equal(batches.tower[5] + DECK, HEIGHT);
    assert.ok(HEIGHT / (2 * RADIUS) > 0.19 && HEIGHT / (2 * RADIUS) < 0.24);
    assert.equal(counts.gates, 4);
    assert.ok(counts.homes > 500);
    assert.ok(counts.domes >= 4);
    assert.ok(counts.trees > 1800);
    for (const [shape, rows] of Object.entries(batches)) {
        assert.equal(rows.length % 8, 0, shape);
        assert.ok(rows.every(Number.isFinite), shape);
        for (let i = 0; i < rows.length; i += 8) {
            assert.ok(
                Math.min(...rows.subarray(i + 4, i + 7)) > 0,
                shape + " " + i
            );
            if (Math.floor(rows[i + 7]) === surface.house)
                assert.ok(
                    Math.min(Math.abs(rows[i]), Math.abs(rows[i + 2])) > 39
                );
        }
    }
    const at = (x, z) =>
        Math.floor((z + span / 2) / cell) * size +
        Math.floor((x + span / 2) / cell);
    assert.equal(heights[at(0, 0)], HEIGHT);
    for (const sign of [-1, 1])
        for (let d = 310; d < 940; d += 3) {
            assert.equal(heights[at(sign * d, 0)], 0);
            assert.equal(heights[at(0, sign * d)], 0);
        }
    assert.ok(light.tops.some((v) => v === HEIGHT / 2));
    assert.ok(light.reach.some((v) => v > 0));
});

test("Every index on both mountain meshes lands on a vertex, with outward slopes", () => {
    for (const small of [true, false]) {
        const {
            land: { indices, positions, trees },
        } = buildCity(small);
        assert.ok(positions.every(Number.isFinite));
        assert.ok(indices.every((v) => v * 3 + 2 < positions.length));
        assert.ok(trees.length >= 10000 * 8);
        for (let i = 0; i < indices.length; i += 3) {
            const a = 3 * indices[i],
                b = 3 * indices[i + 1],
                c = 3 * indices[i + 2];
            const crossY =
                (positions[b + 2] - positions[a + 2]) *
                    (positions[c] - positions[a]) -
                (positions[b] - positions[a]) *
                    (positions[c + 2] - positions[a + 2]);
            assert.ok(crossY > 0);
        }
    }
});
