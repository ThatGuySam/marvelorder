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
        [-0.18, -0.53, 0.012],
        [-0.218, -0.39, 0.112],
        [-0.152, -0.194, 0.097],
        [-0.061, 0.072, 0.069],
        [0.083, 0.291, 0.065],
        [0.279, 0.481, 0.049],
        [0.448, 0.655, 0.066],
        [0.62, 0.659, 0.017],
    ],
    [
        [-0.21, -0.99, 0.012],
        [0.064, -0.843, 0.115],
        [0.35, -0.691, 0.122],
        [0.68, -0.505, 0.089],
        [0.937, -0.273, 0.056],
        [0.99, -0.21, 0.013],
    ],
    [
        [-0.24, -0.415, 0.004],
        [-0.51, -0.29, 0.011],
        [-0.773, -0.036, 0.019],
        [-0.616, 0.19, 0.011],
        [-0.45, 0.183, 0.008],
        [-0.313, 0.09, 0.005],
    ],
    [
        [-0.363, 0.68, 0.002],
        [-0.384, 0.406, 0.006],
        [-0.435, 0.165, 0.01],
    ],
    [
        [-0.35, 0.437, 0.004],
        [-0.043, 0.369, 0.009],
        [0.048, 0.246, 0.006],
    ],
    [
        [0.017, -0.34, 0.004],
        [0.164, -0.195, 0.009],
        [0.42, -0.205, 0.004],
        [0.58, -0.336, 0.004],
    ],
    [
        [-0.796, -0.54, 0.005],
        [-0.53, -0.819, 0.011],
        [-0.2, -0.948, 0.003],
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
        [-0.086, 0.907, 0.008],
        [0.012, 0.866, 0.034],
        [0.037, 0.808, 0.04],
        [-0.059, 0.757, 0.059],
        [-0.096, 0.674, 0.032],
        [-0.248, 0.604, 0.016],
        [-0.318, 0.522, 0.084],
        [-0.306, 0.419, 0.132],
        [-0.287, 0.244, 0.146],
        [-0.243, 0.131, 0.177],
        [-0.17, 0.025, 0.156],
        [-0.082, -0.057, 0.154],
        [0.012, -0.139, 0.099],
        [-0.014, -0.282, 0.027],
        [-0.044, -0.395, 0.012],
    ],
    [
        [-0.371, 0.641, 0.022],
        [-0.46, 0.555, 0.018],
        [-0.518, 0.422, 0.044],
        [-0.564, 0.255, 0.052],
        [-0.526, 0.125, 0.035],
        [-0.457, -0.003, 0.045],
        [-0.352, -0.15, 0.025],
        [-0.51, -0.445, 0.028],
    ],
    [
        [-0.699, 0.38, 0.026],
        [-0.768, 0.1, 0.018],
        [-0.665, -0.106, 0.027],
        [-0.52, -0.358, 0.017],
        [-0.54, -0.475, 0.062],
        [-0.687, -0.463, 0.032],
    ],
    [
        [0.11, 0.797, 0.012],
        [0.229, 0.616, 0.019],
        [0.344, 0.509, 0.011],
        [0.206, 0.439, 0.036],
        [0.304, 0.322, 0.038],
        [0.191, 0.29, 0.02],
        [0.087, 0.326, 0.015],
    ],
    [
        [-0.111, 0.356, 0.018],
        [-0.045, 0.319, 0.024],
        [-0.087, 0.227, 0.021],
        [-0.14, 0.19, 0.011],
    ],
    [
        [-0.764, -0.39, 0.015],
        [-0.581, -0.444, 0.059],
        [-0.327, -0.588, 0.032],
    ],
];
// The tabletop object gives us a second assembly pattern. Assign it to the
// unknown far hemisphere as an interpretation, with independent stepped panels.
const armor = [
    [
        [-0.54, 0.833, 0.031],
        [-0.655, 0.564, 0.113],
        [-0.648, 0.258, 0.128],
        [-0.542, 0.021, 0.081],
        [-0.394, -0.055, 0.108],
        [-0.204, -0.088, 0.076],
        [-0.007, -0.13, 0.052],
    ],
    [
        [-0.679, 0.582, 0.031],
        [-0.452, 0.517, 0.022],
        [-0.06, 0.535, 0.034],
        [0.135, 0.429, 0.082],
        [0.229, 0.28, 0.045],
        [0.548, 0.137, 0.049],
        [0.843, 0.051, 0.025],
    ],
    [
        [-0.524, 0.32, 0.009],
        [-0.258, 0.309, 0.008],
        [0.141, 0.358, 0.018],
    ],
    [
        [-0.008, -0.148, 0.023],
        [0.564, -0.195, 0.036],
        [0.782, -0.08, 0.023],
    ],
    [
        [0.157, 0.404, 0.018],
        [0.436, 0.505, 0.01],
        [0.767, 0.56, 0.028],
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
        // Front distances stop at z = 0. Reach 100% of the far-side
        // field there, including at the poles, so the hard cutoff is invisible.
        const side = smooth(clamp(1 - z / 0.26));
        const base = cell * 0.66 + 0.017 + 0.032 * mass;
        const gold = min(
            base,
            mix(
                z > 0 ? fault(mix(x, u, 0.51), mix(y, v, 0.5), arcs) : 0,
                back,
                side
            )
        );
        const color = min(
            base,
            mix(
                z > 0 ? fault(mix(x, u, 0.6), mix(y, v, 0.6), colorArcs) : 0,
                z < -0.08
                    ? mix(
                          back,
                          fault(-x - 0.013 * rock, y + 0.012 * rock, armor),
                          smooth(clamp((-z - 0.08) * 4))
                      )
                    : back,
                side
            )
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
// The four channels are independent fields, including alpha. Average them
// directly so that transparent pixels cannot alter the shape of the cuts.
const low = Buffer.alloc(((W + 1) * H) / 4);
for (let y = 0; y < H; y += 4) {
    for (let x = 0; x < W; x += 4) {
        for (let c = 0; c < 4; c++) {
            let sum = 0;
            for (let j = 0; j < 4; j++) {
                const k = (y + j) * (4 * W + 1) + 4 * x + c + 1;
                sum += buf[k] + buf[k + 4] + buf[k + 8] + buf[k + 12];
            }
            low[(y / 4) * (W + 1) + x + c + 1] = Math.round(sum / 16);
        }
    }
}

function png(name, width, height, rows) {
    // Lossless PNG Sub prediction compresses the smooth distance channels.
    for (let j = 0; j < height; j++) {
        const start = j * (4 * width + 1);
        rows[start] = 1;
        for (let k = start + 4 * width; k > start + 4; k--)
            rows[k] -= rows[k - 4];
    }
    writeFileSync(
        "dist/v2/" + name + ".png",
        Buffer.concat([
            Buffer.from("89504e470d0a1a0a", "hex"),
            chunk(
                "IHDR",
                Buffer.concat([
                    int(width),
                    int(height),
                    Buffer.from([8, 6, 0, 0, 0]),
                ])
            ),
            chunk("IDAT", deflateSync(rows)),
            chunk("IEND", Buffer.alloc(0)),
        ])
    );
}
png("base", W / 4, H / 4, low);
png("plates", W, H, buf);
