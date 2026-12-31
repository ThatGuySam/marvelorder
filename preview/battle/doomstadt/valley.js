import { RADIUS, SUN_BEARING, SUN_SLOPE } from "./dimensions.js";
import { highGround } from "./relief.js";
import { randomStream } from "./random.js";
import { clearOfOutpost } from "./outposts.js";

const { sin, cos, abs, floor, max, min, PI } = Math;
const smooth = (t) => t * t * (3 - 2 * t);
const step = (a, b, x) => smooth(min(1, max(0, (x - a) / (b - a))));
const mix = (a, b, t) => a + (b - a) * t;
let noiseField;
function noise(x, z) {
    noiseField ??= makeNoise();
    return noiseField(x, z);
}
function makeNoise() {
    const random = randomStream(806);
    const cells = Float32Array.from(
        { length: 256 * 256 },
        () => random() * 2 - 1
    );
    const sample = (i, j) => cells[(i & 255) + (j & 255) * 256];
    return (x, z) => {
        const a = floor(x),
            b = floor(z),
            u = smooth(x - a),
            v = smooth(z - b);
        return mix(
            mix(sample(a, b), sample(a + 1, b), u),
            mix(sample(a, b + 1), sample(a + 1, b + 1), u),
            v
        );
    };
}

// Keep the four passes clear where they leave the wall. The same bends
// are sampled by the terrain material and the forest scatter below.
export function roadDistance(x, z, r = Math.hypot(x, z)) {
    const horizontal = abs(x) > abs(z);
    const side = horizontal ? z : x;
    const phase = horizontal ? Math.sign(x) * 2.1 : Math.sign(z) * 0.87;
    const t = max(0, r - 1050);
    const bend =
        step(0, 370, t) *
        (73 * sin(t * 0.007 + phase) + 126 * sin(t * 0.0027 + phase));
    return abs(side - bend);
}
// A flat floor for the walls, rolling foothills then successive alpine ridges.
// Vary the bearing and height of each ridge to avoid a circular crater profile.
export function elevation(x, z, r = Math.hypot(x, z)) {
    if (r <= RADIUS + 14) return -0.4;
    let u = x / 1350 + 3.8,
        v = z / 1350 + 17.1,
        value = 0,
        a = 1;
    for (let k = 0; k < 7; k++) {
        value += (1 - abs(noise(u, v))) * a;
        const old = u;
        u = u * 1.65 + v * 1.29 + 9.4;
        v = v * 1.65 - old * 1.29 - 7.2;
        a *= 0.487;
    }
    const waves = noise(x / 1400 + 35, z / 1400);
    const shelf = step(1730, 4340, r + 540 * waves);
    const mountain =
        74 + max(0.05, value - 0.68) * (172 + 0.012 * r) + 118 * waves;
    const foothill =
        16 * noise(x / 212, z / 212) +
        24 * noise(x / 344, z / 312) +
        value * 16;
    const road = mix(
        step(14, 68, roadDistance(x, z, r)),
        1,
        step(1060, 1550, r)
    );
    return (
        -0.4 +
        step(RADIUS + 14, 1310, r) * mix(foothill, mountain, shelf) * road
    );
}

// The distant forest is outside the city shadow map. Estimate the sun
// reaching each crown from a height grid, packed beside its mirror sign.
function canopyLight(trees) {
    const dim = 896,
        cell = 6;
    const field = new Int16Array(dim * dim);
    const grid = (x) => floor(x / cell + dim / 2);
    for (let i = 0; i < trees.length; i += 8) {
        const u = grid(trees[i]),
            v = grid(trees[i + 2]);
        const radius = (trees[i + 4] * 0.44) / cell;
        const h = trees[i + 1] + trees[i + 3];
        for (let x = -floor(radius); x <= radius; x++)
            for (let z = -floor(radius); z <= radius; z++) {
                if (x * x + z * z > radius * radius) continue;
                const at = u + x + (v + z) * dim;
                field[at] = max(field[at], h - (x * x + z * z) * 1.84);
            }
    }
    const dx = sin(SUN_BEARING),
        dz = -cos(SUN_BEARING);
    for (let i = 0; i < trees.length; i += 8) {
        const x = trees[i],
            z = trees[i + 2],
            h = trees[i + 1] + trees[i + 3];
        let rise = -32;
        for (let d = 9; d < 63; d += cell) {
            const at = grid(x + d * dx) + dim * grid(z + d * dz);
            rise = max(rise, field[at] - h - d * SUN_SLOPE);
        }
        // Values below 0.5 and above 0.5 still flip the texture.
        const sun = 1 - step(-5, 4, rise);
        trees[i + 7] =
            0.5 + (trees[i + 7] > 0.5 ? 1 : -1) * (0.06 + sun * 0.44);
    }
}
export function valley(small, relief) {
    const sides = small ? 432 : 768,
        rows = small ? 131 : 182;
    const positions = new Float32Array((rows + 1) * sides * 3);
    const indices = new (
        positions.length / 3 > 65535 ? Uint32Array : Uint16Array
    )(rows * sides * 6);
    const full = Math.PI * 2;
    const random = randomStream(420);
    for (let j = 0; j <= rows; j++) {
        const p = j / rows;
        const r = 898 + p * 1600 + p * p * 7500 + p ** 5 * 2650;
        for (let i = 0; i < sides; i++) {
            const n = j * sides + i;
            const a = ((i + (random() - 0.5) * 0.46) * full) / sides;
            const d = r + (random() - 0.5) * (0.3 + 15 * p);
            const x = sin(a) * d,
                z = cos(a) * d;
            const height = highGround(relief, x, z, d, elevation(x, z, d));
            positions.set([x, height, z], n * 3);
            if (!j) continue;
            const k = j * sides + ((i + 1) % sides);
            indices.set(
                [n - sides, n, k, n - sides, k, k - sides],
                (n - sides) * 6
            );
        }
    }
    const trees = [];
    const count = small ? 17800 : 33300;
    for (let i = 0; i < count; i++) {
        const a = random() * 2 * PI;
        const r = RADIUS + 17 + random() ** 1.59 * (810 + random() * 805);
        const x = r * sin(a),
            z = r * cos(a);
        if (roadDistance(x, z, r) < 19 - 7 * step(1030, 1840, r)) continue;
        // Keep branches off the long piers of the major watchtowers.
        if (r < RADIUS + 30 && abs(sin(a * 8)) < 0.418) continue;
        if (!clearOfOutpost(x, z)) continue;
        const y = elevation(x, z, r);
        const stand = noise(x / 159, z / 184);
        const canopy = 1.02 + 0.16 * stand + 0.3 * noise(x / 48, z / 43);
        const h =
            (7.6 + random() ** 1.32 * 19.7) *
            (1 + max(0, r - 1120) / 2820) *
            canopy;
        const cultivar = random() + stand * 0.304;
        const kind =
            cultivar > 0.82 ? 1 : cultivar < 0.14 ? 4 : cultivar > 0.5 ? 0 : 3;
        trees.push(
            x,
            y - 4,
            z,
            h,
            h *
                (kind === 1 ? 0.61 : kind === 4 ? 1.11 : 0.85) *
                (0.84 + random() * 0.52),
            kind,
            random(),
            random()
        );
    }
    canopyLight(trees);
    return { positions, indices, trees: new Float32Array(trees) };
}
