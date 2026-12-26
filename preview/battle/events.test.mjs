import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { surfaceSites, chooseSite, launchSite } from "./sites.js";
import { flashUniforms } from "./plasma.js";
import { createEvents, expansion, durations, phoenix } from "./events.js";

test("all eight generated effects have distinct paths with finite 3D depth", () => {
    const group = new T.Group();
    const update = createEvents(group);
    const mesh = group.children[0],
        geo = mesh.geometry;
    const signatures = new Set();
    for (let i = 0; i < durations.length; i++) {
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
    assert.equal(signatures.size, 8);
    update(40, 9, false);
    assert.equal(mesh.visible, false);
    assert.equal(geo.instanceCount, 0);
    update.dispose();
    assert.equal(group.children.length, 0);
});

test("the blast illuminates local terrain and fades completely when motion stops", async () => {
    const lights = flashUniforms(T);
    const group = new T.Group();
    const update = createEvents(group, lights, () => 0.48);
    update(0, 9, true, 4);
    const a = lights.radiance.value[0].r;
    assert.ok(a > 0);
    const point = lights.flash.value[0];
    assert.ok(Math.abs(Math.hypot(point.x, point.y, point.z) - 1.0472) < 1e-6);
    assert.ok(point.w > 0);
    update(0.7, 9, true, 4);
    assert.ok(lights.radiance.value[0].r < a);
    update(0.8, 9, false);
    assert.ok(lights.radiance.value.every((c) => c.getHex() === 0));
    update.dispose();
});

test("a cropped limb samples visible depth across the phone and desktop, including corners", () => {
    let seed = 11;
    const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const [w, h] of [
        [0.4, 0.85],
        [0.72, 0.39],
    ]) {
        const camera = new T.OrthographicCamera(
            0.8 - w / 2,
            0.8 + w / 2,
            h / 2,
            -h / 2,
            0.01,
            12
        );
        camera.position.z = 4;
        camera.updateMatrixWorld();
        const bytes = new Uint8Array(64 * 64 * 4).fill(255);
        for (let i = 0; i < bytes.length; i += 4) {
            const u = (((i / 4) % 64) + 0.5) / 64,
                v = (Math.floor(i / 4 / 64) + 0.5) / 64;
            const x = camera.left + w * u,
                y = camera.bottom + h * v;
            const z2 = 1 - x * x - y * y;
            if (z2 < 0) continue;
            const d = Math.round(
                (65535 * (4 - Math.sqrt(z2) - camera.near)) /
                    (camera.far - camera.near)
            );
            bytes[i] = d >> 8;
            bytes[i + 1] = d & 255;
        }
        const sites = surfaceSites(camera, bytes);
        assert.ok(sites.length > 2000 && sites.length < 4096);
        assert.ok(sites.every((p) => Math.abs(p.length() - 1) < 0.0001));
        const hit = new Set();
        let middle = 0,
            p;
        for (let i = 0; i < 900; i++) {
            p = chooseSite(sites, camera, rand, p);
            const u = (p.x - camera.left) / w,
                v = (p.y - camera.bottom) / h;
            if (Math.abs(u - 0.5) < 0.2 && Math.abs(v - 0.5) < 0.2) middle++;
            hit.add([Math.floor(u * 4), Math.floor(v * 4)].join());
        }
        assert.ok(hit.size >= 12 && middle < 255);
        assert.equal(chooseSite([], camera, rand), null);
    }
});

test("a rotating impact starts on visible rock and keeps propagating past 20 seconds", () => {
    const fx = new T.Group(),
        lights = flashUniforms(T);
    const play = createEvents(fx, lights, () => 0.45);
    const view = { left: -0.5, right: 0.5, top: 0.4, bottom: -0.4 };
    const point = new T.Vector3(0.385, -0.303, 0.713);
    const pick = () => [point];
    play(0, 9, true, 4, view, null);
    assert.equal(fx.children[0].geometry.instanceCount, 0);
    fx.rotation.y = 0.16;
    play(0.1, 9, true, 4, view, pick);
    const origin = lights.flash.value[0].clone();
    const contact = new T.Vector3().copy(origin).applyQuaternion(fx.quaternion);
    assert.ok(contact.distanceTo(point) < 0.0033);
    const peak = lights.radiance.value[0].r;
    fx.rotation.y = 0.05;
    let wave = 0;
    for (const t of [1, 2, 4, 7, 10, 14, 18, 21]) {
        play(t, 11, true, 4, view, pick);
        assert.equal(lights.flash.value[0].x, origin.x);
        assert.ok(lights.radiance.value[0].r < peak * 0.25);
        const now = lights.wave.value[0];
        assert.ok(now.z > 0 && now.x > wave);
        wave = now.x;
    }
    assert.ok(wave > 0.13);
    assert.ok(durations[3] >= 27 && durations[4] >= 24);
    assert.ok(expansion(0.25, 1) > expansion(1, 1) - expansion(0.75, 1));
    play(21.5, 11, false);
    assert.ok(lights.wave.value.every((p) => p.z === 0));
    play.dispose();
});

test("ignitions shrink to a quarter of the width without shrinking the rise or the front", () => {
    const group = new T.Group(),
        lights = flashUniforms(T);
    const run = createEvents(group, lights, () => 0.5);
    const scale = 0.0126;
    const { geometry } = group.children[0];
    for (const kind of [3, 4, phoenix]) {
        run(0, 9, true, kind);
        const width = 1 / Math.sqrt(lights.flash.value[0].w);
        const previous = scale * (4.2 + 4.6 * Math.exp(-0.037 * 1.54));
        assert.ok(Math.abs(width / previous - 0.25) < 1e-5);
        const seconds = durations[kind];
        run(seconds * 0.5 - 0.037, 9, true, kind);
        const points = geometry.getAttribute("aStart");
        const origin = lights.flash.value[0];
        let height = 0;
        for (let i = 0; i < geometry.instanceCount; i++)
            height = Math.max(height, points.getZ(i) - origin.z);
        assert.ok(height > scale * 4 && height < scale * 6);
        const halfway = lights.wave.value[0].x;
        assert.ok(halfway > 0.11 && halfway < 0.13);
        run(seconds * 0.9, 9, true, kind);
        assert.ok(lights.wave.value[0].x > 0.16);
        assert.ok(lights.wave.value[0].z > 0.1);
        run(seconds, 9, true, kind, {}, null);
        assert.equal(lights.wave.value[0].z, 0);
    }
    run.dispose();
});

test("smoke rises into the hollow and an exterior strike disappears behind the globe", () => {
    const group = new T.Group(),
        lights = flashUniforms(T);
    const play = createEvents(group, lights, () => 0.43);
    const camera = new T.OrthographicCamera(-0.61, 0.61, 0.53, -0.53, 0.01, 12);
    const wall = new T.Vector3(-0.2, 0.124, -0.384);
    const near = new T.Vector3(0.27, 0.24, 0.91);
    const pick = () => [wall];
    play(0, 8, true, 3, camera, pick);
    play(3, 8, true, 3, camera, null);
    const flash = lights.flash.value[0];
    assert.ok(Math.abs(flash.z - wall.z - 0.0032) < 1e-6);
    const { geometry } = group.children[0];
    const smoke = geometry.getAttribute("aStart");
    const style = geometry.getAttribute("aStyle");
    let raised = 0;
    for (let i = 0; i < geometry.instanceCount; i++) {
        if (style.getZ(i) < 0 && smoke.getZ(i) > wall.z + 0.017) raised++;
    }
    assert.ok(raised > 4);
    play(4, 8, false);
    play(5, 8, true, 3, camera, () => [near]);
    group.rotation.y = Math.PI;
    play(6, 8, true, 3, camera, null);
    assert.equal(geometry.instanceCount, 0);
    assert.equal(lights.wave.value[0].z, 0);
    play.dispose();
});

test("the firebird favors a nearby clear launch without pulling strikes to the middle", () => {
    const camera = new T.OrthographicCamera(-0.32, 0.32, 0.32, -0.32, 0.01, 12);
    const anchor = new T.Vector3(0.255, -0.125, 0.86);
    const cliff = new T.Vector3(0.265, -0.065, 1.08);
    const gap = new T.Vector3(0.235, -0.125, 0.86);
    const middle = new T.Vector3(0.005, 0.005, 1);
    assert.equal(
        launchSite([middle, anchor, gap], camera, anchor, 0.01),
        anchor
    );
    assert.equal(
        launchSite([middle, anchor, gap, cliff], camera, anchor, 0.01),
        gap
    );
    assert.equal(
        launchSite([anchor, cliff, middle], camera, anchor, 0.01),
        anchor
    );
});

test("wings unfold above a fixed vent, turn with the terrain and dissolve before the shock", () => {
    const group = new T.Group(),
        lights = flashUniforms(T);
    group.rotation.set(0.23, -0.61, 0.13);
    const run = createEvents(group, lights, () => 0.45);
    const bird = group.getObjectByName("Firebird");
    const camera = new T.OrthographicCamera(
        0.455,
        0.895,
        0.26,
        -0.34,
        0.01,
        12
    );
    const spot = new T.Vector3(0.654, -0.092, 0.78);
    const sites = () => [spot];
    const frame = (t) => run(t, 7.4, true, phoenix, camera, sites);
    frame(0);
    assert.equal(bird.visible, false);
    assert.equal(lights.firelight.value.w, 0);
    const { geometry: g } = bird;
    function span() {
        assert.ok(
            g.instanceCount > 50 &&
                g.instanceCount <= g.getAttribute("tip").count
        );
        for (const name of ["root", "bend", "curl", "tip", "plume"]) {
            const a = g.getAttribute(name);
            assert.ok(
                a.array
                    .subarray(0, g.instanceCount * a.itemSize)
                    .every(Number.isFinite)
            );
        }
        const pts = g.getAttribute("tip");
        const x = Array.from({ length: g.instanceCount }, (_, i) =>
            pts.getX(i)
        );
        return Math.max(...x) - Math.min(...x);
    }
    frame(0.95);
    const folded = span();
    frame(3.5);
    assert.ok(span() > 2.5 * folded);
    assert.ok(lights.firelight.value.w > 1);
    const frameAtLaunch = bird.quaternion.clone();
    group.rotation.y -= 0.06;
    frame(6);
    assert.ok(bird.quaternion.equals(frameAtLaunch));
    const hit = new T.Vector3().copy(lights.flash.value[0]);
    assert.ok(hit.distanceTo(bird.position) < 1e-7);
    assert.ok(
        new T.Vector3().copy(lights.firelight.value).distanceTo(hit) > 0.055
    );
    frame(16);
    assert.equal(lights.firelight.value.w, 0);
    assert.equal(bird.visible, false);
    assert.equal(g.instanceCount, 0);
    assert.ok(lights.wave.value[0].z > 0.8);
    // Rewinding the clock starts a fresh ignition.
    frame(0);
    assert.equal(bird.visible, false);
    frame(4);
    assert.ok(bird.visible);
    run(5, 7.4, false);
    assert.equal(lights.firelight.value.w, 0);
    assert.equal(bird.visible, false);
    assert.equal(g.instanceCount, 0);
    run.dispose();
    assert.equal(group.children.length, 0);
});

test("ground strikes leave a narrow flash and a long wave at contact, including after the projectile is gone", () => {
    const group = new T.Group(),
        lights = flashUniforms(T);
    const play = createEvents(group, lights, () => 0.3);
    const camera = new T.OrthographicCamera(-0.31, 0.31, 0.32, -0.32, 0.01, 12);
    const point = new T.Vector3(-0.236, 0.187, 0.925);
    const pick = () => [point];
    const light = lights.flash.value[0],
        wave = lights.wave.value[0];
    const width = 0.0064 + 0.3 * 0.0026;
    for (const [k, strike] of [
        [0, 0.16],
        [5, 0.69],
        [6, 1 / 1.55],
    ]) {
        const hit = (strike - 0.22) * durations[k];
        group.rotation.y = -0.04;
        const frame = (t) => play(t, 8, true, k, camera, t === 0 ? pick : null);
        frame(0);
        if (hit > 0) {
            assert.equal(wave.x, 0);
            assert.ok(
                new T.Vector3()
                    .copy(light)
                    .applyQuaternion(group.quaternion)
                    .distanceTo(point) > 0.0033
            );
            frame(hit - 0.01);
            assert.equal(wave.x, 0);
        }
        frame(Math.max(0, hit) + 0.04);
        const at = light.clone();
        const site = new T.Vector3().copy(at).applyQuaternion(group.quaternion);
        assert.ok(site.distanceTo(point) < 0.0033);
        assert.ok(Math.abs(1 / Math.sqrt(at.w) - width) < 1e-6);
        assert.ok(wave.z > 0 && wave.x < 0.005);
        let radius = wave.x;
        group.rotation.y = 0.006;
        for (const elapsed of [0.7, 3, 7, 11, 16, 17.9]) {
            frame(hit + elapsed);
            assert.ok(light.equals(at));
            assert.ok(wave.z > 0 && wave.x > radius);
            radius = wave.x;
            if (elapsed > 6)
                assert.equal(group.children[0].geometry.instanceCount, 0);
        }
        assert.ok(radius > 0.14);
        frame(hit + 18.01);
        assert.equal(wave.z, 0);
    }
    play.dispose();
});

test("an outbound beam has no ground shock", () => {
    const group = new T.Group(),
        lights = flashUniforms(T);
    const play = createEvents(group, lights, () => 0.73);
    for (const t of [0, 0.7, 1.1, 1.9, 4]) {
        play(t, 9, true, 6, {}, t === 0 ? undefined : null);
        assert.equal(lights.wave.value[0].x, 0);
    }
    assert.equal(group.children[0].geometry.instanceCount, 0);
    play.dispose();
});

test("ordinary play includes firebirds and limits simultaneous pressure fronts even across many strikes", () => {
    let seed = 321;
    const rand = () =>
        ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const group = new T.Group(),
        lights = flashUniforms(T);
    const play = createEvents(group, lights, rand);
    let overlap = 0,
        flight = 0;
    for (let tick = 0; tick < 1800; tick++) {
        play(tick / 5, 9, true);
        const waves = lights.wave.value.filter((w) => w.z > 0);
        assert.ok(waves.length <= 2);
        assert.ok(waves.filter((w) => w.z > 0.74).length <= 1);
        if (waves.length === 2) overlap++;
        if (lights.firelight.value.w > 1) flight++;
    }
    assert.ok(overlap > 100 && flight > 10);
    play(361, 9, false);
    assert.equal(lights.firelight.value.w, 0);
    assert.ok(lights.wave.value.every((w) => !w.z));
    play.dispose();
});

test("a replay link holds the same opening across devices, then returns to local random strikes", () => {
    const view = new T.OrthographicCamera(-0.4, 0.4, 0.36, -0.36, 0.01, 12);
    const pick = () => [
        new T.Vector3(-0.323, 0.239, 0.98),
        new T.Vector3(-0.052, -0.081, 0.96),
        new T.Vector3(0.276, -0.223, 0.95),
    ];
    for (const show of [4, phoenix]) {
        function sample(fraction) {
            const lights = flashUniforms(T),
                group = new T.Group();
            const run = createEvents(group, lights, () => fraction);
            const tick = (t) => run(t, 7.4, true, -1, view, pick, show);
            tick(0);
            tick(5);
            assert.equal(lights.wave.value.filter((w) => w.z > 0).length, 1);
            const geo = group.children[0].geometry;
            const opening = [
                lights.flash.value[0].toArray(),
                lights.firelight.value.toArray(),
                lights.wave.value[0].toArray(),
                geo
                    .getAttribute("aStart")
                    .array.slice(0, 3 * geo.instanceCount),
            ];
            tick(durations[show] - 0.2);
            assert.ok(lights.wave.value[0].x > 0.14);
            assert.ok(lights.wave.value.slice(1).every((w) => w.x === 0));
            tick(durations[show]);
            const next = lights.flash.value[0].x;
            run.dispose();
            return { opening, next };
        }
        const a = sample(0.025),
            b = sample(0.91);
        assert.deepEqual(a.opening, b.opening);
        assert.notEqual(a.next, b.next);
    }
});
