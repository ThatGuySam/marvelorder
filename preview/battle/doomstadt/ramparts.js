import { RADIUS } from "./dimensions.js";
const { PI } = Math;

export function ramparts(
    { place, part, box, occlude, around, relief, counts },
    surface
) {
    function pennant(x, y, z, w, h) {
        box(surface.fabric, x, y, z, w, h, 0.6);
        box(surface.gold, x, y + h, z, w + 1, 0.68, 1);
        box(surface.brass, x, y - 0.23, z, w + 0.42, 0.36, 0.95);
        part("lozenge", surface.fabric, x, y - w * 0.57, z, w, 1.2 * w, 0.52);
        part("jewel", surface.gold, x, y - w * 0.63, z, 0.66, 1.56, 0.68);
        for (const side of [-1, 1])
            part(
                "jewel",
                surface.brass,
                x + side * (w * 0.5 + 0.76),
                y + h - 0.4,
                z,
                1.39,
                1.62,
                1.28
            );
        for (const side of [-1, 1])
            box(surface.brass, x + side * w * 0.46, y, z + 0.34, 0.19, h, 0.18);
        part(
            "lozenge",
            surface.brass,
            x,
            y + h * 0.48,
            z + 0.41,
            w * 0.82,
            w * 1.25,
            0.32
        );
        part(
            "lozenge",
            surface.fabric,
            x,
            y + h * 0.48 + 0.95,
            z + 0.63,
            w * 0.55,
            w * 0.92,
            0.3
        );
    }
    function gate(main) {
        counts.gates++;
        const w = main ? 44 : 32,
            height = main ? 84 : 69;
        part("arch", surface.stone, 0, -2, 0, w + 5.3, height * 0.91, 40);
        part("arch", surface.brass, 0, -2, 0, w + 1, height * 0.876, 40.43);
        part("arch", surface.stone, 0, -2, 0, w, height * 0.867, 40.76);
        part("arch", surface.brass, 0, -2, 0, w - 3, height * 0.84, 39.8);
        for (const sign of [-1, 1]) {
            const diameter = height * 0.153;
            relief(
                "rosette",
                0,
                height * 0.876 - diameter * 0.5,
                sign * 21.66,
                diameter,
                diameter,
                diameter,
                sign < 0 ? PI : 0
            );
            box(
                surface.brass,
                0,
                height * 0.801,
                sign * 20.31,
                w + 2,
                0.84,
                1.77
            );
            box(
                surface.marble,
                0,
                height * 0.923,
                sign * 20.31,
                w + 3,
                0.91,
                2.44
            );
            box(
                surface.gold,
                0,
                height * 0.94,
                sign * 20.31,
                w + 3,
                0.31,
                2.36
            );
            for (let i = -5; i <= 5; i++) {
                if (Math.abs(i) < 2) continue;
                box(
                    surface.emerald,
                    i * w * 0.073,
                    height * 0.822,
                    sign * 20.15,
                    1.68,
                    height * 0.091,
                    1.63
                );
                box(
                    surface.stone,
                    i * w * 0.073,
                    height * 0.924,
                    sign * 19.7,
                    2.21,
                    1.03,
                    2.2
                );
            }
            for (const side of [-1, 1]) {
                for (let j = 0; j < 4; j++) {
                    box(
                        surface.stone,
                        side * (w / 2 + 12),
                        height * (0.1 + j * 0.2),
                        sign * 23.05,
                        24,
                        0.66,
                        0.57
                    );
                }
            }
        }
        box(surface.stone, 0, height * 0.82, 0, w + 8, height * 0.13, 39);
        box(surface.brass, 0, height * 0.95, 0, w + 9, 1, 42);
        box(surface.roof, 0, height * 0.95 + 1, 0, w - 1, 2, 26);
        for (const side of [-1, 1]) {
            const offset = side * (w / 2 + 12);
            box(surface.stone, offset, -5, 0, 26, height + 5, 46);
            occlude(offset, 0, 26, 46, height);
            box(surface.brass, offset, height - 3, 0, 27, 1, 47);
            box(surface.stone, offset, height, 0, 29, 2, 49);
            box(surface.slate, offset, height + 2, 0, 24, 0.5, 42);
            for (const sign of [-1, 1]) {
                box(
                    surface.stone,
                    offset + side * 8,
                    -4,
                    sign * 23,
                    6,
                    height + 10,
                    9
                );
                box(
                    surface.brass,
                    offset + side * 8,
                    height + 5,
                    sign * 23,
                    6.5,
                    1.4,
                    9.5
                );
                relief(
                    "lancet",
                    offset + side * 8,
                    height * 0.087,
                    sign * 27.57,
                    5.42,
                    height * 0.84,
                    3.6,
                    sign < 0 ? PI : 0
                );
                for (const k of [-1, 1]) {
                    box(
                        surface.brass,
                        offset + side * 8 + 2.84 * k,
                        1,
                        sign * 27.5,
                        0.38,
                        height + 2,
                        0.47
                    );
                    box(
                        surface.marble,
                        offset - side * 8 + 2.26 * k,
                        -3,
                        sign * 24,
                        1.7,
                        height + 2,
                        4.2
                    );
                }
                place(offset, sign * 23, sign < 0 ? PI : 0, () => {
                    pennant(0, height * 0.29, 0.82, 7, height * 0.51);
                    for (const y of [height * 0.188, height * 0.834])
                        box(surface.brass, 0, y, 1.03, 10.12, 0.64, 2.54);
                    for (const d of [-1, 1])
                        box(
                            surface.stone,
                            d * 4.94,
                            -2,
                            1,
                            1.04,
                            height + 5,
                            3.05
                        );
                    for (const d of [-1, 1])
                        box(surface.stone, d * 9, -4, 1, 3, height + 6, 3.5);
                });
            }
        }
    }
    // The aerial has clusters of piers projecting from long, low
    // curtains. A tall central tower and two lower wings give each keep
    // its stepped section, with the stairheads facing into the city.
    function buttresses(w, h, major, index) {
        const pair = index % 12 === 0;
        for (const side of [-1, 1]) {
            const count = major ? (pair ? 3 : 2) : 1;
            let outer = w * 0.5 - 0.4;
            for (let k = 0; k < count; k++) {
                const width = major
                    ? k === 0
                        ? 9.4
                        : k === 1
                          ? 10.7
                          : 8.9
                    : 6.9;
                const u = side * (outer + width * 0.5);
                const rise = major
                    ? k === 0
                        ? h - 5.3
                        : k === 1
                          ? h + 2.3
                          : h - 9.1
                    : h - 3.6;
                const depth = major ? 24 + (k === 1 ? 7 : 1) : 18;
                const proj = k === 1 ? 4.8 : 2.1;
                const head = rise + 0.61;
                box(surface.marble, u, -5, proj, width, head + 5, depth);
                box(surface.jamb, u, -4, proj, width + 1.2, 16, depth + 2.91);
                box(
                    surface.stone,
                    u,
                    rise - 4.3,
                    proj,
                    width + 0.71,
                    1.1,
                    depth + 0.73
                );
                box(
                    surface.brass,
                    u,
                    head - 0.21,
                    proj,
                    width + 0.67,
                    0.43,
                    depth + 0.82
                );
                box(
                    surface.marble,
                    u,
                    head + 0.22,
                    proj,
                    width + 1.13,
                    0.72,
                    depth + 1.13
                );
                box(
                    surface.slate,
                    u,
                    head + 0.92,
                    proj,
                    width - 1.02,
                    0.19,
                    depth - 1.05
                );
                const v = proj + depth * 0.5;
                for (const sign of [-1, 1]) {
                    box(
                        surface.jamb,
                        u + sign * width * 0.39,
                        10.4,
                        v,
                        0.83,
                        rise - 10.9,
                        1.08
                    );
                    box(
                        surface.recess,
                        u + sign * width * 0.162,
                        rise - 13.6,
                        v,
                        1.06,
                        7.62,
                        0.56
                    );
                }
                if (k === 1) {
                    box(
                        surface.marble,
                        u,
                        head + 1.04,
                        proj,
                        width - 1.48,
                        4.24,
                        depth - 6.2
                    );
                    box(
                        surface.gold,
                        u,
                        head + 5.23,
                        proj,
                        width - 1.22,
                        0.39,
                        depth - 6.11
                    );
                    box(
                        surface.roof,
                        u,
                        head + 5.61,
                        proj,
                        width - 2.94,
                        0.23,
                        depth - 8.09
                    );
                    for (let j = 0; j < 3; j++)
                        box(
                            surface.jamb,
                            u,
                            head + 5.81,
                            proj + (j - 1) * 5.9,
                            width - 3,
                            0.44,
                            2.2
                        );
                }
                occlude(u, proj, width, depth, head + (k === 1 ? 6 : 1));
                outer += width + 0.61;
            }
        }
    }
    function walls() {
        // Separate curtain-wall runs stop on either side of each through gate.
        const segments = 96,
            span = 2 * RADIUS * Math.tan(PI / segments);
        around(segments, RADIUS, (i) => {
            const gateIndex = i % 24 === 0;
            const flanking = i % 24 === 23 || i % 24 === 1;
            if (gateIndex) {
                gate(i === 0);
                return;
            }
            const length = span + (flanking ? -9 : 0.7);
            const delta = flanking ? (i % 24 === 1 ? 4.8 : -4.8) : 0;
            box(surface.stone, delta, -6, 0, length, 48, 15);
            occlude(delta, 0, length, 15, 42);
            box(surface.stone, delta, -6, 0, length, 16, 19);
            box(surface.recess, delta, 36, 0, length, 2, 16);
            box(surface.stone, delta, 38, 0, length + 1, 4.6, 18);
            box(surface.brass, delta, 42.6, 0, length + 1, 0.68, 18.5);
            for (const side of [-1, 1]) {
                box(surface.stone, delta, 43, side * 7.6, length, 2, 2.8);
                for (let k = -3; k <= 3; k++) {
                    box(
                        surface.stone,
                        delta + (length * k) / 7,
                        45,
                        side * 7.65,
                        4,
                        2.8,
                        3
                    );
                    box(
                        surface.stone,
                        delta + (length * k) / 7,
                        11,
                        side * 7.65,
                        1.76,
                        24,
                        1.44
                    );
                }
            }
            if (i % 3 === 0 || flanking) {
                const w = i % 6 === 0 ? 31 : 19,
                    h = i % 6 === 0 ? 64 : 53;
                box(surface.stone, 0, -6, 0, w, h + 6, 26);
                occlude(0, 0, w, 26, h);
                box(surface.brass, 0, h - 0.66, 0, w + 2, 1.25, 28);
                box(surface.stone, 0, h + 0.55, 0, w + 3, 1.5, 29);
                box(surface.roof, 0, h + 2, 0, w - 3, 0.3, 23);
                for (let sign of [-1, 1]) {
                    box(
                        surface.stone,
                        sign * w * 0.4,
                        -4,
                        13,
                        w * 0.26,
                        h + 7,
                        7
                    );
                    box(
                        surface.recess,
                        sign * w * 0.18,
                        h - 12,
                        13,
                        1.65,
                        7,
                        1
                    );
                }
                const guard = i % 6 === 0;
                if (!flanking) buttresses(w, h, guard, i);
                for (const sign of [-1, 1]) {
                    box(
                        surface.marble,
                        sign * w * 0.39,
                        -4,
                        -13.8,
                        w * 0.21,
                        h + 6,
                        4.7
                    );
                    box(
                        surface.brass,
                        sign * w * 0.39,
                        h - 2.2,
                        -13.8,
                        w * 0.23,
                        1.26,
                        5.02
                    );
                }
                if (guard) {
                    pennant(0, 19, 13.8, 7, 25);
                    place(0, -13.7, PI, () => pennant(0, 16, 0, 7, 30));
                    for (const side of [-1, 1])
                        relief(
                            "lancet",
                            side * w * 0.4,
                            12,
                            16.67,
                            6,
                            42,
                            2.66
                        );
                } else {
                    relief("lancet", 0, 11, -13.38, 6, 33, 3, PI);
                    box(surface.brass, 0, h - 15, 13.44, 10.32, 0.5, 1.23);
                    relief("rosette", 0, h - 26, 13.36, 8.6, 8.6, 7.56);
                }
            }
        });
    }

    return { pennant, walls };
}
