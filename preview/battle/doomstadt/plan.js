// One scene unit is a nominal metre. +Z leads from the palace to the south gate.
// The worker sends *instances*, never a copy of a mesh for every bay or house.
export const RADIUS = 920;
export const HEIGHT = 410;
export const BODY = 116;
export const DECK = 36;
export const surface = {
    stone: 0,
    house: 1,
    palace: 2,
    brass: 3,
    bronze: 4,
    recess: 5,
    roof: 6,
    slate: 7,
    grass: 8,
    water: 9,
    walk: 10,
    fabric: 11,
    gold: 12,
    leaf: 13,
    iron: 14,
    lamp: 15,
    stair: 16,
    bark: 17,
    bloom: 18,
    seal: 19,
};
const { sin, cos, PI, sqrt } = Math;
const tau = 2 * PI;

export function randomStream(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

export function plan() {
    const random = randomStream(191915);
    const detail = randomStream(3107);
    const range = (lo, hi) => lo + (hi - lo) * random();
    const pick = (list) => list[Math.floor(random() * list.length)];
    const batches = Object.create(null),
        solids = [],
        trees = [];
    let x0 = 0,
        z0 = 0,
        heading = 0,
        c = 1,
        s = 0;
    const counts = { gates: 0, homes: 0, precincts: 0, domes: 0, trees: 0 };
    // Local building coordinates keep roads, courts and their decoration aligned.
    function place(x, z, angle, build) {
        const ox = x0,
            oz = z0,
            a = heading,
            co = c,
            si = s;
        x0 += c * x + s * z;
        z0 += c * z - s * x;
        heading += angle;
        c = cos(heading);
        s = sin(heading);
        build();
        x0 = ox;
        z0 = oz;
        heading = a;
        c = co;
        s = si;
    }
    function around(n, distance, fn, start = 0) {
        for (let i = 0; i < n; i++) {
            const a = start + (tau * i) / n;
            place(distance * sin(a), distance * cos(a), a, () => fn(i));
        }
    }
    function part(shape, mat, x, y, z, w, h, d, yaw = 0, variant = random()) {
        (batches[shape] ??= []).push(
            x0 + c * x + s * z,
            y + h / 2,
            z0 + c * z - s * x,
            heading + yaw,
            w,
            h,
            d,
            mat + variant * 0.95
        );
    }
    const box = (...a) => part("block", ...a);
    const round = (mat, x, y, z, r, h) =>
        part("drum", mat, x, y, z, 2 * r, h, 2 * r);
    const occlude = (x, z, w, d, top) =>
        solids.push(
            x0 + c * x + s * z,
            z0 + c * z - s * x,
            w / 2,
            d / 2,
            c,
            s,
            top
        );
    function tree(x, z, h, kind = 0, y = 0) {
        const width =
            h * (kind === 1 ? 0.79 : kind === 2 ? 1.05 : range(0.88, 1.23));
        const wx = x0 + c * x + s * z,
            wz = z0 + c * z - s * x;
        trees.push(wx, y, wz, h, width, kind, random(), random());
        if (h > 6)
            occlude(
                x,
                z,
                kind === 2 ? h * 0.16 : width * 0.61,
                kind === 2 ? h * 0.16 : width * 0.61,
                y + h * 0.76
            );
        counts.trees++;
    }
    // Each arcade bay is a continuous vault pierced through its full depth.
    function arcade(x, y, z, span, h, depth, bays, angle = 0) {
        place(x, z, angle, () => {
            const width = span / bays;
            for (let i = 0; i < bays; i++) {
                const u = (i - (bays - 1) * 0.5) * width;
                part("arch", surface.stone, u, y, 0, width, h, depth);
                box(
                    surface.stone,
                    u - width * 0.5,
                    y,
                    0,
                    width * 0.27,
                    h * 0.105,
                    depth + 0.7
                );
                box(
                    surface.brass,
                    u - width * 0.5,
                    y + h * 0.61,
                    0,
                    width * 0.23,
                    h * 0.033,
                    depth + 0.32
                );
            }
            box(
                surface.stone,
                0,
                y + h - 0.05,
                0,
                span + 0.6,
                0.9,
                depth + 1.2
            );
            box(surface.brass, 0, y + h + 0.8, 0, span + 1, 0.28, depth + 1.5);
        });
    }
    function hall(x, z, r, rot = 0) {
        counts.domes++;
        place(x, z, rot, () => {
            const w = r * 2.55,
                e = r * 0.68;
            box(surface.stone, 0, 0, 0, w + 6, 3, w + 6);
            box(surface.house, 0, 3, 0, w - 5, e, w - 5);
            around(4, w / 2, () => arcade(0, 3, 0, w + 1, e + 1, 2.6, 7));
            box(surface.stone, 0, e + 5, 0, w + 4, 1.65, w + 4);
            box(surface.roof, 0, e + 6.6, 0, w + 2, 1, w + 2);
            round(surface.recess, 0, e + 7, 0, r * 1.04, 5);
            round(surface.brass, 0, e + 7, 0, r * 1.12, 1);
            around(28, r * 1.03, () =>
                box(surface.stone, 0, e + 7, 0, 1.5, 5, 1.5)
            );
            round(surface.stone, 0, e + 11, 0, r * 1.1, 1.4);
            round(surface.brass, 0, e + 12.4, 0, r * 1.08, 0.75);
            part("dome", surface.bronze, 0, e + 13, 0, 2 * r, r * 0.68, 2 * r);
            round(surface.gold, 0, e + 12 + r * 0.68, 0, r * 0.11, 2.8);
            occlude(0, 0, w, w, e + 7);
            occlude(0, 0, 1.65 * r, 1.65 * r, 1.3 * r + 12);
        });
    }

    // The large monolith and all four landings share a single stepped podium.
    function stairway(x, y, z, w, rise, run, n, balustrade = true) {
        for (let i = 0; i < n; i++) {
            box(
                surface.stair,
                x,
                y,
                z - ((i + 0.5) * run) / n,
                w,
                ((i + 1) * rise) / n,
                run / n + 0.04
            );
        }
        if (balustrade)
            for (const side of [-1, 1]) {
                for (let i = 0; i < 6; i++) {
                    const u = x + side * (w / 2 + 1.1);
                    box(
                        surface.stone,
                        u,
                        y,
                        z - ((i + 0.5) * run) / 6,
                        2.8,
                        (rise * (i + 1)) / 6 + 1.4,
                        run / 6 + 0.04
                    );
                    box(
                        surface.brass,
                        u,
                        y + (rise * (i + 1)) / 6 + 1.4,
                        z - ((i + 0.5) * run) / 6,
                        2.65,
                        0.26,
                        run / 6
                    );
                }
            }
    }
    function pool(x, z, w, d, y = 0) {
        box(surface.brass, x, y, z, w + 1.2, 0.56, d + 1.2);
        box(surface.recess, x, y + 0.55, z, w, 0.23, d);
        box(surface.water, x, y + 0.79, z, w - 0.82, 0.09, d - 0.82);
    }
    function memorial(x, z) {
        place(x, z, 0, () => {
            for (let i = 0; i < 4; i++)
                box(
                    surface.stone,
                    0,
                    i * 0.55,
                    0,
                    14 - i * 2,
                    0.58,
                    14 - i * 2
                );
            box(surface.bronze, 0, 2.2, 0, 5.8, 6, 5.8);
            box(surface.brass, 0, 8, 0, 7, 0.55, 7);
            part("jewel", surface.gold, 0, 8.55, 0, 5.6, 10.8, 5.6);
        });
    }
    function citadel() {
        for (let i = 0; i < 3; i++) {
            const radius = 166 - i * 18,
                y = i * 10;
            round(surface.stone, 0, y, 0, radius, 9.5);
            round(surface.brass, 0, y + 9.4, 0, radius + 1.2, 0.7);
            round(surface.walk, 0, y + 10, 0, radius + 0.7, 0.68);
            occlude(0, 0, 1.64 * radius, 1.64 * radius, y + 10);
        }
        round(surface.stone, 0, 30, 0, 122, 6);
        round(surface.brass, 0, 35.39, 0, 122.5, 0.56);
        round(surface.walk, 0, 35.9, 0, 121.8, 0.12);
        // Arcaded galleries wrap the three lower decks between the landings.
        for (let i = 0; i < 3; i++) {
            const radius = 166 - i * 18,
                y = i * 10;
            around(96, radius + 3.5, (j) => {
                const angle = ((j % 24) * tau) / 96;
                if (
                    Math.min(Math.abs(sin(angle)), Math.abs(cos(angle))) *
                        radius <
                    53
                )
                    return;
                const width = radius * 0.0658;
                part("arch", surface.stone, 0, y + 0.52, 0, width, 8.75, 4.2);
                box(surface.brass, 0, y + 9.24, 0, width + 0.14, 0.58, 5.1);
                box(surface.stone, 0, y + 9.81, -1.0, width + 0.35, 0.74, 7.41);
                box(
                    surface.recess,
                    0,
                    y + 0.62,
                    -2.03,
                    width * 0.96,
                    8.41,
                    0.94
                );
                box(
                    surface.stone,
                    -width * 0.5,
                    y + 1,
                    0,
                    width * 0.23,
                    0.66,
                    5
                );
                box(
                    surface.brass,
                    -width * 0.5,
                    y + 4.74,
                    0,
                    width * 0.23,
                    0.36,
                    4.61
                );
            });
        }
        around(4, 0, () => {
            for (let i = 0; i < 3; i++) {
                box(
                    surface.stone,
                    0,
                    0,
                    142.5 - 18 * i,
                    96,
                    10 * (i + 1) + 0.68,
                    72
                );
                stairway(0, 10 * i, 197 - 18 * i, 55 - i * 4, 10.75, 18.52, 24);
                for (const side of [-1, 1]) {
                    box(
                        surface.stone,
                        side * 38,
                        10 * i,
                        181 - 18 * i,
                        14,
                        10.7,
                        14
                    );
                    box(
                        surface.stone,
                        side * 38,
                        10 * i + 9.14,
                        181 - 18 * i,
                        14.6,
                        1.25,
                        14.6
                    );
                    box(
                        surface.brass,
                        side * 38,
                        10 * i + 9,
                        181 - 18 * i,
                        14.37,
                        0.33,
                        14.37
                    );
                    box(
                        surface.leaf,
                        side * 38,
                        10 * i + 10.68,
                        181 - 18 * i,
                        10,
                        1.42,
                        10
                    );
                    tree(side * 38, 182 - 18 * i, 17, 2, 10 * (i + 1) + 0.7);
                }
            }
            stairway(0, 30.72, 143, 40, 5.31, 20.9, 15);
            box(surface.recess, 0, DECK, 85, 28, 23, 28);
            for (const side of [-1, 1]) {
                box(surface.stone, side * 14.82, DECK, 85.9, 2.4, 23, 33.4);
                box(
                    surface.brass,
                    side * 15.9,
                    DECK + 19.3,
                    86.5,
                    0.32,
                    1.64,
                    32
                );
                for (let k = 0; k < 4; k++) {
                    box(
                        surface.stone,
                        side * 16.1,
                        DECK,
                        79 + k * 6,
                        1.47,
                        20,
                        1.61
                    );
                }
            }
            for (let door = -1; door <= 1; door++) {
                const x = door * 10.67;
                box(surface.bronze, x, DECK, 99.2, 6.9, 14, 0.9);
                box(surface.gold, x, DECK, 99.7, 0.11, 14, 0.22);
                part(
                    "lozenge",
                    surface.brass,
                    x,
                    DECK + 4.2,
                    99.71,
                    3.7,
                    5.6,
                    0.6
                );
                part(
                    "lozenge",
                    surface.recess,
                    x,
                    DECK + 4.7,
                    100.14,
                    2.83,
                    4.5,
                    0.5
                );
            }
            box(surface.stone, 0, DECK + 22.85, 87, 35, 2.1, 38);
            box(surface.brass, 0, DECK + 24.91, 87, 35.8, 0.6, 38.8);
            box(surface.stone, 0, DECK + 25.48, 87, 34.5, 0.73, 37.2);
            for (let i = -8; i <= 8; i++)
                box(surface.gold, 2 * i, DECK + 23.1, 106, 0.55, 1.56, 0.32);
            for (const side of [-1, 1])
                for (let k = 0; k < 3; k++) {
                    const x = side * (18 + k * 5);
                    part(
                        "arch",
                        surface.stone,
                        x,
                        DECK,
                        88 - k * 2,
                        5,
                        14.2,
                        9
                    );
                    box(surface.recess, x, DECK, 83 - k * 2, 4.6, 13.4, 1.5);
                }
            arcade(0, DECK, 103, 32, 22, 4, 3);
            for (const side of [-1, 1]) {
                pool(side * 25, 112, 4, 18, DECK);
                part("pillar", surface.stone, side * 23, DECK, 99, 3, 30, 3);
                box(surface.gold, side * 23, DECK + 28, 99, 3.4, 2.4, 3.4);
            }
        });

        part("tower", surface.palace, 0, DECK, 0, BODY, HEIGHT - DECK, BODY);
        occlude(0, 0, BODY * 0.91, BODY * 0.91, HEIGHT);
        around(16, 0, (i) => {
            const a = (i * tau) / 16;
            const scale =
                (Math.abs(sin(a)) ** 3 + Math.abs(cos(a)) ** 3) ** (-1 / 3);
            if (i % 4) part("root", surface.palace, 0, DECK, 0, 1, 1, scale);
        });
        // Gilded channels follow the taper all the way down into the entry.
        part("inlay", surface.recess, 0, DECK, 0, 17, 1, 1);
        for (const side of [-1, 1]) {
            part("fillet", surface.gold, side * 7.2, DECK, 0, 2.4, 1, 1);
            part("fillet", surface.brass, side * 4.8, DECK, 0, 0.64, 1, 1);
        }
        part("fillet", surface.brass, 0, DECK, 0, 1.4, 1, 1);
        const level = 343;
        for (const [i, w, h, d, m] of [
            [0, 37, 68, 8, surface.brass],
            [1, 32, 60, 8, surface.gold],
            [2, 27, 53, 8, surface.recess],
            [3, 23, 47, 7, surface.gold],
        ]) {
            part("lozenge", m, 0, level - h * 0.5, 58 + i * 2.4, w, h, d);
        }
        part("lozenge", surface.bronze, 0, level - 19.8, 67.6, 19, 39.6, 4);
        part("raySeal", surface.gold, 0, level - 18.8, 70.1, 19, 37.6, 2.1);
        part("ring", surface.gold, 0, level - 6.8, 71.1, 13.6, 13.6, 1.5);
        part("ring", surface.brass, 0, level - 5.65, 71.3, 11.3, 11.3, 1.7);
        part("jewel", surface.seal, 0, level - 5.5, 72.1, 9.6, 11, 7.3);
        part("crown", surface.brass, 0, HEIGHT - 1.93, 0, 1, 2.08, 1);
        for (let k = 0; k < 8; k++) {
            const angle = (k * tau) / 8;
            part(
                "jewel",
                surface.seal,
                sin(angle) * 7.2,
                level - 1.8 + cos(angle) * 10.2,
                70.45,
                1.85,
                3.6,
                2.38
            );
        }
        round(surface.brass, 0, HEIGHT - 0.65, 0, 50, 1.2);
        round(surface.roof, 0, HEIGHT + 0.54, 0, 48.5, 0.6);
        round(surface.stone, 0, HEIGHT + 1.1, 0, 42, 0.42);
        round(surface.brass, 0, HEIGHT + 1.5, 0, 19, 0.3);
        round(surface.slate, 0, HEIGHT + 1.77, 0, 17.9, 0.32);
        around(16, 34, () =>
            box(surface.brass, 0, HEIGHT + 1.55, 0, 0.8, 0.2, 28)
        );
    }
    function gardens() {
        box(surface.walk, 0, -0.65, 0, 610, 0.68, 610);
        for (const i of [-1, 1]) {
            for (const j of [-1, 1]) {
                hall(i * 226, j * 227, 29, j < 0 ? 0 : PI);
                place(i * 122, j * 233, j < 0 ? PI : 0, () => {
                    box(surface.grass, 0, 0, 0, 116, 0.64, 83);
                    for (const side of [-1, 1]) {
                        box(surface.walk, 0, 0.6, side * 34, 110, 0.28, 5.5);
                        box(surface.walk, side * 48, 0.6, 0, 5.5, 0.28, 64);
                        box(surface.leaf, 0, 0.7, side * 28, 89, 1.9, 2.2);
                        box(surface.leaf, side * 43, 0.7, 0, 2.2, 1.9, 57);
                        for (let k = -3; k <= 3; k++)
                            tree(k * 15.5, side * 38, range(12, 19), 2, 0.7);
                        for (let k = -2; k <= 2; k++)
                            tree(
                                side * 53,
                                k * 13,
                                range(9, 14),
                                pick([0, 3]),
                                0.7
                            );
                    }
                    pool(0, 0, 72, 38, 0.64);
                    if (j < 0) memorial(0, 0);
                    else {
                        round(surface.stone, 0, 1, 0, 11, 2);
                        round(surface.brass, 0, 3, 0, 9, 1.1);
                        part("jewel", surface.seal, 0, 4, 0, 5, 9, 5);
                    }
                });
                arcade(i * 150, 0, j * 292, 197, 15, 9, 19);
                arcade(i * 290, 0, j * 151, 198, 15, 9, 19, PI / 2);
                place(i * 229, j * 118, 0, () => {
                    box(surface.grass, 0, 0, 0, 82, 1, 118);
                    for (let k = 0; k < 5; k++) {
                        box(surface.leaf, 0, 1, k * 21 - 42, 71, 2, 5);
                        for (let l = -2; l <= 2; l++)
                            tree(
                                l * 14,
                                k * 21 - 42,
                                range(10, 22),
                                pick([0, 1, 3]),
                                2
                            );
                    }
                });
            }
        }
        // Traces of the World Tree in the rear sanctuary.
        round(surface.stone, 0, 0, -238, 37, 1.2);
        round(surface.brass, 0, 1.2, -238, 33, 1.1);
        round(surface.grass, 0, 2.3, -238, 31, 1.1);
        part("trunk", surface.bark, 0, 3.4, -238, 1, 1, 1);
        for (let i = 0; i < 38; i++) {
            const a = i * 2.4,
                r = 35 * sqrt((i + 0.5) / 38);
            tree(
                sin(a) * r,
                cos(a) * r - 238,
                range(17, 29),
                3,
                51 - r * 0.53 + range(-4, 4)
            );
        }
        around(4, 0, (index) => {
            const front = !index;
            const start = index === 2 ? 303 : 198;
            const end = RADIUS + 76,
                length = end - start;
            const width = front ? 44 : 29;
            box(surface.walk, 0, -0.21, (start + end) / 2, width, 0.4, length);
            for (const direction of [-1, 1]) {
                for (const line of [width / 2 - 1.2, width / 2 - 3.6]) {
                    box(
                        surface.brass,
                        line * direction,
                        0.19,
                        (start + end) / 2,
                        0.46,
                        0.056,
                        length
                    );
                }
                if (index !== 2)
                    for (let t = 0; t < 2; t++)
                        pool(direction * 34, 242 + t * 33, 9, 27);
            }
            for (let k = 0; k < 7; k++) {
                const z = 311 + k * 81;
                if (front) {
                    round(surface.brass, 0, 0.2, z, 8, 0.12);
                    round(surface.walk, 0, 0.31, z, 7, 0.1);
                    box(surface.brass, 0, 0.4, z, 6.6, 0.14, 6.6, PI / 4);
                }
                for (const direction of [-1, 1]) {
                    const offset = front ? 36 : 22;
                    if (front || k % 2 === 0)
                        pool(direction * offset, z + 34, front ? 14 : 8, 63);
                    else
                        box(
                            surface.grass,
                            direction * offset,
                            0,
                            z + 34,
                            9,
                            0.6,
                            64
                        );
                    box(
                        surface.leaf,
                        direction * (offset + 10),
                        0,
                        z + 34,
                        3.6,
                        2.1,
                        62
                    );
                    for (let t = 0; t < 5; t++) {
                        tree(
                            direction * (offset + 11),
                            z + t * 13 + 6,
                            range(16, 23),
                            2
                        );
                        if (front)
                            tree(
                                direction * 25,
                                z + t * 13 + 6,
                                range(10, 16),
                                2
                            );
                    }
                    box(
                        surface.stone,
                        direction * (width * 0.5 + 2),
                        0,
                        z,
                        3,
                        4.5,
                        3
                    );
                    box(
                        surface.gold,
                        direction * (width * 0.5 + 2),
                        4.5,
                        z,
                        3.3,
                        0.5,
                        3.3
                    );
                    box(
                        surface.lamp,
                        direction * (width * 0.5 + 2),
                        5,
                        z,
                        1.5,
                        3,
                        1.5
                    );
                }
            }
        });
    }
    function residence(x, z, w, d, base, storeys, style) {
        counts.homes++;
        const h = storeys * 4.5;
        const top = base + h;
        part("block", surface.house, x, base, z, w, h, d, 0, style);
        occlude(x, z, w, d, top);
        box(surface.stone, x, top - 0.48, z, w + 1.3, 0.81, d + 1.3);
        box(surface.roof, x, top + 0.33, z, w - 0.95, 0.14, d - 0.95);
        // Cornices, reliefs and loggias are secondary details. Keep the street
        // plan stable when changing their density.
        const trim = (mat, x, y, z, w, h, d, yaw = 0) =>
            part("block", mat, x, y, z, w, h, d, yaw, detail());
        if (detail() < 0.64) {
            trim(
                detail() < 0.64 ? surface.bronze : surface.slate,
                x,
                top - 1.06,
                z,
                w + 0.47,
                0.54,
                d + 0.47
            );
            if (storeys > 2)
                trim(
                    surface.stone,
                    x,
                    base + 4.21,
                    z,
                    w + 0.94,
                    0.47,
                    d + 0.94
                );
        }
        const columns = detail();
        if (columns < 0.32 && storeys >= 2) {
            for (const side of [-1, 1])
                for (const end of [-1, 1]) {
                    trim(
                        surface.stone,
                        x + side * (w * 0.5 - 0.56),
                        base,
                        z + end * (d * 0.5 - 0.56),
                        1.66,
                        h - 0.56,
                        1.66
                    );
                }
        } else if (columns < 0.44 && w > 21) {
            const sign = detail() > 0.5 ? 1 : -1;
            const span = w * 0.8;
            for (let k = 0; k < 4; k++) {
                part(
                    "arch",
                    surface.stone,
                    x + (k - 1.5) * span * 0.25,
                    base,
                    z + sign * (d / 2 + 1.35),
                    span * 0.25,
                    5.3,
                    1.3,
                    0,
                    detail()
                );
            }
            trim(
                surface.stone,
                x,
                base + 5.22,
                z + sign * (d / 2 + 0.98),
                span + 0.7,
                0.62,
                3.1
            );
            trim(
                surface.brass,
                x,
                base + 5.78,
                z + sign * (d / 2 + 0.98),
                span + 0.5,
                0.26,
                3
            );
        }
        // Small overhangs, roof wells and a varied upper floor.
        if (random() < 0.56) {
            for (const sign of [-1, 1]) {
                box(
                    surface.stone,
                    x,
                    top + 0.33,
                    z + (sign * (d - 0.35)) / 2,
                    w,
                    0.86,
                    0.52
                );
                box(
                    surface.stone,
                    x + (sign * (w - 0.35)) / 2,
                    top + 0.33,
                    z,
                    0.52,
                    0.86,
                    d
                );
            }
        }
        const type = random();
        if (type < 0.4 && Math.min(w, d) > 11) {
            const a = w * range(0.4, 0.7),
                b = d * range(0.38, 0.68);
            const offX = x + (w - a) * range(-0.38, 0.38);
            const offZ = z + (d - b) * range(-0.38, 0.38);
            const rise = pick([4.5, 4.5, 9]);
            part(
                "block",
                surface.house,
                offX,
                top + 0.45,
                offZ,
                a,
                rise,
                b,
                0,
                style
            );
            occlude(offX, offZ, a, b, top + rise + 0.45);
            box(
                surface.stone,
                offX,
                top + rise + 0.45,
                offZ,
                a + 0.6,
                0.57,
                b + 0.6
            );
            box(
                surface.slate,
                offX,
                top + rise + 1.02,
                offZ,
                a - 1.2,
                0.14,
                b - 1.2
            );
        } else if (type < 0.65) {
            const mat = pick([surface.stone, surface.slate, surface.brass]);
            for (let k = 0; k < 3; k++) {
                box(
                    mat,
                    x + w * (k - 1) * 0.175,
                    top + 0.47,
                    z,
                    d > 12 ? 2 : 1.7,
                    range(0.48, 1.6),
                    d * 0.38
                );
            }
        } else if (type < 0.81 && Math.min(w, d) > 11) {
            const xx = w * 0.62,
                zz = d * 0.48;
            trim(surface.grass, x, top + 0.48, z, w * 0.78, 0.54, d * 0.78);
            for (const k of [-1, 1]) {
                for (const sign of [-1, 1])
                    trim(
                        surface.stone,
                        x + (sign * xx) / 2,
                        top + 0.5,
                        z + (k * zz) / 2,
                        0.76,
                        4,
                        0.76
                    );
                trim(
                    surface.bronze,
                    x,
                    top + 4.47,
                    z + (k * zz) / 2,
                    xx + 1.37,
                    0.38,
                    0.74
                );
            }
            for (let k = -3; k <= 3; k++)
                trim(
                    surface.stone,
                    x + k * xx * 0.17,
                    top + 4.78,
                    z,
                    xx * 0.125,
                    0.33,
                    zz + 1.35
                );
            trim(
                surface.leaf,
                x,
                top + 1,
                z + zz * 0.69,
                xx * 1.08,
                1.15,
                1.63
            );
        } else if (type > 0.88) {
            box(surface.grass, x, top + 0.45, z, w * 0.8, 0.65, d * 0.8);
            tree(x, z, range(5, 8), 3, top + 1.1);
        }
    }
    function precinct(w, d) {
        counts.precincts++;
        const scale = pick([2, 2, 3, 3, 3, 4, 4, 5]);
        const style = random();
        const edgeX = w * range(0.18, 0.28),
            edgeZ = d * range(0.17, 0.28);
        const isGarden = random() < 0.16;
        const height = () => Math.max(1, scale + pick([-1, 0, 0, 0, 1, 2]));
        const under = 0.38;
        box(surface.walk, 0, -0.1, 0, w + 3, 0.48, d + 3);
        box(
            surface.grass,
            0,
            under,
            0,
            w - edgeX * 1.76,
            0.32,
            d - edgeZ * 1.76
        );
        for (const side of [-1, 1]) {
            const u = (w - edgeX) * 0.5;
            if (!isGarden || side < 0) {
                const split = random() < 0.58;
                const cut = d * range(0.29, 0.61);
                residence(
                    side * u,
                    (split ? cut - d : 0) * 0.5,
                    edgeX,
                    split ? cut - 1 : d,
                    under,
                    height(),
                    style
                );
                if (split)
                    residence(
                        side * u,
                        cut * 0.5,
                        edgeX - 1.25,
                        d - cut - 1,
                        under,
                        height(),
                        style
                    );
            } else {
                arcade(u, under, 0, d, 10, 4, Math.round(d / 9), PI / 2);
            }
            const gap = w - 2 * edgeX;
            if (side < 0 || random() < 0.67) {
                const len = gap * (side < 0 ? 0.985 : 0.76);
                residence(
                    (gap - len) * range(-0.41, 0.41),
                    side * (d - edgeZ) * 0.5,
                    len,
                    edgeZ,
                    under,
                    height(),
                    style
                );
            } else {
                for (let j = -1; j <= 1; j++)
                    tree(
                        j * gap * 0.32,
                        side * (d - edgeZ) * 0.5,
                        range(10, 17),
                        pick([1, 2])
                    );
            }
        }
        if (isGarden) {
            pool(0, 0, (w - 2 * edgeX) * 0.53, (d - 2 * edgeZ) * 0.63, 0.8);
        } else if (random() < 0.35) {
            const width = Math.min(w - 2 * edgeX, d - 2 * edgeZ) * 0.5;
            round(surface.stone, 0, 0.6, 0, width * 0.5, 6);
            part("dome", surface.bronze, 0, 6.55, 0, width, range(4, 9), width);
        }
        for (let k = 0; k < 8; k++) {
            const x = (random() - 0.5) * (w - 2 * edgeX - 6);
            const z = (random() - 0.5) * (d - 2 * edgeZ - 6);
            if (
                Math.abs(x) > (w - 2 * edgeX) * 0.25 ||
                Math.abs(z) > (d - 2 * edgeZ) * 0.25
            )
                tree(x, z, range(8, 20), pick([0, 0, 1, 2, 3]), 0.7);
        }
    }
    function streets() {
        // Stagger the four sets of cross streets and split at different
        // frontages. Leave the central cruciform and all gate sightlines open.
        around(4, 0, (q) => {
            let z = q === 3 ? 60 : 42;
            while (z < 820) {
                const depth =
                    z < 305
                        ? (310 - z) / Math.ceil((310 - z) / 118)
                        : Math.min(range(76, 137), 852 - z);
                const back = z + depth;
                const limit = sqrt(Math.max(0, 856 ** 2 - back ** 2));
                let left = z < 305 ? 310 : q === 0 ? 60 : 42;
                const cross = Math.max(0, limit - left);
                const n = Math.max(0, Math.round(cross / range(91, 127)));
                for (let i = 0; i < n; i++) {
                    const span =
                        ((limit - left) / (n - i)) *
                        (i === n - 1 ? 1 : range(0.85, 1.13));
                    const angle = range(-0.054, 0.054);
                    const gap =
                        range(10, 16) + Math.abs(angle) * Math.max(depth, span);
                    const w = span - gap,
                        d = depth - gap;
                    place(left + span * 0.5, z + depth * 0.5, angle, () => {
                        if (Math.min(w, d) > 65 && random() < 0.086) {
                            hall(0, 0, Math.min(w, d) * 0.255);
                            for (const side of [-1, 1])
                                for (let i = -2; i <= 2; i++)
                                    tree(
                                        side * w * 0.44,
                                        i * d * 0.177,
                                        range(12, 20),
                                        2
                                    );
                        } else if (Math.min(w, d) > 36) precinct(w, d);
                        else if (Math.min(w, d) > 8)
                            residence(0, 0, w, d, 0, 3, random());
                        for (let t = 0; t < 5; t++) {
                            if (random() < 0.6)
                                tree(
                                    (t - 2) * span * 0.19,
                                    depth * 0.5 - 4,
                                    range(10, 16),
                                    pick([0, 2, 3])
                                );
                        }
                    });
                    left += span;
                }
                // The slivers between rectilinear streets and the curved
                // battlements make good sites for walled gardens and villas.
                for (let k = 0; k < Math.floor(depth / 28); k++) {
                    const v = z + 15 + k * 28;
                    const edge = sqrt(Math.max(0, 858 ** 2 - (v + 13) ** 2));
                    const remain = edge - left;
                    if (remain > 34) {
                        const count = Math.ceil(remain / 54);
                        for (let j = 0; j < count; j++) {
                            const w = remain / count;
                            residence(
                                left + (j + 0.5) * w,
                                v,
                                w - 9,
                                range(15, 22),
                                0,
                                pick([2, 3, 4]),
                                random()
                            );
                        }
                    }
                    if (remain > 10)
                        tree(edge - 3, v, range(14, 24), pick([0, 1]));
                }
                z = back;
            }
        });
        around(132, 877, (i) => {
            if (i % 33 === 0) return;
            for (let k = 0; k < 9; k++)
                tree(
                    range(-19, 19),
                    range(-10, 12),
                    range(8, 22),
                    pick([0, 0, 1, 1, 2, 3])
                );
        });
    }

    function pennant(x, y, z, w, h) {
        box(surface.fabric, x, y, z, w, h, 0.6);
        box(surface.gold, x, y + h, z, w + 1, 0.68, 1);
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
            for (let i = -5; i <= 5; i++) {
                box(
                    surface.recess,
                    i * w * 0.073,
                    height * 0.858,
                    sign * 19.7,
                    1.68,
                    height * 0.062,
                    2.13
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
                place(offset, sign * 23, sign < 0 ? PI : 0, () => {
                    pennant(0, height * 0.29, 0.6, 7, height * 0.51);
                    for (const d of [-1, 1])
                        box(surface.stone, d * 9, -4, 1, 3, height + 6, 3.5);
                });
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
                if (i % 6 === 0) pennant(0, 19, 13.8, 7, 25);
            }
        });
    }
    citadel();
    gardens();
    streets();
    walls();
    return {
        batches: Object.fromEntries(
            Object.entries(batches).map(([key, values]) => [
                key,
                new Float32Array(values),
            ])
        ),
        trees: new Float32Array(trees),
        solids: new Float32Array(solids),
        counts,
    };
}
