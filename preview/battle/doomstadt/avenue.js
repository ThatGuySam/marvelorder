import { carving } from "./carve.js";

// A pair of these stands opposite each medallion. The rail is held up
// by a lantern's four corner posts. Looking back down the avenue reveals
// the same gold work on the other side of the folded cloth.
export function standard(m) {
    const { rod, ribbon, pack } = carving();
    for (const x of [-0.84, 0.84])
        for (const z of [-0.84, 0.84])
            rod(m.brass, [x, 4.87, z], [x, 8.24, z], 0.19);
    rod(m.gold, [0, 8, 0], [0, 8.34, 0], 2.68);
    rod(m.marble, [0, 8.34, 0], [0, 8.97, 0], 2.54, 2.54, 4, 0.63);
    rod(m.brass, [0, 8.93, 0], [0, 20.28, 0], 0.63, 0.63, 8, 0.79);
    rod(m.brass, [-3.67, 19.17, 0.47], [3.67, 19.17, 0.47], 0.31);
    for (const x of [-3.67, 0, 3.67]) {
        const y = x ? 19.17 : 20.34,
            z = x ? 0.47 : 0;
        rod(m.gold, [x, y - 0.79, z], [x, y, z], 0.36, 0.36, 4, 2.28);
        rod(m.gold, [x, y, z], [x, y + 1.35, z], 0.82, 0.82, 4, 0.074);
    }
    const point = (x, y, d) => [
        x,
        y,
        0.616 +
            d +
            0.134 * Math.sin(x * 3.65) +
            0.12 * Math.cos(x * 1.39 + y * 0.41),
    ];
    const hem = (x) => 9.31 + 0.69 * Math.abs(x);
    // One continuous double-faced ribbon so there is no flat billboard
    // edge when the camera passes close to the hanging.
    for (const s of [-1, 1]) {
        function band(mat, start, stop, d, lo, hi, steps = 24) {
            const row = [];
            for (let i = 0; i <= steps; i++) {
                const t = i / steps,
                    x =
                        s < 0
                            ? start * (1 - t) + stop * t
                            : stop * (1 - t) + start * t;
                row.push([point(x, lo(x), s * d), point(x, hi(x), s * d)]);
            }
            ribbon(mat, row);
        }
        band(m.fabric, -2.94, 2.94, 0.034, hem, () => 19.23);
        band(m.gold, -2.94, 2.94, 0.081, hem, (x) => hem(x) + 0.3);
        band(
            m.brass,
            -2.94,
            2.94,
            0.082,
            () => 18.67,
            () => 19.15
        );
        for (const x of [-2.6, 2.6])
            band(m.brass, x - 0.077, x + 0.077, 0.086, hem, () => 19.06, 3);
        for (const r of [1.96, 1.17]) {
            for (const k of [-1, 1]) {
                const crest = (x) => 14.99 + k * (r - Math.abs(x)) * 1.48;
                band(
                    m.gold,
                    -r,
                    r,
                    0.166,
                    (x) => crest(x) - 0.152,
                    (x) => crest(x) + 0.152
                );
            }
        }
    }
    const shape = pack();
    // Origin at the foot of the assembled lamp, before instance centering.
    for (let i = 1; i < shape.positions.length; i += 3)
        shape.positions[i] -= 0.5;
    return shape;
}

// Follow the geometry of the court's central inlay. Use short physical
// ribbons instead of a pavement texture so the pattern survives export.
export function processionalWay({ part, box, tree }, m) {
    const strip = (x, z, u, v, w, h, mat) => {
        const length = Math.hypot(u - x, v - z);
        box(
            mat,
            (x + u) / 2,
            h,
            (z + v) / 2,
            w,
            0.063,
            length + 0.025,
            Math.atan2(u - x, v - z),
            0.54
        );
    };
    for (let k = 0; k < 7; k++) {
        const z = 311 + 81 * k;
        for (const s of [-1, 1]) {
            part("standard", 0, 24 * s, 0, z, 1, 1, 1, 0, 0);
            box(m.marble, 24 * s, 0.18, z, 4.14, 0.41, 4.14, 0, 0.17);
            box(m.brass, 24 * s, 0.58, z, 3.74, 0.23, 3.74, 0, 0.54);
            // Deep troughs between cypresses, kept clear of the pools.
            for (let i = 0; i < 4; i++) {
                const v = z + 12.5 + 13 * i;
                box(m.marble, s * 24.83, 0.12, v, 2.79, 0.79, 8.14, 0, 0.32);
                box(m.leaf, s * 24.83, 0.91, v, 2.4, 1.09, 7.68, 0, 0.32);
                for (let j = -2; j <= 2; j++)
                    tree(
                        s * 24.83,
                        v + j * 1.38,
                        1.59 + (i % 2) * 0.38,
                        5,
                        1.24
                    );
            }
            if (!k) continue;
            for (const t of [-1, 1]) {
                strip(
                    s * 6.21,
                    z - 40.5 + t * 4,
                    s * 16.66,
                    z - 40.5 + t * 19.2,
                    0.49,
                    0.199,
                    m.brass
                );
                strip(
                    s * 16.66,
                    z - 40.5 + t * 19.2,
                    s * 4.83,
                    z - 40.5 + t * 34.32,
                    0.49,
                    0.199,
                    m.brass
                );
                strip(
                    s * 11.11,
                    z - 40.5,
                    0,
                    z - 40.5 + t * 15.7,
                    0.42,
                    0.221,
                    m.bronze
                );
                strip(
                    s * 6.21,
                    z - 40.5 + t * 4,
                    0,
                    z - 40.5 + t * 4,
                    0.49,
                    0.199,
                    m.brass
                );
            }
            strip(s * 8.36, z - 40.5, 0, z - 40.5 - 12, 0.34, 0.216, m.gold);
            strip(s * 8.36, z - 40.5, 0, z - 40.5 + 12, 0.34, 0.216, m.gold);
        }
        box(m.jamb, 0, 0.53, z, 4.94, 0.099, 4.94, Math.PI / 4, 0.39);
        box(m.gold, 0, 0.62, z, 2.47, 0.096, 2.47, Math.PI / 4, 0.56);
    }
}
