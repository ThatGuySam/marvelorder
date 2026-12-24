// Bake in object space so both poles and the wrap share the same geology.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const { sin, cos, PI, sqrt, min, max, abs, floor } = Math;
let seed = 12875;
const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const table = Float32Array.from({ length: 65536 }, rand);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (t) => min(1, max(0, t));
function noise(x, y, z, f) {
    x *= f;
    y *= f;
    z *= f;
    const i = floor(x),
        j = floor(y),
        k = floor(z),
        h = i + j * 379 + k * 13007;
    const u = smooth(x - i),
        v = smooth(y - j),
        w = smooth(z - k);
    function row(a) {
        return mix(table[a & 65535], table[(a + 1) & 65535], u);
    }
    return mix(
        mix(row(h), row(h + 379), v),
        mix(row(h + 13007), row(h + 13386), v),
        w
    );
}
const sites = Array.from({ length: 175 }, (_, i) => {
    let y = 1 - (2 * (i + 0.5)) / 175,
        r = sqrt(1 - y * y),
        a = i * 2.39996 + rand() * 0.14;
    return [r * cos(a), y, r * sin(a)];
});
function cracks(x, y, z, count) {
    let a = -9,
        b = -9;
    for (let i = 0; i < count; i++) {
        const p = sites[i],
            d = x * p[0] + y * p[1] + z * p[2];
        if (d > a) {
            b = a;
            a = d;
        } else if (d > b) b = d;
    }
    return a - b;
}
// Major open faults traced in orthographic radii, with varying half widths.
const arcs = [
    [
        [-0.22, -0.54, 0.018],
        [-0.24, -0.38, 0.105],
        [-0.16, -0.19, 0.077],
        [-0.08, 0.06, 0.075],
        [0.12, 0.35, 0.045],
        [0.44, 0.66, 0.055],
        [0.62, 0.75, 0.01],
    ],
    [
        [-0.25, -0.96, 0.01],
        [0.11, -0.78, 0.089],
        [0.44, -0.62, 0.104],
        [0.76, -0.43, 0.066],
        [0.96, -0.22, 0.02],
    ],
    [
        [-0.23, -0.42, 0.018],
        [-0.55, -0.31, 0.035],
        [-0.77, -0.02, 0.02],
        [-0.6, 0.22, 0.003],
    ],
    [
        [-0.34, 0.61, 0.006],
        [-0.4, 0.34, 0.024],
        [-0.64, 0.19, 0.022],
        [-0.76, 0.04, 0.009],
    ],
];
function fault(x, y, lines) {
    let best = 2;
    for (const line of lines)
        for (let i = 1; i < line.length; i++) {
            const a = line[i - 1],
                b = line[i],
                dx = b[0] - a[0],
                dy = b[1] - a[1],
                u = x - a[0],
                v = y - a[1],
                t = clamp((dx * u + dy * v) / (dx * dx + dy * dy));
            best = min(
                best,
                sqrt((u - dx * t) ** 2 + (v - dy * t) ** 2) - mix(a[2], b[2], t)
            );
        }
    return best;
}
const colorArcs = [
    [
        [0.02, 0.94, 0.01],
        [-0.01, 0.79, 0.07],
        [-0.12, 0.62, 0.035],
        [-0.37, 0.51, 0.064],
        [-0.29, 0.32, 0.159],
        [-0.24, 0.09, 0.196],
        [-0.09, -0.07, 0.149],
        [0.018, -0.21, 0.112],
        [-0.016, -0.46, 0.016],
    ],
    [
        [-0.42, 0.56, 0.016],
        [-0.69, 0.37, 0.044],
        [-0.64, 0.048, 0.031],
        [-0.47, -0.14, 0.036],
        [-0.55, -0.38, 0.008],
    ],
    [
        [0.19, 0.8, 0.01],
        [0.4, 0.47, 0.02],
        [0.24, 0.29, 0.068],
        [0.05, 0.18, 0.012],
    ],
    [
        [-0.84, -0.42, 0.01],
        [-0.62, -0.48, 0.051],
        [-0.32, -0.63, 0.018],
    ],
];
const W = 4096,
    H = W / 2,
    buf = Buffer.alloc((W * 4 + 1) * H);
for (let j = 0; j < H; j++) {
    const lat = PI * (0.5 - (j + 0.5) / H),
        y = sin(lat),
        r = cos(lat);
    for (let i = 0; i < W; i++) {
        const l = 2 * PI * ((i + 0.5) / W - 0.5),
            x = r * sin(l),
            z = r * cos(l);
        const n = (f) => noise(x, y, z, f) - 0.5;
        const grain =
            n(517) * 0.1 + n(246) * 0.16 + n(114) * 0.23 + n(62) * 0.32;
        const rock = grain + n(32) * 0.42 + n(15) * 0.45;
        const mass = n(3) * 0.72 + n(6) * 0.52 + rock * 0.34;
        const u = x + 0.066 * rock + 0.11 * n(5),
            v = y + 0.055 * (grain + n(17)) + 0.08 * n(7),
            w = z + 0.06 * rock;
        const cell = cracks(u, v, w, 175);
        const back = cracks(-u, -v, -w, 44) - 0.012;
        const side = clamp((0.34 - z) * 3);
        const base = cell * 0.73 + 0.015 + 0.022 * mass;
        const gold = min(base, mix(z > 0 ? fault(u, v, arcs) : 0, back, side));
        const color = min(
            base,
            mix(z > 0 ? fault(u, v, colorArcs) : 0, back, side)
        );
        const k = j * (W * 4 + 1) + 1 + i * 4;
        buf[k] = 255 * clamp(0.5 + gold * 3.6);
        buf[k + 1] = 255 * clamp(0.5 + color * 2.45);
        buf[k + 2] = 255 * clamp(0.52 + mass * 0.84 + rock * 0.26);
        buf[k + 3] =
            255 *
            clamp(
                0.52 +
                    grain * 0.66 +
                    rock * 0.29 +
                    min(cell * 7, 0.19) -
                    0.12 -
                    0.33 * clamp(1 - cell * 650)
            );
    }
}
const int = (v) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(v);
    return b;
};
function chunk(name, data) {
    const raw = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([int(data.length), raw, int(crc32(raw))]);
}
writeFileSync(
    "dist/v2/plates.png",
    Buffer.concat([
        Buffer.from("89504e470d0a1a0a", "hex"),
        chunk(
            "IHDR",
            Buffer.concat([int(W), int(H), Buffer.from([8, 6, 0, 0, 0])])
        ),
        chunk("IDAT", deflateSync(buf)),
        chunk("IEND", Buffer.alloc(0)),
    ])
);
