import * as T from "three";
import { cell, size, span } from "./light.js";
import { envelope, HEIGHT, flare, ARENA, MARKET } from "./dimensions.js";
import { elevation } from "./valley.js";

const { sin, cos, hypot, abs, max, min, PI } = Math;
const { clamp, lerp } = T.MathUtils;
const wrap = (a) => (abs(a) <= PI ? a : Math.atan2(sin(a), cos(a)));
const axes = ["yaw", "pitch", "distance", "x", "y", "z", "fov"];
const pose = (values) => Object.fromEntries(axes.map((k, i) => [k, values[i]]));
// Angles in radians, focal distance and target in city metres. FOV is vertical.
export const views = {
    skyline: pose([-0.738, 0.065, 2296, 0, 119, 0, 24.78]),
    gate: pose([-0.012, 0.013, 981, 0, 184, 0, 36.4]),
    crown: pose([-0.229, 0.086, 352, 0, 336, 37, 32.1]),
    court: { ...pose([0, -0.067, 17.48, 0, 3.45, 0, 45.2]), inside: true },
    garden: pose([-2.637, 0.313, 328, 0, 26, -212, 43]),
    market: pose([-0.69, 0.46, 82, MARKET.x - 4, 17, MARKET.z - 16, 47]),
    arena: pose([-0.63, 0.53, 297, ARENA.x, 18, ARENA.z, 40.8]),
    map: pose([-0.127, 1.38, 3140, 0, 13, 0, 39.6]),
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
    const fit = min(1, 913 / max(1, hypot(p.x, p.z)));
    return {
        yaw: wrap(p.yaw),
        pitch: clamp(p.pitch, -0.22, 1.557),
        distance: clamp(p.distance, 65, 4800),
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
        : clamp(p.distance / zoom, 65, 4800);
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
        if (p.x * p.x + p.z * p.z > 913 * 913) continue;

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

export function applyView(camera, p, aspect, heights) {
    const eye = camera.position;
    eye.setFromSphericalCoords(p.distance, PI / 2 - p.pitch, p.yaw);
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
    const r = hypot(eye.x, eye.z);
    // Allow a plan view over the roof and a grazing view along its face.
    // Blend toward the nearest safe surface as the camera approaches it.
    const flat = T.MathUtils.smoothstep(abs(p.pitch), 0.99, 1.34);
    const limit = 93 + 64 * flare(eye.y - 6);
    if (r < limit && eye.y < HEIGHT + 14) {
        const over =
            flat * (1 - T.MathUtils.smoothstep(r, limit * 0.78, limit));
        const angle = r < 0.01 ? p.yaw : Math.atan2(eye.x, eye.z);
        const offset = lerp(limit, r, over);
        eye.x = sin(angle) * offset;
        eye.z = cos(angle) * offset;
        if (over > 0) eye.y = max(eye.y, HEIGHT + 14);
    }
    const ground = r > 934 ? elevation(eye.x, eye.z, r) : 0;
    let roof = 0;
    for (let j = -8; j <= 8; j += 4)
        for (let i = -8; i <= 8; i += 4) {
            const h = top(heights, eye.x + i, eye.z + j);
            if (h < HEIGHT) roof = max(roof, h);
        }
    // Include the thinner structures missing from the grid, such as gate
    // piers, the high tree canopy behind the podium and the outer rampart.
    const gate = min(abs(eye.x), abs(eye.z)) < 64 && abs(r - 920) < 39;
    const garden = hypot(eye.x, eye.z + 238) < 52;
    const edge = abs(r - 920) < 31;
    eye.y = max(
        eye.y,
        ground +
            38 +
            27 *
                T.MathUtils.smoothstep(r, 934, 1190) *
                (1 - T.MathUtils.smoothstep(r, 2620, 3300)),
        roof + 12,
        gate ? 102 : edge ? 77 : garden ? 82 : 0
    );
    camera.far = 18000;
    camera.near = max(0.7, p.distance * 0.008);
    camera.lookAt(p.x, p.y, p.z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
}
