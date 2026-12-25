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
// Follow the branches across the limb and the wrap in longitude.
// Beyond the photos these are inferred. Angles and widths are in degrees
// east of the camera-facing meridian, with the back at 180 degrees.
const reverse = [
    [
        [72, 11, 0.8],
        [79, 12, 1.6],
        [88, 16, 1.1],
        [99, 17, 1.9],
        [108, 26, 3.3],
        [107, 35, 2.4],
        [119, 49, 0.38],
    ],
    [
        [102, 20, 0.49],
        [116, 15, 1.16],
        [124, 6, 0.63],
        [133, -1, 2.25],
        [148, -4, 1.94],
        [160, -14, 3.26],
        [173, -13, 4.54],
        [189, -19, 3.44],
        [198, -17, 2.37],
        [214, -12, 0.61],
        [232, -14, 0.18],
    ],
    [
        [139, 56, 0.04],
        [147, 47, 1.72],
        [146, 32, 1.03],
        [154, 24, 1.49],
        [167, 21, 1.13],
        [182, 30, 2.6],
        [195, 27, 1.17],
        [201, 23, 0.17],
    ],
    [
        [167, 21, 0.41],
        [164, 11, 1.84],
        [170, 5, 0.88],
        [174, -11, 1.56],
    ],
    [
        [230, 63, 0.29],
        [219, 57, 2.34],
        [212, 42, 3.57],
        [219, 35, 0.83],
        [222, 21, 1.49],
        [237, 12, 3.64],
        [241, 1, 1.94],
        [254, -6, 1.04],
        [269, -5, 0.39],
    ],
    [
        [241, 1, 0.91],
        [239, -11, 1.08],
        [232, -14, 0.18],
    ],
    [
        [214, -12, 1.04],
        [210, -29, 2.89],
        [215, -37, 1.67],
        [231, -44, 1.24],
        [244, -53, 0.48],
    ],
    [
        [142, -4, 0.81],
        [138, -15, 1.05],
        [124, -25, 2.22],
        [117, -46, 0.52],
    ],
    [
        [153, -56, 0.26],
        [161, -44, 1.5],
        [176, -41, 2.46],
        [187, -35, 0.21],
    ],
    [
        [250, -35, 0.67],
        [258, -23, 2.28],
        [275, -24, 1.76],
        [287, -30, 0.68],
    ],
];
function cracks(x, y, z, points) {
    let a = -9,
        b = -9;
    for (let i = 0; i < points.length; i++) {
        const p = points[i],
            d = x * p[0] + y * p[1] + z * p[2];
        if (d > a) {
            b = a;
            a = d;
        } else if (d > b) b = d;
    }
    return a - b;
}
// A single set of fractures in the orbital photo's coordinate system.
// Each knot stores x, y and half-width in projected radii. The southern
// split is the lower gold cut, rotated back onto this same surface.
const faults = [
    [
        [-0.086, 0.907, 0.008],
        [0.012, 0.866, 0.054],
        [0.037, 0.808, 0.05],
        [-0.059, 0.757, 0.07],
        [-0.096, 0.674, 0.057],
        [-0.248, 0.604, 0.043],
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
        [-0.762, -0.044, 0.035],
        [-0.719, -0.246, 0.046],
        [-0.64, -0.365, 0.079],
        [-0.54, -0.475, 0.045],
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
    [
        [0.128, -0.915, 0.023],
        [0.211, -0.684, 0.071],
        [0.315, -0.463, 0.124],
        [0.421, -0.316, 0.117],
        [0.565, -0.155, 0.105],
        [0.688, -0.016, 0.087],
        [0.852, 0.177, 0.067],
        [0.97, 0.217, 0.017],
    ],
    [
        [0.021, -0.29, 0.008],
        [0.14, -0.202, 0.011],
        [0.297, -0.205, 0.005],
        [0.452, -0.264, 0.023],
    ],
];
// Where the emerald light shows through the shell in the two clips.
// These are emission falloffs. They never move or carve geometry.
const currents = [
    [
        [-0.036, -0.392, 0.017],
        [0.008, -0.323, 0.009],
        [0.048, -0.218, 0.012],
        [0.03, -0.122, 0.027],
        [-0.124, -0.06, 0.022],
        [-0.216, 0.174, 0.013],
        [-0.285, 0.413, 0.027],
    ],
    [
        [-0.96, -0.066, 0.014],
        [-0.884, 0.104, 0.021],
        [-0.791, 0.139, 0.008],
    ],
    [
        [-0.828, -0.41, 0.018],
        [-0.681, -0.435, 0.031],
        [-0.552, -0.469, 0.029],
        [-0.291, -0.598, 0.022],
    ],
    [
        [0.305, 0.577, 0.01],
        [0.445, 0.53, 0.005],
        [0.594, 0.492, 0.01],
        [0.693, 0.5, 0.003],
    ],
    [
        [0.171, 0.234, 0.003],
        [0.314, 0.14, 0.012],
        [0.386, 0.232, 0.011],
        [0.629, 0.325, 0.008],
        [0.837, 0.466, 0.012],
    ],
    [
        [0.366, 0.157, 0.008],
        [0.427, 0.181, 0.012],
        [0.61, 0.087, 0.007],
        [0.646, 0.038, 0.007],
    ],
    [
        [0.88, 0.49, 0.012],
        [0.888, 0.385, 0.004],
        [0.915, 0.235, 0.012],
        [0.926, 0.087, 0.006],
    ],
    [
        [0.564, -0.222, 0.011],
        [0.681, -0.19, 0.006],
        [0.733, -0.122, 0.003],
    ],
    [
        [0.167, -0.248, 0.007],
        [0.242, -0.603, 0.007],
        [0.351, -0.658, 0.015],
        [0.49, -0.612, 0.004],
        [0.552, -0.696, 0.006],
    ],
    [
        [0.258, -0.601, 0.008],
        [0.395, -0.403, 0.008],
        [0.581, -0.304, 0.012],
        [0.686, -0.243, 0.005],
    ],
    [
        [-0.517, 0.722, 0.005],
        [-0.16, 0.819, 0.003],
        [0.194, 0.849, 0.006],
        [0.463, 0.789, 0.008],
        [0.707, 0.666, 0.005],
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
        const cell = cracks(u, v, w, sites);
        const side = smooth(clamp((0.314 - z) / 0.443));
        let back = 0;
        if (side > 0) {
            const lon = (l * 180) / PI + (l < 0 ? 360 : 0);
            const bend = rock * 0.64 + n(8) * 0.89;
            const latAngle = (lat * 180) / PI;
            const dx = (3.6 * bend + 3.32 * n(4)) / max(0.52, r);
            const dy = 2.54 * (grain + n(13)) + 4.39 * n(5);
            back = (fault(lon + dx, latAngle + dy, reverse) * PI) / 180;
        }
        const base = cell * 0.66 + 0.017 + 0.032 * mass;
        const main =
            side < 1 ? fault(mix(x, u, 0.6), mix(y, v, 0.6), faults) : 0;
        const opening = min(base, mix(min(0.12, main), min(0.12, back), side));
        const energy =
            side < 1 ? fault(x + 0.021 * rock, y + 0.023 * rock, currents) : 1;
        const glow = mix(
            clamp(0.809 - 8.95 * energy),
            clamp(0.767 - 8.1 * abs(back + 0.027)) *
                clamp(0.587 + 0.64 * mass + 0.34 * rock),
            side
        );
        const k = j * (W * 4 + 1) + 1 + i * 4;
        buf[k] = 255 * glow;
        buf[k + 1] = 255 * clamp(0.5 + opening * 2.45);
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
