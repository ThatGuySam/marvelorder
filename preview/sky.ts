// Bake two independent dust fields. Adapt the skyline shader's smooth
// interpolated noise and octave spacing so low-end phones only composite.
import sharp from "sharp";
let seed = 41;
const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const samples = Float32Array.from({ length: 65536 }, random);
function noise(x, y) {
    const i = Math.floor(x),
        j = Math.floor(y);
    let u = x - i,
        v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const at = (x, y) => samples[(x & 255) + ((y & 255) << 8)];
    return (
        (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
        (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    );
}
function cloud(x, y, n) {
    let f = 0,
        w = 0.53;
    while (n--) {
        f += (noise(x, y) - 0.5) * w;
        w *= 0.59;
        [x, y] = [x * 1.65 - y * 1.28 + 5, y * 1.65 + x * 1.28];
    }
    return f;
}
for (let layer = 0; layer < 2; layer++) {
    const width = layer ? 960 : 1920,
        height = width * 0.625;
    const data = Buffer.alloc(width * height * 3);
    for (let j = 0; j < height; j++)
        for (let i = 0; i < width; i++) {
            const x = i / width,
                y = j / height;
            const a = x * 5 + layer * 25,
                b = y * 3;
            const warp = cloud(a, b, 5),
                bend = cloud(b, a + 11, 5);
            const f = cloud(a * 2 + warp * 2, b * 2 + bend * 2, 8);
            const g = cloud(a * 4 + f, b * 4 + warp, 7);
            const d =
                y -
                0.5 +
                0.14 * Math.sin(x * 6 - 2) +
                0.33 * warp +
                0.13 * bend +
                f * 0.16;
            const k = Math.exp(-d * d * 27) * Math.exp(-((x - 0.5) ** 2) * 3);
            const tint = Math.max(0, Math.min(1, (x - 0.41) * 4 + warp));
            const strength =
                k *
                Math.max(0.03, 0.47 + 1.45 * f + 0.74 * g + warp * 0.4) ** 2;
            const light = strength * (layer ? 0.53 : 1);
            const glow = k * (0.4 + g);
            const rgb = [
                (45 + 168 * tint) * light + glow * 23,
                (80 - 45 * tint) * light + glow * 21,
                (225 - 86 * tint) * light + glow * 76,
            ];
            rgb.forEach(
                (c, t) =>
                    (data[(j * width + i) * 3 + t] = Math.min(
                        255,
                        Math.max(0, c + light ** 2 * 38 + random() * 4)
                    ))
            );
        }
    await sharp(data, { raw: { width, height, channels: 3 } })
        .webp({ quality: 92 })
        .toFile("preview/site/dust" + layer + ".webp");
}
