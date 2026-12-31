// Twisting flutes, roots and boughs form a single mesh. The tangent frame is
// transported along each limb so the bark follows bends without a UV jump.
const { sin, cos, PI, hypot } = Math;
const tau = 2 * PI;
const cross = ([x, y, z], [a, b, c]) => [
    y * c - z * b,
    z * a - x * c,
    x * b - y * a,
];
const unit = ([x, y, z]) => {
    const k = 1 / hypot(x, y, z);
    return [x * k, y * k, z * k];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function worldTree(rng, bud) {
    const positions = [],
        uv = [],
        indices = [];
    // Interpolate coordinates and radius with the same Catmull-Rom weights.
    function sweep(path, sides, substeps) {
        const points = [];
        for (let j = 0; j < path.length - 1; j++) {
            const a = path[j - 1] || path[j],
                b = path[j],
                c = path[j + 1],
                d = path[j + 2] || c;
            for (let k = 0; k < substeps; k++) {
                const t = k / substeps;
                points.push(
                    b.map(
                        (v, i) =>
                            v +
                            0.5 *
                                t *
                                (c[i] -
                                    a[i] +
                                    t *
                                        (2 * a[i] -
                                            5 * v +
                                            4 * c[i] -
                                            d[i] +
                                            t * (3 * (v - c[i]) + d[i] - a[i])))
                    )
                );
            }
        }
        points.push(path.at(-1));
        const seed = rng() * tau;
        let n,
            dist = 0;
        for (let j = 0; j < points.length; j++) {
            const p = points[j],
                a = points[j - 1] || p;
            const axis = unit(sub(points[j + 1] || p, a));
            dist += hypot(...sub(p, a));
            n ??= Math.abs(axis[1]) > 0.87 ? [1, 0, 0] : [0, 1, 0];
            const b = unit(cross(axis, n));
            n = cross(b, axis);
            const base = positions.length / 3;
            for (let i = 0; i < sides; i++) {
                const t = (i * tau) / sides;
                const r =
                    Math.max(0.024, p[3]) *
                    (1 +
                        0.114 * sin(t * 5 + seed + dist * 0.23) +
                        0.081 * sin(t * 9 - dist * 0.18 + seed));
                for (let k = 0; k < 3; k++)
                    positions.push(
                        p[k] +
                            r * (n[k] * cos(t) + b[k] * sin(t)) -
                            (k === 1 ? 0.5 : 0)
                    );
                uv.push(t, dist + seed);
                if (!j) continue;
                const c = base + i,
                    d = base + ((i + 1) % sides);
                indices.push(c - sides, d - sides, d, c - sides, d, c);
            }
        }
    }
    // Breast-high grooves flow into roots which divide and disappear
    // through the turf, including fine exposed loops by the water.
    const radial = (a, d, y, r) => [sin(a) * d, y, cos(a) * d, r];
    const trunk = [
        [0, -1.6, 0, 10.47],
        [-0.4, 2.1, 0.3, 7.93],
        [0.1, 6, 0.77, 5.73],
        [1.61, 11, 0.62, 4.62],
        [0.94, 16, -1, 4.91],
        [-0.45, 21, -0.68, 4.05],
        [0.49, 26, 0.55, 3.42],
        [1.6, 32, 0.55, 2.68],
        [0.14, 38, 2, 2.16],
        [-1, 43, 1, 1.41],
        [1, 51, -0.71, 0.86],
        [0.06, 59, 2, 0.19],
    ];
    sweep(trunk, 24, 3);
    for (let i = 0; i < 11; i++) {
        const angle = (tau * (i + rng() * 0.53)) / 11;
        const sign = rng() < 0.5 ? -1 : 1;
        const belly = 1.97 + rng() * 1.3,
            reach = 18 + rng() * 9;
        const root = [
            radial(angle - 0.4 * sign, 2.5, 9 + rng() * 6, 0.63),
            radial(angle - 0.2 * sign, 4.61, 7.5, belly * 0.71),
            radial(angle, 7.17, 3.25, belly),
            radial(angle + 0.08 * sign, 11, 0.88 + rng() * 0.65, belly * 0.61),
            radial(angle + 0.19 * sign, 15, 0.21 + rng() * 0.35, belly * 0.43),
            radial(angle + 0.13 * sign, reach - 1.34, 0.033, belly * 0.17),
            radial(angle + 0.22 * sign, reach + 1.34, -0.94, 0.06),
        ];
        sweep(root, 12, 3);
        sweep(
            [
                [...root[3].slice(0, 3), 0.94],
                radial(angle, 14, 0.64, 0.86),
                radial(angle - 0.17 * sign, 17, 0.08, 0.4),
                radial(angle - 0.25 * sign, reach + 2, -0.6, 0.12),
            ],
            8,
            3
        );
    }
    // Lower scaffolds spread beyond the upper crown. Every individual
    // cluster is rooted at the last elbow or tip of its own branch.
    for (let i = 0; i < 16; i++) {
        const angle = i * 2.39996 + 0.32 * rng(),
            bend = rng() - 0.5;
        const start = trunk[3 + Math.floor(i * 0.43)];
        const h = start[1] + 16 + 6 * rng();
        const reach = 31 - i * 0.94 + 4 * rng();
        const elbow = radial(
            angle + bend * 0.65,
            reach * 0.5,
            h - 6,
            1.53 - i * 0.031
        );
        const shoulder = radial(angle, reach * 0.75, h - 5.5 + rng() * 3, 0.98);
        const tip = radial(angle + bend * 0.28, reach, h + 1.7, 0.22);
        sweep(
            [
                [...start.slice(0, 3), 2.86 - i * 0.071],
                radial(
                    angle - 0.18,
                    reach * 0.23,
                    start[1] + 6,
                    2.19 - i * 0.043
                ),
                elbow,
                shoulder,
                radial(angle + bend * 0.36, reach * 0.91, h - 0.36, 0.62),
                tip,
            ],
            12,
            3
        );
        bud(tip, 10 + rng() * 5.32);
        for (let k = 0; k < 4; k++) {
            const j = k % 2 ? 1 : -1;
            const from = k < 2 ? elbow : shoulder;
            const r = reach * (k < 2 ? 0.64 : 0.99) + rng() * 5;
            const a = angle + j * (0.21 + rng() * 0.18);
            const y = h + 2 + 7 * rng() - (k >= 2 ? 5.4 : 0);
            const fork = radial(a, r * 0.94, y - 3.6, 0.51);
            const end = radial(a + j * 0.115, r, y, 0.09);
            sweep(
                [
                    [...from.slice(0, 3), 1.03],
                    radial(a - j * 0.18, r * 0.83, from[1] + 1.82, 0.76),
                    fork,
                    end,
                ],
                7,
                2
            );
            bud(end, 8.4 + rng() * 6.32);
            const sprig = radial(
                a + 0.08,
                r + 4.02,
                y - 3.3 + rng() * 4.8,
                0.07
            );
            sweep(
                [
                    [...fork.slice(0, 3), 0.42],
                    radial(a, r + 1, y - 2.7, 0.28),
                    sprig,
                ],
                6,
                2
            );
            bud(sprig, 5.94 + rng() * 4.22);
        }
    }
    bud(trunk.at(-1), 11.32);
    return {
        positions: new Float32Array(positions),
        uv: new Float32Array(uv),
        indices: new Uint16Array(indices),
    };
}
