import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { shards } from "./shards.js";
import { beacons, lightField, nightLights, plateHeights } from "./night.js";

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

test("bright embers and settlement chains continue across the far side", () => {
    const { position, data } = beacons();
    const sectors = [0, 0, 0];
    const hues = new Set();
    for (let i = 0; i < data.length; i += 3) {
        if (
            position[i + 2] >= -0.15 ||
            data[i + 1] !== 0 ||
            data[i + 2] <= 0.75
        )
            continue;
        const x = position[i];
        sectors[x < -0.39 ? 0 : x > 0.39 ? 2 : 1]++;
        hues.add(data[i]);
    }
    assert.ok(
        sectors.every((n) => n >= 5),
        "missing lights along the far side"
    );
    assert.ok(hues.has(0) && hues.has(1));
});

test("light from the settlements and hot faults wraps, with no daylight baked in", () => {
    const map = lightField({
        position: [0, 0, -1, 0, 0, 1, 1, 0, 0, -1, 0, 0],
        data: [0, 0, 1, 1, 0, 1, 3, 0, 1, 1, 2, 1],
    });
    const { width, height, data } = map.image;
    assert.equal(map.wrapS, T.RepeatWrapping);
    assert.equal(map.format, T.RGFormat);
    assert.equal(data.byteLength, 256 * 1024);
    const sample = (x, c) => data[2 * ((width * height) / 2 + x) + c];
    assert.ok(sample(0, 0) > 0);
    assert.equal(sample(0, 0), sample(width - 1, 0));
    assert.equal(sample(0, 1), 0);
    assert.ok(sample(width / 2, 1) > 0);
    assert.equal(sample(width / 2, 0), 0);
    assert.equal(sample(width / 4, 1), 0);
    assert.equal(sample((3 * width) / 4, 1), 0);
    assert.deepEqual(
        lightField(beacons()).image.data,
        lightField(beacons()).image.data
    );
});

test("lights attach to the uppermost shelf only on the traced face", () => {
    const raised = shards(new T.Texture(), {});
    const xy = [
        [0.638, -0.085],
        [0.55, 0.107],
        [0.756, -0.109],
    ];
    const position = xy.flatMap(([x, y]) => [
        x,
        y,
        Math.sqrt(1 - x * x - y * y),
    ]);
    const data = xy.flatMap(() => [1, 0, 1]);
    position.push(
        ...position.slice(0, 3),
        position[0],
        position[1],
        -position[2]
    );
    data.push(3, 0, 1, 1, 0, 1);
    const heights = plateHeights({ position, data }, raised.geometry);
    xy.forEach(([x, y], i) => {
        const ray = new T.Raycaster(
            new T.Vector3(x, y, 2),
            new T.Vector3(0, 0, -1)
        );
        const [hit] = ray.intersectObject(raised);
        assert.ok(hit, `no top surface at ${x}, ${y}`);
        assert.ok(
            Math.abs(heights[2 * i] - hit.point.z) < 1e-6,
            `incorrect height at ${x}, ${y}`
        );
        assert.ok(heights[2 * i + 1] > 0);
    });
    assert.deepEqual([...heights.slice(-4)], [0, 0, 0, 0]);
    raised.geometry.dispose();
    raised.material.dispose();
});

test("dragging on a dense screen changes lamp size without losing small lights", () => {
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
    const raised = shards(new T.Texture(), {});
    const points = nightLights(
        new T.Texture(),
        {},
        "",
        beacons(),
        raised.geometry
    );
    raised.material.dispose();
    raised.geometry.dispose();
    const { pixels, targetRadius } = points.material.uniforms;
    const renderer = { getDrawingBufferSize: (v) => v.set(750, 1500) };
    points.onBeforeRender(renderer, null, camera);
    assert.equal(pixels.value, 750);
    assert.equal(targetRadius.value, 750);
    camera.userData.pixelRadius = 1000;
    points.onBeforeRender(renderer, null, camera);
    assert.equal(pixels.value, 750);
    assert.equal(targetRadius.value, 1000);
    points.geometry.dispose();
    points.material.dispose();
});
