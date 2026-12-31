import * as T from "three";
import { cell, size, span } from "./light.js";
import { envelope, HEIGHT, ARENA, MARKET, RADIUS } from "./dimensions.js";
import { elevation } from "./valley.js";

const { sin, cos, hypot, abs, max, min, PI } = Math;
const { clamp, lerp } = T.MathUtils;
const wrap = (a) => (abs(a) <= PI ? a : Math.atan2(sin(a), cos(a)));
// Use Tulsa's 18 m close framing, with an optical push past the point
// where moving a physical camera would bury it in a neighboring facade.
const CLOSE = 18,
    SAFE_DISTANCE = 65;
const axes = ["yaw", "pitch", "distance", "x", "y", "z", "fov"];
const pose = (values) => Object.fromEntries(axes.map((k, i) => [k, values[i]]));
// Angles in radians, focal distance and target in city metres. FOV is vertical.
export const views = {
    skyline: pose([-0.738, 0.065, 2296, 0, 119, 0, 24.78]),
    // Start with the sun at the tower edge, then pass the rose at an
    // oblique angle with the rooftops visible down the side of the slab.
    tower: pose([-0.757, 0.084, 1370, 0, 169, 0, 25.2]),
    jewel: pose([-0.929, 0.395, 222, 0, 325, 48, 41]),
    gate: pose([0, 0.052, 791, 0, 186, 0, 46.4]),
    crown: pose([-0.229, 0.086, 352, 0, 340, 37, 32.1]),
    garden: pose([-2.637, 0.313, 328, 0, 26, -212, 43]),
    market: pose([-0.69, 0.46, 82, MARKET.x - 4, 17, MARKET.z - 16, 47]),
    arena: pose([-0.63, 0.53, 297, ARENA.x, 18, ARENA.z, 40.8]),
    map: pose([-0.127, 1.43, 3630, -6, 19, 57, 39.6]),
    court: { ...pose([0, -0.067, 17.48, 0, 3.45, 0, 45.2]), inside: true },
};

export function constrain(p) {
    if (p.inside)
        return {
            inside: true,
            yaw: clamp(p.yaw, -1.32, 1.32),
            pitch: clamp(p.pitch, -0.58, 0.86),
            distance: clamp(p.distance, 2.64, 22),
            x: clamp(p.x, -5.91, 5.91),
            y: clamp(p.y, 1.23, 8.35),
            z: clamp(p.z, 0, 6),
            fov: clamp(p.fov, 32, 61),
        };
    const fit = min(1, (RADIUS - 7) / max(1, hypot(p.x, p.z)));
    return {
        yaw: wrap(p.yaw),
        pitch: clamp(p.pitch, -0.22, 1.557),
        distance: clamp(p.distance, CLOSE, 4800),
        x: p.x * fit,
        y: clamp(p.y, 4, HEIGHT),
        z: p.z * fit,
        fov: clamp(p.fov, 22, 51),
    };
}
export function encodeVisit(p) {
    const v = constrain(p);
    return (
        (v.inside ? "court," : "") +
        axes.map((k) => Number(v[k].toFixed(5))).join(",")
    );
}
export function decodeVisit(value) {
    if (typeof value !== "string") return null;
    if (Object.hasOwn(views, value)) return { ...views[value] };
    const inside = value.startsWith("court,");
    if (inside) value = value.slice(6);
    if (
        value.length > 84 ||
        !/^-?\d{1,4}(?:\.\d{1,5})?(?:,-?\d{1,4}(?:\.\d{1,5})?){6}$/.test(value)
    )
        return null;
    const v = pose(value.split(",").map(Number));
    if (inside) v.inside = true;
    const safe = constrain(v);
    return axes.some((k) => abs(safe[k] - v[k]) > 0.00002) ? null : safe;
}
export function between(a, b, fraction) {
    const t = fraction * fraction * (3 - 2 * fraction);
    const p = pose(axes.map((k) => lerp(a[k], b[k], t)));
    p.yaw = wrap(a.yaw + wrap(b.yaw - a.yaw) * t);
    if (b.inside) p.inside = true;
    return p;
}
function lensAngle(p, aspect) {
    if (aspect >= 1) return p.fov;
    const fromAbove = p.inside
        ? 0
        : T.MathUtils.smoothstep(p.pitch, 0.33, 1.34);
    const adjust = lerp(1 + 0.14 * (1 - aspect), 1 / aspect, fromAbove);
    return min(
        112,
        (2 * Math.atan(Math.tan((p.fov * PI) / 360) * adjust) * 180) / PI
    );
}
// Move relative to the bearing, keeping the ground ahead level as on
// the Tulsa flight camera. Use human-sized steps inside the court.
export function travel(p, side, forward, up, fast = false) {
    const step = p.inside
        ? fast
            ? 1.1
            : 0.32
        : fast
          ? 65
          : min(16, 0.17 * p.distance);
    const c = cos(p.yaw),
        s = sin(p.yaw);
    return constrain({
        ...p,
        x: p.x + step * (side * c - forward * s),
        z: p.z - step * (side * s + forward * c),
        y: p.y + step * up,
    });
}
// Project a pointer translation and a pinch onto the camera's focal plane.
// The same image point stays under the fingers even during a moving pinch.
export function translate(
    p,
    width,
    height,
    dx,
    dy,
    zoom = 1,
    atX = width / 2,
    atY = height / 2
) {
    const distance = p.inside
        ? clamp(p.distance / zoom, 2.64, 22)
        : clamp(p.distance / zoom, CLOSE, 4800);
    const unit =
        (2 * Math.tan((lensAngle(p, width / height) * PI) / 360)) / height;
    const du =
        unit * ((p.distance - distance) * (atX - width / 2) - dx * distance);
    const dv =
        unit * ((p.distance - distance) * (height / 2 - atY) + dy * distance);
    return constrain({
        ...p,
        distance,
        x: p.x + du * cos(p.yaw) - dv * sin(p.yaw) * sin(p.pitch),
        y: p.y + dv * cos(p.pitch),
        z: p.z - du * sin(p.yaw) - dv * cos(p.yaw) * sin(p.pitch),
    });
}
function top(heights, x, z) {
    const i = Math.floor((x + span * 0.5) / cell),
        j = Math.floor((z + span * 0.5) / cell);
    if (i < 0 || i >= size || j < 0 || j >= size) return 0;
    return heights[i + j * size];
}
// A tap can select a roof, the crown or the ground behind a gate. Use
// the worker's height field, avoiding readback or thousands of mesh ray tests.
export function focusAt(camera, heights, u, v) {
    const ray = new T.Raycaster();
    ray.setFromCamera({ x: u * 2 - 1, y: 1 - v * 2 }, camera);
    const p = new T.Vector3();
    for (let d = camera.near; d < 6200; d += 3) {
        ray.ray.at(d, p);
        if (p.y < 0) break;
        if (p.x * p.x + p.z * p.z > (RADIUS - 7) ** 2) continue;

        const h = top(heights, p.x, p.z);
        if (
            p.y < 3 ||
            (h < HEIGHT && p.y <= h) ||
            (abs(p.x) < 130 && abs(p.z) < 130 && envelope(p.x, p.y, p.z))
        ) {
            return { x: p.x, y: clamp(p.y, 9, HEIGHT), z: p.z };
        }
    }
    return null;
}

// Round the collision envelope. The centerline of a camera swept straight
// through the palace has no preferred side. Rise over the roof there before
// releasing the horizontal margin. All three transitions are continuous.
function clearPalace(eye, pitch) {
    const r = hypot(eye.x, eye.z);
    if (r >= 239 || eye.y >= HEIGHT + 88) return;
    const weight = T.MathUtils.smoothstep;
    const through = 1 - weight(r, 5, 63);
    const down = weight(pitch, 0.66, 1.43) * (1 - weight(r, 36, 205));
    const lift = max(through, down);
    const base = max(38, eye.y);
    eye.y = lerp(base, HEIGHT + 88, lift);
    const foot = 1 - weight(eye.y, 39, 151);
    const over = clamp((eye.y - HEIGHT - 8) / 80, 0, 1);
    const margin = (98 + 72 * foot) * (1 - over);
    if (r > 0 && r < margin) {
        eye.x *= margin / r;
        eye.z *= margin / r;
    }
}

// Look ahead to the roofs around each position. A tall cell raises the
// eye before it reaches the parapet, regardless of the direction of pan.
function clearRoofs(heights, x, z) {
    const r = hypot(x, z);
    if (r > 1100) return 0;
    const weight = T.MathUtils.smoothstep;
    const ground = 38;
    const bank = abs(r - RADIUS);
    const wall = 77 - 39 * weight(bank, 31, 87);
    const pier =
        102 - 64 * weight(max(bank - 39, min(abs(x), abs(z)) - 64), 0, 77);
    const garden = 82 - 44 * weight(hypot(x, z + 238), 52, 104);
    let high = max(ground, wall, pier, garden);
    const col = (x + span * 0.5) / cell - 0.5,
        row = (z + span * 0.5) / cell - 0.5;
    const n = 16,
        right = min(size, Math.ceil(col + n)),
        bottom = min(size, Math.ceil(row + n));
    const left = max(0, Math.floor(col - n)),
        upper = max(0, Math.floor(row - n));
    for (let j = upper; j < bottom; j++) {
        const dz = j - row;
        for (let i = left; i < right; i++) {
            const h = heights[j * size + i];
            if (h === HEIGHT || h + 12 <= high) continue;
            const dx = i - col;
            const t = weight(Math.sqrt(dx * dx + dz * dz), 3, n);
            high = max(high, lerp(h + 12, ground, t));
        }
    }
    return high;
}

export function applyView(camera, p, aspect, heights) {
    const eye = camera.position;
    const orbitRadius = p.inside ? p.distance : max(SAFE_DISTANCE, p.distance);
    eye.setFromSphericalCoords(orbitRadius, PI / 2 - p.pitch, p.yaw);
    eye.x += p.x;
    eye.y += p.y;
    eye.z += p.z;
    camera.aspect = aspect;
    camera.fov = lensAngle(p, aspect);
    if (p.inside) {
        // The visitor stays on the audience side of the dais. These are
        // physical eye limits, independent of the point being inspected.
        eye.x = clamp(eye.x, -8.36, 8.36);
        eye.z = clamp(eye.z, 1.69, 23.2);
        const steps = clamp((4.83 - eye.z) / 0.41, 0, 7);
        eye.y = clamp(eye.y, 0.84 + steps * 0.173, 10.61);
        camera.near = 0.045;
        camera.far = 85;
        camera.lookAt(p.x, p.y, p.z);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        return;
    }
    if (p.distance < orbitRadius) {
        const half = (camera.fov * PI) / 360;
        camera.fov =
            (Math.atan((Math.tan(half) * p.distance) / orbitRadius) * 360) / PI;
    }
    clearPalace(eye, p.pitch);
    const r = hypot(eye.x, eye.z);
    const ground = r > RADIUS + 14 ? elevation(eye.x, eye.z, r) : 0;
    const trees =
        27 *
        T.MathUtils.smoothstep(r, RADIUS + 14, 1190) *
        (1 - T.MathUtils.smoothstep(r, 2620, 3300));
    eye.y = max(eye.y, ground + 38 + trees);
    if (eye.y < 145) eye.y = max(eye.y, clearRoofs(heights, eye.x, eye.z));
    camera.far = 18000;
    camera.near = max(0.7, p.distance * 0.008);
    camera.lookAt(p.x, p.y, p.z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
}
