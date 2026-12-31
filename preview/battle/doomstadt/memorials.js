import { carving, terrace } from "./carve.js";

// The film doesn't show these monuments. Use two abstract remembrances
// and leave the figures in the castle garden to the comics.
export function monument(m, orbits) {
    const { shell, path, rod, bezel, pack } = carving();
    for (const [y, h, r, top, mat] of [
        [1.3, 0.64, 8.7, 8.7, m.marble],
        [1.94, 0.38, 7.7, 7.7, m.brass],
        [2.32, 0.57, 6.8, 6.8, m.marble],
        [2.89, 0.4, 6, 6, m.brass],
        [3.29, 0.49, 5.6, 5.6, m.jamb],
        [3.78, 3.71, 5.13, 3.72, m.marble],
        [7.49, 0.41, 4.08, 4.08, m.brass],
        [7.9, 0.66, 4.6, 4.6, m.bronze],
        [8.56, 0.35, 4.8, 4.8, m.gold],
        [8.91, 1.8, 3.7, 1.4, m.brass],
    ])
        shell(mat, [terrace(r, r * 0.64, y), terrace(top, top * 0.64, y + h)]);
    for (const a of [0, 0.5, 1, 1.5].map((v) => v * Math.PI)) {
        const at = (x, z, y) => [
            x * Math.cos(a) + z * Math.sin(a),
            y,
            z * Math.cos(a) - x * Math.sin(a),
        ];
        path(
            m.gold,
            [
                at(-2, 4.06, 7.61),
                at(-2.3, 5.38, 3.54),
                at(2.3, 5.38, 3.54),
                at(2, 4.06, 7.61),
            ],
            0.29,
            0.3
        );
        rod(m.bronze, at(0, 5.24, 3.8), at(0, 4.02, 7.48), 2.8, 0.46);
    }
    const tau = 2 * Math.PI;
    const point = (a, r) => [Math.cos(a) * r, 16 + Math.sin(a) * r, 0];
    if (orbits) {
        // Long axes spread across three planes, with a point at each apse.
        for (let i = 0; i < 3; i++) {
            const yaw = (tau * i) / 3,
                tilt = i === 0 ? 0.08 : 1.01;
            const ellipse = Array.from({ length: 40 }, (_, k) => {
                const a = (tau * k) / 40;
                const x = Math.sin(a) * 3.76,
                    z = Math.cos(a) * 5.86 * Math.sin(tilt);
                return [
                    x * Math.cos(yaw) + z * Math.sin(yaw),
                    16 + Math.cos(a) * 5.86 * Math.cos(tilt),
                    z * Math.cos(yaw) - x * Math.sin(yaw),
                ];
            });
            path(m.gold, ellipse, 0.38, 0.4, true);
            const [x, y, z] = ellipse[4 + i * 11];
            rod(
                m.seal,
                [x, y - 0.66, z],
                [x, y + 0.66, z],
                1.14,
                1.13,
                7,
                0.66
            );
        }
        shell(m.gold, [
            terrace(0.13, 0.08, 13.05),
            terrace(1.97, 1.22, 16),
            terrace(0.13, 0.08, 18.77),
        ]);
    } else {
        for (const side of [-1, 1]) {
            const band = (mat, list) => {
                const profile = list.map(([r, z]) => [r, side * z]);
                bezel(mat, 0, 16, side < 0 ? profile.reverse() : profile, 40);
            };
            band(m.brass, [
                [5.86, 0],
                [5.86, 0.68],
                [4.42, 0.91],
                [4.37, 0],
            ]);
            band(m.gold, [
                [5.51, 0.69],
                [5.46, 1],
                [5.18, 1.04],
                [5.14, 0.68],
            ]);
            for (const sign of [-1, 1])
                path(
                    m.gold,
                    [
                        [-4.8, 16, side * 0.52],
                        [0, 16 + sign * 2.61, side * 0.52],
                        [4.8, 16, side * 0.52],
                    ],
                    0.48,
                    0.69
                );
        }
        for (let j = 0; j < 8; j++) {
            const a = (j * tau) / 8;
            rod(m.brass, point(a, 5.74), point(a, 6.91), 0.97, 1.18, 4, 0.22);
        }
        rod(m.seal, [0, 14.46, 0], [0, 16, 0], 0.57, 0.57, 6, 4.66);
        rod(m.seal, [0, 16, 0], [0, 17.54, 0], 2.65, 2.65, 6, 0.22);
    }
    return pack();
}
