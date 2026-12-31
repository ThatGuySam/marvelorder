import { carving } from "./carve.js";
import { MARKET } from "./dimensions.js";

const { PI, sin, cos } = Math;

// The three projecting bays, guild houses and covered market come from
// Memmingen's square, used in the Latveria travel campaign.
export function dial(m) {
    const { rod, bezel, face, pack } = carving();
    const at = (hour, r, z) => [
        r * sin((hour * PI) / 6),
        r * cos((hour * PI) / 6),
        z,
    ];
    bezel(
        m.marble,
        0,
        0,
        [
            [0.5, -0.11],
            [0.5, 0.012],
            [0.46, 0.069],
            [0.44, 0.065],
        ],
        48
    );
    bezel(
        m.bronze,
        0,
        0,
        [
            [0.446, 0.027],
            [0.446, 0.066],
            [0.385, 0.081],
            [0.38, 0.024],
        ],
        48
    );
    bezel(
        m.gold,
        0,
        0,
        [
            [0.42, 0.069],
            [0.412, 0.088],
            [0.398, 0.083],
            [0.39, 0.06],
        ],
        48
    );
    face(
        m.iron,
        Array.from({ length: 48 }, (_, j) => at(-j * 0.25, 0.389, 0.037))
    );
    for (let i = 0; i < 12; i++) {
        rod(m.gold, at(i, 0.282, 0.058), at(i, 0.355, 0.058), 0.026, 0.035);
        rod(
            m.brass,
            at(i + 0.5, 0.329, 0.058),
            at(i + 0.5, 0.351, 0.058),
            0.014,
            0.017
        );
    }
    rod(
        m.gold,
        at(4.2, 0.068, 0.088),
        at(10.2, 0.227, 0.088),
        0.047,
        0.036,
        4,
        0.69
    );
    rod(
        m.lamp,
        at(7.9, 0.066, 0.127),
        at(1.9, 0.306, 0.127),
        0.037,
        0.032,
        4,
        0.48
    );
    return pack();
}

export function marketSquare(
    { place, part, box, round, occlude, arcade, tree },
    m
) {
    const { x, z } = MARKET;
    function windowBay(x, y, z, w, h, flowers = false) {
        box(m.marble, x, y - 0.21, z, w + 0.8, h + 0.46, 0.46);
        box(m.glass, x, y, z + 0.25, w, h, 0.26);
        box(m.marble, x, y, z + 0.46, 0.116, h, 0.12);
        box(m.marble, x, y + h * 0.68, z + 0.43, w, 0.14, 0.14);
        box(m.jamb, x, y + h + 0.13, z + 0.29, w + 0.88, 0.24, 0.67);
        box(m.marble, x, y - 0.27, z + 0.39, w + 0.78, 0.27, 0.93);
        if (flowers) {
            box(m.bronze, x, y - 0.29, z + 0.72, w + 0.12, 0.4, 0.62);
            for (const a of [-1, 0, 1])
                tree(x + a * w * 0.3, z + 0.92, 0.93, 5, y - 0.14);
        }
    }
    // A dormer is set into the pitch with an actual reveal under its eaves.
    function dormer(x, y, z) {
        box(m.stone, x, y, z - 1.6, 3.43, 2.03, 3.02);
        part("pitch", m.copper, x, y + 1.99, z - 1.76, 4.15, 1.67, 4.12);
        box(m.glass, x, y + 0.09, z - 0.02, 2.5, 1.6, 0.21);
        box(m.marble, x, y + 0.03, z + 0.12, 0.12, 1.68, 0.12);
        box(m.jamb, x, y - 0.16, z - 0.21, 3.61, 0.26, 0.91);
    }
    function turret(x, z, height, w) {
        const oct = (mat, y, h, d) => part("bay", mat, x, y, z, d, h, d);
        const base = x === 0 ? 30.76 : 6.1;
        oct(m.marble, base, height - base, w);
        oct(m.jamb, base - 0.16, 0.58, w + 1);
        oct(m.brass, base + 0.47, 0.33, w + 0.6);
        for (let y = base + 1; y < height - 3; y += 4.9) {
            oct(m.jamb, y - 0.28, 0.31, w + 0.54);
            for (const k of [-1, 0, 1]) {
                place(x, z, PI * k * 0.25, () =>
                    windowBay(0, y + 1, w * 0.45, w * 0.29, 2.73, y < 17)
                );
            }
        }
        oct(m.brass, height - 0.51, 0.51, w + 0.67);
        oct(m.marble, height, 0.53, w + 1);
        part(
            "cupola",
            m.copper,
            x,
            height + 0.42,
            z,
            w + 0.89,
            w * 0.67,
            w + 0.89
        );
        const top = height + w * 0.67;
        part("pillar", m.brass, x, top, z, 0.29, 2.7, 0.29);
        part("jewel", m.gold, x, top + 2, z, 0.74, 0.97, 0.74);
        occlude(x, z, w, w, top);
    }
    function townHall() {
        // Ivory clock front and a steep ridge behind the volutes.
        box(m.stone, 0, 0.4, 0, 38, 6.52, 25);
        part("block", m.house, 0, 6.9, 0, 37.7, 14.8, 24.4, 0, 0.382);
        box(m.marble, 0, 6.6, 12.37, 38.1, 15.6, 0.82);
        part("pitch", m.tile, 0, 21.64, -0.35, 38.31, 14.16, 25.4, 0, 0.35);
        part("scroll", m.marble, 0, 21.47, 12.73, 38.2, 15, 0.94);
        box(m.brass, 0, 6.52, 0, 38.94, 0.37, 25.44);
        place(0, -13, PI, () => {
            part("scroll", m.stone, 0, 21.47, 0, 38.48, 15, 0.73);
            box(m.marble, 0, 21.17, 0.18, 38.9, 0.68, 1.05);
            windowBay(0, 28, 0.29, 3.06, 3.72);
            for (const k of [-1, 1]) {
                windowBay(k * 6.64, 23.12, 0.29, 2.97, 3.06);
                box(m.jamb, k * 10.56, 0.46, 0.24, 4.62, 5.39, 0.56);
                box(m.bronze, k * 10.56, 0.48, 0.53, 3.41, 4.84, 0.28);
            }
        });
        for (const k of [-1, 1])
            place(0, 0, PI * k * 0.5, () => {
                for (const j of [-1, 0, 1]) dormer(j * 7.76, 23.26, 17.52);
                box(m.marble, 0, 21.21, 18.98, 25.15, 0.46, 0.62);
                for (const j of [-1, 1]) {
                    box(m.jamb, j * 8.37, 32.11, 2.7, 2.13, 5.72, 2.31);
                    box(m.marble, j * 8.37, 37.78, 2.7, 2.48, 0.61, 2.62);
                }
            });
        for (let i = 0; i < 3; i++) {
            const y = 7.18 + 4.9 * i;
            box(m.jamb, 0, y - 0.48, 12.82, 38, 0.31, 0.71);
            for (let j = -2; j <= 2; j++)
                windowBay(j * 5.91, y + 0.93, 12.9, 2.84, 2.98, true);
        }
        for (const k of [-1, 1]) {
            turret(k * 17.1, 12.82, 27.48, 5.3);
            windowBay(k * 8.38, 23.6, 13.24, 2.66, 2.74);
            windowBay(k * 5.75, 28.97, 13.24, 1.8, 1.89);
            box(m.jamb, k * 12, 21.36, 12.9, 14.3, 0.39, 1.25);
            box(m.jamb, k * 7.48, 27.56, 12.9, 8.8, 0.28, 1.25);
        }
        box(m.marble, 0, 21.43, 13.48, 7.39, 10.37, 2.01);
        part("dial", m.stone, 0, 22.7, 14.62, 6.58, 6.58, 6.58, 0, 0);
        turret(0, 11.26, 38.47, 4.58);
        for (const a of [-1, 0, 1]) {
            const x = a * 6.64;
            box(m.bronze, x, 0.59, 12.6, 3.82, 4.81, 0.63);
            part("arch", m.marble, x, 0.53, 13.14, 4.96, 5.59, 0.71);
            box(m.brass, x, 0.68, 13, 0.14, 4.35, 0.27);
            part("lozenge", m.gold, x, 4, 13.24, 0.71, 1.18, 0.29);
        }
        for (let j = 0; j < 3; j++)
            box(
                m.marble,
                0,
                0.31,
                13.72 + j * 0.47,
                23 + j,
                0.63 - j * 0.17,
                0.94
            );
        occlude(0, 0, 38, 25, 22);
        occlude(0, 0, 17, 25, 34);
    }
    function shop(w, d, h, v) {
        box(m.stone, 0, 0.38, 0, w, 5.3, d);
        part("block", m.house, 0, 5.48, 0, w, h, d, 0, v);
        box(m.marble, 0, h + 5.38, 0, w + 0.63, 0.62, d + 0.61);
        part("pitch", m.tile, 0, h + 6, 0, w + 0.36, 7.34, d + 0.43, 0, v);
        part("scroll", m.marble, 0, h + 5.8, d * 0.5 + 0.21, w, 7.71, 0.71);
        windowBay(0, h + 7.38, d * 0.5 + 0.55, 1.72, 2.02);
        place(0, -d * 0.5 - 0.22, PI, () => {
            part("scroll", m.stone, 0, h + 5.8, 0, w, 7.83, 0.82);
            box(m.bronze, 0, 0.39, 0.04, 3.39, 4.23, 0.6);
            windowBay(0, h + 7.38, 0.33, 1.55, 1.84);
            for (const k of [-1, 1])
                windowBay(k * w * 0.29, 1.83, 0.21, 2.02, 1.69);
        });
        box(m.jamb, w * 0.21, h + 8.7, 1.34, 1.3, 4.39, 1.48);
        box(m.marble, w * 0.21, h + 13, 1.34, 1.62, 0.38, 1.66);
        for (const k of [-1, 1]) {
            box(m.glass, k * w * 0.22, 0.61, d * 0.5, w * 0.37, 3.82, 0.34);
            part(
                "pitch",
                v < 0.4 ? m.fabric : m.awning,
                k * w * 0.22,
                4.39,
                d * 0.5 + 1.2,
                w * 0.49,
                1.02,
                3.33,
                0,
                v
            );
        }
        occlude(0, 0, w, d, 10 + h);
    }
    place(x, z, 0, () => {
        box(m.walk, 0, -0.23, 0, 93.3, 0.61, 94.66);
        place(-2, -31, 0, townHall);
        place(-29.3, -32.78, 0, () => shop(15.61, 20.5, 8.96, 0.73));
        // Covered walk at the east side. The market is open to the avenue.
        place(34, 0, -PI * 0.5, () => {
            part("block", m.house, 0, 0.38, 0, 86.96, 15.19, 17.82, 0, 0.14);
            arcade(0, 0.38, 10.7, 87.8, 6.12, 3.23, 15);
            box(m.marble, 0, 15.52, 0, 88, 0.72, 18.86);
            part("pitch", m.tile, 0, 16.22, 0, 18.91, 7.83, 88, PI * 0.5, 0.72);
            for (const s of [-1, 1]) {
                place(s * 44, 0, PI * s * 0.5, () => {
                    part("scroll", m.stone, 0, 16, 0, 18.81, 8.11, 0.69);
                    windowBay(0, 17.5, 0.34, 1.98, 2.21);
                });
                place(0, 0, s > 0 ? 0 : PI, () => {
                    for (let j = -4; j <= 4; j++) dormer(j * 9.16, 17.52, 8.19);
                });
            }
            occlude(0, 0, 87, 19, 21);
        });
        for (let i = 0; i < 4; i++)
            place(15.6 - i * 16.47, 34.17, PI, () =>
                shop(15.96, 21.5, i % 2 ? 9 : 13.5, 0.18 + i * 0.23)
            );
        for (const side of [-1, 1]) {
            for (let i = 0; i < 3; i++) {
                const u = -7 + side * (16.28 + i * 0.82),
                    v = 2 + i * 7.24;
                box(m.bronze, u, 0.36, v, 4.7, 0.96, 3.49);
                for (const a of [-1, 1])
                    box(m.bronze, u + a * 2.31, 0.9, v, 0.21, 2.49, 0.21);
                for (const a of [-1, 1]) {
                    box(m.bark, u, 3.02, v + a * 2.58, 6.64, 0.23, 0.19);
                    box(
                        i % 2 ? m.fabric : m.awning,
                        u,
                        2.81,
                        v + a * 2.73,
                        6.8,
                        0.46,
                        0.17
                    );
                }
                for (let j = -1; j <= 1; j++) {
                    box(m.bark, u + 1.44 * j, 1.31, v, 1.38, 0.31, 2.43);
                    for (let r = -1; r <= 1; r++)
                        tree(
                            u + 1.44 * j,
                            v + 0.75 * r,
                            0.89,
                            (i + j) % 2 ? 5 : 3,
                            1.48
                        );
                }
                part(
                    "pitch",
                    i % 2 ? m.fabric : m.awning,
                    u,
                    3.21,
                    v,
                    6.82,
                    1.73,
                    5.71
                );
            }
        }
        for (const v of [-17, -8, 12, 21]) tree(-40, v, 13, 3, 0.4);
        for (const k of [-1, 1]) {
            box(m.marble, -6 + k * 15.47, 0.34, 2, 0.4, 0.079, 35.17);
            box(m.marble, -6, 0.34, 2 + k * 17.33, 31.4, 0.079, 0.45);
            for (const j of [-1, 1]) {
                const u = -6 + k * 12.02,
                    v = 2 + j * 13.97;
                box(m.jamb, u, 0.363, v, 4.6, 0.076, 4.6, PI * 0.25);
                box(m.marble, u, 0.367, v, 3.57, 0.093, 3.57, PI * 0.25);
                part("bay", m.jamb, u, 0.37, v, 1.58, 0.86, 1.58);
                part("pillar", m.iron, u, 1.2, v, 0.35, 4.28, 0.35);
                part("bay", m.brass, u, 5.43, v, 0.99, 0.32, 0.99);
                part("bay", m.lamp, u, 5.74, v, 0.83, 1.15, 0.83);
                part("cupola", m.iron, u, 6.86, v, 1.43, 0.78, 1.43);
            }
        }
        // The fountain carries the same clipped steps and brass edging
        // as the square on the other side of the palace walls.
        for (const [mat, y, r, h] of [
            [m.marble, 0.37, 7.6, 0.48],
            [m.brass, 0.84, 6.8, 0.3],
            [m.water, 1.13, 6.33, 0.39],
            [m.marble, 1.48, 1.88, 1.6],
            [m.bronze, 3, 2.8, 0.47],
            [m.marble, 3.45, 0.63, 1.17],
            [m.brass, 4.51, 1.33, 0.4],
        ])
            round(mat, -6, y, 2, r, h);
        part("jewel", m.gold, -6, 4.85, 2, 1.5, 2.89, 1.52);
    });
}
