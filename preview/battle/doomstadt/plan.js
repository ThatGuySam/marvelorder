import { worldTree } from "./arbor.js";
import { buildArena } from "./arena.js";
import { ornament } from "./quarters.js";
import { marketSquare } from "./market.js";
import { ARENA, MARKET, DECK, HEIGHT, RADIUS } from "./dimensions.js";
export { DECK, HEIGHT, RADIUS, BODY } from "./dimensions.js";

// The worker sends instances, never a copy of a mesh for every bay or house.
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
    marble: 20,
    amber: 21,
    jamb: 22,
    emerald: 23,
    sand: 24,
    tile: 25,
    copper: 26,
    glass: 27,
    awning: 28,
    shingle: 29,
    ribbed: 30,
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
    let random = randomStream(191915),
        wood;
    let detail;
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
    const counts = {
        arenas: 0,
        squares: 0,
        gates: 0,
        homes: 0,
        precincts: 0,
        domes: 0,
        trees: 0,
    };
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
    const { pitched, streetFront, rotunda } = ornament(
        { place, part, occlude, around },
        surface,
        randomStream(102634)
    );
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
            const corner = counts.domes <= 4;
            const tall = !corner && counts.domes % 3 === 2;
            const cap =
                corner || tall
                    ? surface.ribbed
                    : counts.domes % 3
                      ? surface.copper
                      : surface.bronze;
            const rise =
                r *
                (corner ? 0.65 : tall ? 0.93 : counts.domes % 3 ? 0.58 : 0.47);
            part("dome", cap, 0, e + 13, 0, 2 * r, rise, 2 * r);
            round(surface.gold, 0, e + 12 + rise, 0, r * 0.11, 2.8);
            rotunda(w, r, e, rise, tall, corner);
            occlude(0, 0, w, w, e + 7);
            occlude(0, 0, 1.65 * r, 1.65 * r, e + 12 + rise);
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
    function citadel() {
        // The sculpted walls and plinth are one indexed mesh in fortress.js.
        // Keep the regular parts with the other instances.
        occlude(0, 0, 287, 284, DECK);
        occlude(0, -10, 64, 84, HEIGHT);
        for (const sx of [-1, 1]) {
            occlude(55 * sx, -6, 47, 46, HEIGHT);
            for (const sz of [-1, 1])
                occlude(sx * 112, sz * 126, 14, 14, DECK + 40);
        }
        box(surface.recess, 0, DECK, -2, 65, HEIGHT - 11 - DECK, 27);
        box(surface.recess, 0, DECK, -31, 17.92, HEIGHT - 11 - DECK, 40.1);
        box(surface.recess, 0, DECK, 21.86, 20.54, HEIGHT - 11 - DECK, 24.22);
        box(surface.brass, 0, HEIGHT - 11.1, -8, 17.92, 0.27, 83.68);
        around(4, 0, (k) => {
            stairway(0, 0, 198, 49, DECK + 0.08, 45.64, 68);
            for (const side of [-1, 1]) {
                for (let i = 0; i < 3; i++) {
                    const x = side * 31;
                    const h = (i + 1) * 12 + 1.28;
                    const z = 188 - i * 16;
                    box(surface.marble, x, 0, z, 8.3, h, 16);
                    box(surface.brass, x, h, z, 8.5, 0.47, 16.35);
                    box(surface.marble, x, h + 0.47, z, 7, 0.76, 14);
                    box(surface.lamp, x, h + 1.23, z, 3.28, 0.84, 3.28);
                }
                for (let i = 0; i <= 6; i++) {
                    const x = side * (44 + i * 12);
                    box(surface.marble, x, 0.43, 153, 2.84, 28.35, 5.75);
                    box(surface.brass, x, 28.78, 153, 3.77, 0.66, 6.17);
                    box(surface.marble, x, 29.44, 152, 3.25, 6.59, 6.07);
                    box(surface.lamp, x, 1.75, 156.07, 2.52, 1.33, 2.32);
                    if (i % 2) tree(x, 165, 22 + k * 0.97, 2);
                }
            }
        });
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
                    for (const side of [-1, 1]) {
                        for (const k of [-1, 1]) {
                            box(
                                surface.marble,
                                side * 37,
                                0.61,
                                k * 20,
                                3.15,
                                1.66,
                                3.15
                            );
                            box(
                                surface.brass,
                                side * 37,
                                2.26,
                                k * 20,
                                2.54,
                                0.43,
                                2.54
                            );
                            part(
                                "jewel",
                                surface.lamp,
                                side * 37,
                                2.66,
                                k * 20,
                                1.65,
                                2.81,
                                1.65
                            );
                        }
                        for (let t = -10; t <= 10; t++) {
                            const sign = t % 2 ? 1 : -1;
                            tree(
                                t * 3.77,
                                side * (25.6 + 0.31 * sign),
                                2.2 + random() * 0.76,
                                5,
                                0.61
                            );
                        }
                    }
                    if (j < 0) {
                        relief(
                            i < 0 ? "halo" : "orbitals",
                            0,
                            -0.5,
                            0,
                            1,
                            1,
                            1
                        );
                        occlude(0, 0, 9, 9, 18);
                    } else {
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
        wood = worldTree(randomStream(771), ([x, y, z], h) => {
            tree(x, z - 238, h, 4, 3.4 + y - 0.47 * h);
        });
        place(0, -238, 0, () => {
            around(32, 27.3, (k) => {
                if (k % 8 < 2) return;
                tree(0, 0, 2.55 + random() * 1.3, 4, 2.93);
                tree(2.47, -0.61, 2.65, 5, 3.02);
                tree(-2.36, -0.16, 2.71, 5, 3.12);
            });
        });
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
        streetFront(x, z, w, d, base, storeys, style);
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
            if (style > 0.5 && Math.min(a, b) > 8.2)
                pitched(offX, offZ, a, b, top + rise + 1.15, style);
        } else if (type < 0.65) {
            const mat = pick([surface.stone, surface.slate, surface.brass]);
            // Keep the parcel draw count the same for either roof finish.
            const lengths = Array.from({ length: 3 }, () => [
                range(0.48, 1.6),
                random(),
            ]);
            if (style > 0.33 && Math.min(w, d) > 10) {
                pitched(x, z, w, d, top + 0.46, style);
            } else {
                const turn = w > d ? 0 : PI / 2;
                const width = Math.max(w, d),
                    depth = Math.min(w, d);
                place(x, z, turn, () => {
                    for (const [k, [rise, shade]] of lengths.entries()) {
                        const u = width * (k - 1) * 0.224;
                        const span = Math.min(width * 0.158, 5);
                        part(
                            "block",
                            mat,
                            u,
                            top + 0.47,
                            0,
                            span,
                            rise,
                            depth * 0.44,
                            0,
                            shade
                        );
                        part(
                            "hip",
                            surface.glass,
                            u,
                            top + 0.47 + rise,
                            0,
                            span + 0.12,
                            0.96,
                            depth * 0.44 + 0.1,
                            0,
                            0.21
                        );
                        for (const s of [-1, 1])
                            trim(
                                surface.jamb,
                                u,
                                top + rise + 0.47,
                                s * depth * 0.182,
                                span + 0.47,
                                0.42,
                                0.31
                            );
                    }
                });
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
        } else if (type <= 0.88 && Math.min(w, d) > 10) {
            pitched(x, z, w, d, top + 0.47, style);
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
            // Isolate the layout of each quarter. Adding a storefront east of
            // the avenue cannot move the plot for the arena across town.
            random = randomStream(
                [2841677943, 1385559310, 1982168191, 2260693078][q]
            );
            detail = randomStream(
                [3107, 2078603995, 1401484287, 2748900043][q]
            );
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
                    if (
                        q === 0 &&
                        left <= MARKET.x &&
                        left + span > MARKET.x &&
                        z <= MARKET.z &&
                        back > MARKET.z
                    ) {
                        counts.squares++;
                        left += span;
                        continue;
                    }
                    if (
                        q === 3 &&
                        left <= ARENA.z &&
                        left + span > ARENA.z &&
                        z <= -ARENA.x &&
                        back > -ARENA.x
                    ) {
                        counts.arenas++;
                        left += span;
                        continue;
                    }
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
        buildArena({ place, part, box, occlude, pennant }, surface);
        marketSquare(
            { place, part, box, round, occlude, arcade, tree },
            surface
        );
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

    // Each relief uses the material carried by its own faces.
    const relief = (shape, x, y, z, w, h, d, yaw = 0) =>
        part(shape, surface.stone, x, y, z, w, h, d, yaw, 0);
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
        wood,
        solids: new Float32Array(solids),
        counts,
    };
}
