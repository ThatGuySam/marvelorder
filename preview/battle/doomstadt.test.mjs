import { strict as assert } from "node:assert";
import test from "node:test";
import { plan, HEIGHT, RADIUS, surface } from "./doomstadt/plan.js";
import { forms } from "./doomstadt/forms.js";
import {
    ARENA,
    MARKET,
    ROSE,
    GUARDS,
    SILL,
    DECK,
    SLIT,
    FRONT,
    BODY,
    ROOF_FALL,
} from "./doomstadt/dimensions.js";
import { readFileSync } from "node:fs";
import { buildCity as model } from "./doomstadt/model.js";
import { columns, rows, highGround } from "./doomstadt/relief.js";
const relief = readFileSync(
    new URL("./doomstadt/assets/tatra.bin", import.meta.url)
);
const buildCity = (small) => model(small, relief);
import { clearOfOutpost } from "./doomstadt/outposts.js";
import { elevation, roadDistance } from "./doomstadt/valley.js";
import { cell, size, span } from "./doomstadt/light.js";

test("The palace and four avenues survive both geometry budgets", () => {
    const data = buildCity(true);
    const { batches, counts, heights, light } = data;
    assert.deepEqual(batches, plan().batches);
    const { positions, indices, finish } = data.palace;
    assert.equal(positions.length, finish.length * 3);
    assert.ok(positions.every(Number.isFinite));
    assert.ok(finish.every(Number.isFinite));
    assert.ok(indices.every((i) => i < finish.length));
    let peak = -Infinity,
        aperture = Infinity,
        notch = Infinity;
    for (let i = 0; i < positions.length; i += 3) {
        const x = Math.abs(positions[i]),
            y = positions[i + 1],
            z = positions[i + 2];
        if (finish[i / 3] === surface.brass) {
            peak = Math.max(peak, y);
            if (y > HEIGHT - 0.2) notch = Math.min(notch, x);
        }
        if (finish[i / 3] !== surface.palace) continue;
        if (z > 33) aperture = Math.min(aperture, Math.hypot(x, y - ROSE));
    }
    // The thin weathering strip stands a fraction above the roof.
    assert.ok(peak >= HEIGHT && peak < HEIGHT + 0.4);
    assert.ok(aperture >= 29.5 && aperture < 31);
    assert.ok(notch >= 8.7 && notch < 10.6);
    assert.ok(HEIGHT / (2 * RADIUS) > 0.19 && HEIGHT / (2 * RADIUS) < 0.24);
    assert.equal(counts.arenas, 1);
    assert.equal(counts.squares, 1);
    assert.equal(batches.dial.length, 8);
    assert.equal(batches.standard.length, 14 * 8);
    assert.equal(counts.gates, 4);
    assert.deepEqual(Array.from(batches.arena.slice(0, 3)), [
        ARENA.x,
        0,
        ARENA.z,
    ]);
    for (const motif of ["rosette", "lancet"]) {
        const rows = batches[motif];
        let outside = 0,
            inside = 0;
        for (let i = 0; i < rows.length; i += 8) {
            const r = Math.hypot(rows[i], rows[i + 2]);
            if (r > RADIUS + 10) outside++;
            if (r < RADIUS - 10 && r > RADIUS - 32) inside++;
        }
        assert.ok(outside >= 4 && inside >= 4, "Gate detail on both faces");
    }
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
            if (Math.floor(rows[i + 7]) === surface.house) {
                assert.ok(
                    Math.min(Math.abs(rows[i]), Math.abs(rows[i + 2])) > 39
                );
                const dx = ARENA.x - rows[i],
                    dz = ARENA.z - rows[i + 2],
                    a = rows[i + 3];
                const u = Math.max(
                    0,
                    Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) -
                        rows[i + 4] * 0.5
                );
                const v = Math.max(
                    0,
                    Math.abs(dz * Math.cos(a) + dx * Math.sin(a)) -
                        rows[i + 6] * 0.5
                );
                const x = u * Math.abs(Math.cos(a)) + v * Math.abs(Math.sin(a));
                const z = v * Math.abs(Math.cos(a)) + u * Math.abs(Math.sin(a));
                assert.ok(
                    Math.hypot(x / 51, z / 68) > 1,
                    "A home overlaps the arena"
                );
            }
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

test("The arena and cut-glass ornaments keep a valid finish on every face", () => {
    for (const key of [
        "arena",
        "rosette",
        "lancet",
        "halo",
        "standard",
        "orbitals",
        "dial",
        "portal",
        "hip",
    ]) {
        const g = forms[key]();
        const { position, normal, finish } = g.attributes;
        assert.ok(position.array.every(Number.isFinite));
        assert.ok(normal.array.every(Number.isFinite));
        assert.ok(g.index.array.every((i) => i < position.count));
        assert.equal(finish.count, position.count);
        assert.ok(
            finish.array.every((id) =>
                Object.values(surface).includes(Math.floor(id))
            )
        );
    }
});
test("The World Tree has finite, indexed branches and independent leaf clusters", () => {
    const data = plan();
    const tree = forms.trunk(data);
    const { position, normal, uv } = tree.attributes;
    assert.ok(tree.index.array.every((v) => v < position.count));
    for (const att of [normal, position, uv]) {
        assert.equal(att.count, position.count);
        assert.ok(att.array.every(Number.isFinite));
    }
    const leaves = data.trees.filter((v, i) => i % 8 === 5 && v === 4);
    assert.ok(leaves.length >= 128);
});
test("The scaled relief augments the far ridges without changing the navigable valley", () => {
    assert.equal(relief.length, columns * rows);
    assert.ok(relief.some((h) => h > 233));
    assert.equal(highGround(relief, 4100, -3100, 5140, 58), 58);
    const land = buildCity(true).land;
    const heights = land.positions.filter((v, i) => i % 3 === 1);
    const peak = heights.reduce((h, v) => Math.max(h, v), 0);
    assert.ok(peak > 880 && peak < 1500, peak + "m mountain silhouette");
});
test("Every index on both mountain meshes lands on a vertex, with outward slopes", () => {
    for (const small of [true, false]) {
        const {
            land: { indices, positions, trees },
        } = buildCity(small);
        assert.ok(positions.every(Number.isFinite));
        assert.ok(indices.every((v) => v * 3 + 2 < positions.length));
        assert.ok(trees.length >= 10000 * 8);
        assert.ok(trees.every(Number.isFinite));
        for (let i = 0; i < trees.length; i += 8) {
            const x = trees[i],
                z = trees[i + 2];
            assert.ok(roadDistance(x, z) >= 11.99, "A tree crosses a pass");
            assert.ok(clearOfOutpost(x, z), "A tree crosses a lodge");
        }
        const exposures = trees
            .filter((v, i) => i % 8 === 7)
            .map((v) => 2 * Math.abs(v - 0.5));
        assert.ok(
            exposures.some((v) => v >= 0.95) && exposures.some((v) => v < 0.2)
        );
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
import { PerspectiveCamera, Vector3 } from "three";
import {
    applyView,
    between,
    constrain,
    decodeVisit,
    encodeVisit,
    focusAt,
    translate,
    travel,
    views,
} from "./doomstadt/camera.js";
import { points } from "./atlas.js";
import { projectURL } from "./share-view.js";
import { describe } from "./publisher.js";

test("The capital stays on the high shelf east of Manhattan, southeast of Doomgard", () => {
    const get = (id) => points.find((p) => p.id === id);
    const city = get("doomstadt"),
        gate = get("doomgard");
    assert.ok(city.lon > get("manhattan").lon);
    assert.ok(city.lon > gate.lon && city.lat < gate.lat);
    assert.deepEqual([city.lon, city.lat], [6, 26]);
    assert.equal(city.group, "Secret Wars · 19");
});
test("City links round-trip each view and reject unsafe or partial cameras", () => {
    for (const id of Object.keys(views)) {
        const p = decodeVisit(id);
        const state = {
            location: "doomstadt",
            city: encodeVisit(p),
            finish: "metal",
        };
        const url = new URL(projectURL(state));
        assert.deepEqual(decodeVisit(url.searchParams.get("city")), p);
        assert.equal(url.hash, "#doomstadt");
        assert.match(describe({ ...state, city: id }).caption, /Film spoilers/);
    }
    assert.ok(!projectURL({ city: "skyline" }).includes("city="));
    assert.ok(
        !projectURL({ city: "a&bogus=1", location: "doomstadt" }).includes(
            "bogus"
        )
    );
    for (const query of [
        "",
        "__proto__",
        null,
        "0,1,2,3,4,5",
        "0,1,65,0,8,0,66",
        "1,1,410,10,415,0,30",
        "0,0,650,890,4,888,31",
        "0,0,0,0,8,4,33",
        "NaN,0,9999,0,5,5,31",
    ]) {
        assert.equal(decodeVisit(query), null, query);
    }
});
test("Focal-plane pan and zoom hold the anchor at the same pixel even mid-pinch", () => {
    const heights = new Uint16Array(size * size);
    for (const [w, h] of [
        [390, 844],
        [1440, 810],
        [812, 375],
    ]) {
        const camera = new PerspectiveCamera(30, 1, 1, 18000);
        const p = views.skyline;
        applyView(camera, p, w / h, heights);
        const x = w * 0.55,
            y = h * 0.42;
        const anchor = new Vector3(
            (x / w) * 2 - 1,
            1 - (y / h) * 2,
            0
        ).unproject(camera);
        anchor
            .sub(camera.position)
            .multiplyScalar(
                p.distance /
                    -anchor
                        .clone()
                        .applyQuaternion(camera.quaternion.clone().invert()).z
            )
            .add(camera.position);
        const moved = translate(p, w, h, -17, 9, 1.31, x, y);
        applyView(camera, moved, w / h, heights);
        anchor.project(camera);
        assert.ok(Math.abs((anchor.x + 1) * w * 0.5 - x + 17) < 0.001);
        assert.ok(Math.abs((1 - anchor.y) * h * 0.5 - y - 9) < 0.001);
    }
});
test("Closest point, fly-to and unrestricted pan stay outside the tower", () => {
    const heights = buildCity(true).heights;
    const camera = new PerspectiveCamera(30, 1, 1, 18000);
    for (const [name, shot] of Object.entries(views)) {
        applyView(camera, shot, 1.77, heights);
        const expected = new Vector3()
            .setFromSphericalCoords(
                shot.distance,
                Math.PI / 2 - shot.pitch,
                shot.yaw
            )
            .add(new Vector3(shot.x, shot.y, shot.z));
        assert.ok(camera.position.distanceTo(expected) < 1e-5, name);
        if (shot.inside) {
            assert.equal(camera.far, 85);
            continue;
        }
        const focus = focusAt(camera, heights, 0.5, 0.5);
        assert.ok(focus, name);
        if (name === "market") {
            assert.ok(
                Math.hypot(focus.x - MARKET.x, focus.z - MARKET.z) < 60,
                name
            );
        } else if (name === "arena") {
            assert.ok(
                Math.hypot(focus.x - ARENA.x, focus.z - ARENA.z) < 58,
                name
            );
        } else if (name !== "garden")
            assert.ok(Math.hypot(focus.x, focus.z) < 120, name);
    }
    for (let i = 0; i < 500; i++) {
        const p = constrain({
            ...between(views.crown, views.map, i / 500),
            x: Math.sin(i * 0.63) * 140,
            z: Math.cos(i * 0.47) * 130,
            distance: i * 0.46,
        });
        applyView(camera, p, 1, heights);
        const { x, y, z } = camera.position;
        assert.ok([x, y, z].every(Number.isFinite));
        assert.ok(y > HEIGHT || Math.hypot(x, z) >= 74.9);
    }
    const pan = translate(views.skyline, 390, 844, 50000, 50000, 1);
    assert.ok(Math.hypot(pan.x, pan.z) <= 914);
    assert.equal(pan.y, HEIGHT);
});
import { hall, finish } from "./doomstadt/hall.js";
test("The throne room fits its walls and keeps the visitor in front of the steps", () => {
    const { positions, indices, finish: surfaceIds } = hall();
    assert.ok(positions.every(Number.isFinite));
    assert.ok(indices.every((index) => index * 3 + 2 < positions.length));
    assert.equal(positions.length, surfaceIds.length * 3);
    assert.ok(surfaceIds.every((id) => Object.values(finish).includes(id)));
    for (let i = 0; i < positions.length; i += 3) {
        assert.ok(Math.abs(positions[i]) < 11.65);
        assert.ok(positions[i + 1] > -0.65 && positions[i + 1] < 13);
        assert.ok(positions[i + 2] > -4 && positions[i + 2] < 27.2);
    }
    const camera = new PerspectiveCamera();
    for (let i = 0; i < 200; i++) {
        const p = constrain({
            ...views.court,
            x: 9 * Math.sin(i),
            y: i * 0.1,
            z: i * 0.11,
            distance: i * 0.18,
            pitch: Math.sin(i * 0.31),
            yaw: Math.cos(i * 0.72) * 4,
        });
        const saved = decodeVisit(encodeVisit(p));
        assert.equal(saved.inside, true);
        applyView(camera, saved, 0.45);
        assert.ok(Math.abs(camera.position.x) <= 8.36);
        assert.ok(camera.position.y >= 0.83 && camera.position.y < 11);
        assert.ok(camera.position.z >= 1.69 && camera.position.z < 24);
    }
    assert.equal(decodeVisit("court,0,0,862,0,32,6,36"), null);
    assert.equal(decodeVisit("court,0,0,-1,0,4,0,53"), null);
});
test("The opening projection keeps the aerial silhouette and the palace centered", () => {
    const camera = new PerspectiveCamera();
    applyView(camera, views.skyline, 1050 / 590, new Uint16Array(size * size));
    const crown = new Vector3(0, HEIGHT, 0).project(camera);
    const plinth = new Vector3(0, 36, 0).project(camera);
    // In the uncropped reference the roof and the deck are about 125
    // and 348 pixels down the 590 px frame. X is recentered for orbit.
    assert.ok(Math.abs(crown.x) < 0.001);
    assert.ok(Math.abs((1 - crown.y) * 295 - 125) < 9);
    assert.ok(Math.abs((1 - plinth.y) * 295 - 348) < 9);
});
test("The 24 outlying courts have level foundations and keep the passes clear", () => {
    const rows = plan().batches.block;
    let count = 0;
    for (let i = 0; i < rows.length; i += 8) {
        const [x, y, z, a, w, h, d] = rows.subarray(i, i + 7);
        if (Math.hypot(x, z) < RADIUS + 50 || w !== 49 || d !== 46) continue;
        count++;
        assert.ok(roadDistance(x, z) > 53);
        const c = Math.cos(a),
            s = Math.sin(a);
        for (const dx of [-24, 0, 24])
            for (const dz of [-23, 0, 23]) {
                const ground = elevation(
                    x + dx * c + dz * s,
                    z + dz * c - dx * s
                );
                assert.ok(ground > y - h / 2 && ground < y + h / 2);
            }
    }
    assert.equal(count, 24);
});
import { generate } from "./doomstadt/generate.js";
test("A silent or blocked geometry worker falls back once, and a successful worker stops", async () => {
    let stopped = 0;
    const source = new URL(
        "data:text/javascript,export function buildCity(small){return small ? 2 : 1}"
    );
    class Worker {
        postMessage({ small }) {
            this.onmessage({ data: small ? 4 : 3 });
        }
        terminate() {
            stopped++;
        }
    }
    class Silent extends Worker {
        postMessage() {}
    }
    class Broken extends Worker {
        postMessage() {
            this.onmessageerror();
            this.onmessage({ data: 4 });
        }
    }
    class Blocked {
        constructor() {
            throw new Error("Worker blocked");
        }
    }
    assert.equal(await generate(true, source, Worker), 4);
    assert.equal(await generate(true, source, Silent, 10), 2);
    assert.equal(await generate(false, source, Broken), 1);
    assert.equal(await generate(false, source, Blocked), 1);
    assert.equal(await generate(true, source, null), 2);
    assert.equal(stopped, 3);
});
test("The earlier finish shares only with a city and keeps the custom camera", () => {
    const city = encodeVisit({ ...views.gate, yaw: 0.24 });
    const url = new URL(
        projectURL({ location: "doomstadt", city, earlier: true })
    );
    assert.equal(url.searchParams.get("city"), city);
    assert.equal(url.searchParams.get("tower"), "dark");
    assert.ok(
        !projectURL({ location: "doomstadt", earlier: true }).includes("tower=")
    );
    assert.ok(
        !projectURL({ location: "manhattan", city, earlier: true }).includes(
            "tower="
        )
    );
    assert.match(describe({ city, earlier: true }).caption, /study/);
});
test("Gate matches the relative landmarks of the 640 by 797 front reference", () => {
    const camera = new PerspectiveCamera();
    applyView(camera, views.gate, 640 / 797, new Uint16Array(size * size));
    const project = (...p) => new Vector3(...p).project(camera);
    const crown = project(SLIT, HEIGHT, FRONT);
    // Compare in the source frame with the same crop. In the browser we
    // leave space for the title, controls and the view on either side.
    const ratio = 590 / (crown.y - project(0, DECK, 152).y);
    function near(point, x, y) {
        const p = project(...point);
        assert.ok(Math.abs(p.x * ratio * (640 / 797) - x) < 5, "X of " + point);
        assert.ok(
            Math.abs(26 + (crown.y - p.y) * ratio - y) < 5,
            "Y of " + point
        );
    }
    near([BODY / 2, HEIGHT - ROOF_FALL, 1], 117, 43);
    near([0, ROSE, 45], 0, 132);
    near([0, SILL, 40], 0, 453);
    for (const { x, z, scale } of GUARDS) {
        const front = z > 0;
        near([x, DECK, z], front ? 229 : 139, front ? 616 : 516);
        near(
            [x, DECK + scale * 39.81, z],
            front ? 229 : 139,
            front ? 513 : 457
        );
    }
});
test("Map keeps all four gates clear of the bottom controls", () => {
    const camera = new PerspectiveCamera();
    for (const aspect of [1366 / 768, 390 / 844]) {
        applyView(camera, views.map, aspect, new Uint16Array(size * size));
        for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            const p = new Vector3(
                Math.sin(a) * (RADIUS + 16),
                32,
                Math.cos(a) * (RADIUS + 16)
            ).project(camera);
            assert.ok(Math.abs(p.x) < 0.82 && p.y > -0.75 && p.y < 0.8);
        }
    }
});
test("Close zoom changes the lens beyond the safe eye position and round-trips", () => {
    const camera = new PerspectiveCamera();
    const map = new Uint16Array(size * size);
    const p = { ...views.crown, distance: 65, z: 82 };
    const close = translate(p, 1200, 800, 0, 0, 100);
    assert.equal(close.distance, 18);
    assert.deepEqual(decodeVisit(encodeVisit(close)), close);
    assert.equal(decodeVisit(encodeVisit(close).replace(",18,", ",17,")), null);
    for (const aspect of [1.85, 0.45]) {
        applyView(camera, p, aspect, map);
        const eye = camera.position.clone();
        const field = Math.tan((camera.fov * Math.PI) / 360);
        applyView(camera, close, aspect, map);
        assert.ok(camera.position.distanceTo(eye) < 1e-6);
        assert.ok(
            Math.abs(Math.tan((camera.fov * Math.PI) / 360) / field - 18 / 65) <
                1e-6
        );
    }
});
test("Flight keys move in ground metres in any bearing without tilting the camera", () => {
    for (const yaw of [0, Math.PI / 2, -2.91, 0.12]) {
        const p = { ...views.skyline, yaw };
        const ahead = travel(p, 0, 1, 0);
        const right = travel(p, 1, 0, 0);
        const fast = travel(p, 0, 1, 0, true);
        const lift = travel(p, 0, 0, 1);
        assert.ok(Math.abs(ahead.x * right.x + ahead.z * right.z) < 1e-5);
        assert.ok(Math.abs(Math.hypot(fast.x, fast.z) - 65) < 1e-5);
        assert.equal(lift.y - p.y, 16);
        assert.equal(lift.pitch, p.pitch);
        assert.deepEqual(travel(ahead, 0, -1, 0), p);
    }
    const forward = travel(views.court, 0, 0, 1);
    assert.ok(Math.abs(forward.y - views.court.y - 0.32) < 1e-5);
});
test("Panning across the gates and tilting over the crown have no cuts", () => {
    const camera = new PerspectiveCamera();
    const heights = buildCity(true).heights;
    function sweep(steps, shot, limit) {
        const previous = new Vector3();
        for (let i = 0; i <= steps; i++) {
            applyView(camera, shot(i), 1.77, heights);
            if (i)
                assert.ok(
                    camera.position.distanceTo(previous) < limit,
                    "move at step " + i
                );
            previous.copy(camera.position);
        }
    }
    const eye = { ...views.gate, distance: 65, y: 17 };
    sweep(201, (i) => ({ ...eye, z: 712 + i }), 2);
    sweep(320, (i) => ({ ...eye, x: 0.1, z: i - 224 }), 15);
    sweep(
        1450,
        (i) => ({ ...views.crown, distance: 55, pitch: i / 1000, z: 0 }),
        1.8
    );
    sweep(
        1480,
        (i) => ({ ...views.market, distance: 55, x: i - 740, y: 9 }),
        2
    );
});
