import { carving } from "./carve.js";
import { ARENA } from "./dimensions.js";

const { sin, cos, PI, hypot } = Math;
const bays = 40;
const polar = (a, i, y) => [(66 - i) * sin(a), y, (49 - i) * cos(a)];

// One tiered bowl with an open floor, ambulatory and concentric footings.
// Its arches, banners and pylons reuse the wall kits in the plan.
export function arena(m) {
    const { face, rod, path, pack } = carving();
    const tiers = [
        [0, 0, m.stone],
        [0, 1.37, m.stone],
        [1, 1.37, m.stone],
        [1, 1.97, m.brass],
        [2, 1.97, m.walk],
        [9, 1.97, m.walk],
        [9, 10.91, m.jamb],
        [12.8, 22.3, m.stone],
        [15, 22.3, m.stone],
        [15, 21.17, m.brass],
    ];
    for (let i = 0; i < 18; i++) {
        const r = 15 + i * 0.72 + (i >= 9 ? 1.62 : 0),
            h = 21.17 - 0.89 * i;
        if (i === 9) tiers.push([r, h, m.walk]);
        tiers.push(
            [r + 0.72, h, i === 8 ? m.marble : m.stone + 0.11 + (i % 4) * 0.08],
            [r + 0.72, h - 0.89, i === 8 ? m.brass : m.slate]
        );
    }
    tiers.push(
        [30.2, 5.15, m.stone],
        [30.2, 4.51, m.brass],
        [30.2, 1.82, m.stone],
        [30.2, 1.2, m.bronze],
        [29.95, 1.2, m.bronze],
        [29.95, 0.62, m.jamb],
        [31, 0.62, m.stone],
        [31, 0.6, m.brass],
        [31.59, 0.6, m.brass],
        [31.6, 0.6, m.sand],
        [36, 0.6, m.sand],
        [36.24, 0.6, m.brass],
        [48.5, 0.6, m.sand]
    );
    const gallery = [
        [0.2, 12.38, m.stone],
        [0.2, 13.12, m.marble],
        [0.36, 13.61, m.brass],
        [11, 13.61, m.walk],
        [11, 12.38, m.stone],
        [0.2, 12.38, m.stone],
    ];
    const cornice = [
        [1.28, 23.44, m.marble],
        [1.28, 24.84, m.marble],
        [0, 25.66, m.brass],
        [0, 26.77, m.marble],
        [0.3, 27.38, m.brass],
        [1.61, 27.38, m.gold],
        [2.6, 27.27, m.marble],
        [9.95, 27.24, m.slate],
        [11, 27.21, m.brass],
        [11.71, 26.84, m.brass],
        [11.71, 25.29, m.marble],
        [10.9, 25.14, m.gold],
        [3, 23.44, m.jamb],
        [1.28, 23.44, m.marble],
    ];
    for (let i = 0; i < bays * 2; i++) {
        const a = (i * PI) / bays,
            b = ((i + 1) * PI) / bays;
        const pt = (t, [r, y]) => polar(t, r, y);
        for (const section of [tiers, gallery, cornice]) {
            for (let j = 1; j < section.length; j++) {
                const f = section[j - 1],
                    g = section[j];
                face(g[2], [pt(a, f), pt(b, f), pt(b, g), pt(a, g)]);
            }
        }
        const last = tiers.at(-1);
        face(m.sand, [pt(a, last), pt(b, last), [0, 0.6, 0]]);
        if (!(i % 5)) {
            const phis = (r, y) => polar(a, r, y);
            rod(m.brass, phis(15, 21.75), phis(29.58, 5.78), 0.255, 0.22, 5);
            for (const j of [0, 4, 9, 13, 17]) {
                const p = phis(
                    15 + j * 0.72 + (j >= 9 ? 1.62 : 0),
                    21.17 - 0.89 * j
                );
                rod(m.bronze, p, [p[0], p[1] + 1.32, p[2]], 0.16, 0.15);
            }
        }
        // Tie the canopy and upper seats to the outer gallery.
        if (!(i % 2)) {
            rod(
                m.marble,
                polar(a, 10, 14),
                polar(a, 10, 25.5),
                0.92,
                0.92,
                6,
                0.71
            );
            rod(
                m.brass,
                polar(a, 1, 27.45),
                polar(a, 11, 27.32),
                0.38,
                0.34,
                4,
                0.92
            );
            rod(
                m.gold,
                polar(a, 1, 27.31),
                polar(a, 1.45, 28.54),
                0.95,
                1.08,
                4,
                0.42
            );
        }
    }
    for (const radius of [5.66, 7.2, 8.1])
        path(
            m.brass,
            [0, 1, 2, 3].map((i) => [
                radius * sin(PI * i * 0.5),
                0.64,
                radius * cos(PI * i * 0.5),
            ]),
            0.46,
            0.12,
            true
        );
    return pack();
}

export function buildArena({ place, part, box, occlude, pennant }, m) {
    const { x, z, yaw } = ARENA;
    place(x, z, yaw, () => {
        part("arena", m.stone, 0, -0.5, 0, 1, 1, 1, 0, 0);
        for (let i = 0; i < bays; i++) {
            const a = (2 * PI * i) / bays;
            const [u, , v] = polar(a, 4.12, 0);
            const b = Math.atan2(sin(a) / 62, cos(a) / 45);
            const width = hypot(62 * cos(a), 45 * sin(a)) * 2 * sin(PI / bays);
            place(u, v, b, () => {
                const portal = !(i % 10);
                occlude(0, -5, width, 16, portal ? 34 : 28);
                for (const [y, h] of [
                    [1.92, 10.78],
                    [13.55, 10.16],
                ]) {
                    part("arch", m.stone, 0, y, 0, width + 0.32, h, 5);
                    box(m.marble, -width * 0.5, y, 2, width * 0.196, h, 2.14);
                    box(
                        m.brass,
                        -width * 0.5,
                        y + h * 0.55,
                        2,
                        width * 0.242,
                        0.4,
                        2.28
                    );
                }
                if (portal) {
                    for (let j = 0; j < 5; j++)
                        box(
                            m.marble,
                            0,
                            -0.02,
                            7 + j * 0.75,
                            width + 5.1 - j * 0.32,
                            1.98 - 0.39 * j,
                            0.92
                        );
                    part("arch", m.marble, 0, 1.97, 3.1, width + 2, 12.46, 6);
                    box(m.marble, 0, 14.41, 3.12, width + 2, 16.87, 5.93);
                    box(m.brass, 0, 30.7, 3.12, width + 2.48, 0.68, 6.75);
                    part("rosette", m.stone, 0, 19, 6.18, 7.3, 7.3, 7.3, 0, 0);
                    for (const s of [-1, 1]) {
                        box(
                            m.marble,
                            s * (width * 0.5 + 0.83),
                            1.72,
                            5.03,
                            1.93,
                            30.13,
                            2.8
                        );
                        part(
                            "jewel",
                            m.gold,
                            s * (width * 0.5 + 0.83),
                            31.8,
                            5.03,
                            1.6,
                            3,
                            1.6
                        );
                    }
                } else if (i % 5 === 2 || i % 5 === 3)
                    pennant(-width * 0.48, 9.6, 3.91, 1.93, 14.31);
            });
        }
    });
}
