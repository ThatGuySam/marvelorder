// Each street follows the viewpoint and masses of the frame in references.js.
// Reuse the realm's instance batches even for the small facade details.
export function streets(slug, { box, disk, put, rand, sides, circle }) {
    const ink = "161925";
    function block(x, z, w, h, c, light) {
        box(c, x, h / 2 - 0.12, z, w, h, w);
        box(ink, x, h - 0.11, z, w + 0.08, 0.13, w + 0.08);
        box(c, x, h + 0.06, z, w * 0.54, 0.3, w * 0.5);
        for (let y = 0.44; y < h - 0.4; y += 0.62) {
            box(ink, x, y, z, w + 0.02, 0.24, w + 0.02);
            for (let i = -1; i <= 1; i++)
                box(
                    rand() < 0.38 ? light : c,
                    x + i * w * 0.29,
                    y,
                    z + w * 0.5 + 0.02,
                    w * 0.2,
                    0.18,
                    0.04
                );
        }
    }
    // A pane with thin mullions keeps the glass continuous between floors.
    function glass(x, z, w, h, body, pane, spacing = 0.48) {
        box(body, x, h / 2 - 0.06, z, w, h + 0.12, 2.8);
        box(pane, x, h / 2, z + 1.41, w - 0.14, h - 0.16, 0.04);
        for (let u = spacing; u < w - 0.1; u += spacing)
            box(body, x - w / 2 + u, h / 2, z + 1.45, 0.046, h, 0.06);
        for (let y = spacing; y < h; y += spacing)
            box(body, x, y, z + 1.45, w, 0.055, 0.06);
    }
    function screen(x, y, z, w, h, c) {
        box(ink, x, y, z, w + 0.18, h + 0.18, 0.2);
        box(c, x, y, z + 0.11, w, h, 0.04);
    }
    switch (slug) {
        case "greenland":
            put("peak", "ab644e", 0, 2, -5, 7, 4, 4);
            for (let i = -3; i <= 3; i++) {
                const h = 2 + rand() * 2;
                box("af9781", i * 1.43, 4 + h / 2, -5, 1.44, h, 2.7);
                box("765141", i * 1.43, 4 + h, -5, 1.58, 0.18, 2.85);
                for (let j = 0; j < 3; j++)
                    box(
                        ink,
                        i * 1.43 + (j - 1) * 0.3,
                        3.4 + h,
                        -3.62,
                        0.11,
                        0.39,
                        0.1
                    );
            }
            sides((k) => {
                for (let j = 0; j < 6; j++) {
                    const x = k * (2 + rand() * 4),
                        z = j * 1.64 - 3;
                    box("896548", x, 0.6, z, 1.74, 1.25, 1.45);
                    put("roof", "51362c", x, 1.67, z, 1.5, 0.97, 1.2);
                    box(ink, x, 0.53, z + 0.74, 0.45, 1.15, 0.07);
                }
            });
            return true;
        case "deadlands":
            for (let j = 0; j < 80; j++) {
                const x = (j % 2 ? 1 : -1) * (2 + rand() * 13),
                    z = rand() * 15 - 12,
                    h = (1 + rand() * 6) * (z > 0 ? 0.43 : 1);
                put("peak", "434152", x, h / 2, z, 2, h, 1.7, 0, 0, x * 0.022);
                put(
                    "stone",
                    "956976",
                    x - h * x * 0.011,
                    h,
                    z,
                    0.61,
                    0.28,
                    0.58
                );
            }
            return true;
        case "arcadia":
            disk("528899", 0, -0.21, 0, 75, 0.21);
            sides((k) => {
                for (let i = 1; i < 7; i++)
                    for (let j = -7; j <= 6; j++) {
                        const x = k * (i * 2.26 + 1.36) + Math.sin(j * 0.48),
                            z = j * 2.23,
                            h = 1 + rand() * 2;
                        box("e2c397", x, 0, z, 2.68, 0.3, 2.25);
                        box(
                            j % 2 ? "eab58e" : "e3d5aa",
                            x,
                            h / 2,
                            z,
                            1.91,
                            h,
                            1.85
                        );
                        put("roof", "a44c34", x, h + 0.27, z, 1.49, 0.61, 1.48);
                        for (let w = -1; w <= 1; w++)
                            box(
                                "695253",
                                x + w * 0.52,
                                h - 0.55,
                                z + 0.94,
                                0.21,
                                0.49,
                                0.07
                            );
                    }
            });
            disk("e2b288", -4, 2, 2, 1.47, 4);
            put("cap", "ad4c33", -4, 4, 2, 1.47, 1.7, 1.47);
            box("decaad", 0, 0.28, 0, 8, 0.41, 1);
            return true;
        case "spider-island":
            // Leave the sunset visible between the two amber office roofs.
            glass(-7, 1, 4.5, 3.45, "763929", "+e99b58", 0.43);
            glass(-1.2, 2, 4.7, 4.65, "532d27", "+f8bb72", 0.36);
            box("f3c383", -1.2, 4.7, 2, 4.85, 0.13, 3);
            box("bc7644", -0.55, 5.05, 2, 1, 0.64, 0.85);
            box("b87245", -2.2, 4.89, 2, 1.55, 0.3, 0.65);
            glass(2.4, -1, 1.86, 3.2, ink, "966345", 0.26);
            for (let x = 3.6; x < 16; x += 1.4 + rand())
                glass(x, -5 - rand() * 3, 1.5, 1 + rand() * 1.5, ink, "674637");
            for (let i = 0; i < 4; i++)
                box("392b29", -7, 1 + i * 0.33, 2.5, 4.6, 0.17, 0.25);
            return true;
        case "quack": {
            box("290f20", 0, -0.07, 0, 70, 0.11, 70);
            // The street bends across the frame, with irregular party walls.
            sides((k) => {
                let edge = 9;
                while (edge > -19) {
                    const d = 2.1 + rand() * 2.6,
                        z = edge - d / 2;
                    const x =
                        k * (3.4 + rand() * 0.6) - 2.1 * Math.sin(z * 0.22);
                    const h = 3 + rand() * 4.6,
                        c = ["+ffe52e", "+f5bb25", "ed8038", "+ffed67"][
                            Math.floor(rand() * 4)
                        ];
                    box(c, x, h / 2, z, 3.7, h, d);
                    box(ink, x, h, z, 3.86, 0.13, d + 0.12);
                    box(c, x, h + 0.09, z, 3.6, 0.1, d - 0.13);
                    box("993f30", x + k * 1.2, h + 0.5, z, 0.47, 1, 0.56);
                    for (let y = h - 0.79; y > 0.55; y -= 1.29) {
                        for (let j = -1; j <= 1; j++) {
                            box(ink, x + j, y, edge, 0.39, 0.84, 0.08);
                            box(
                                "ffac3e",
                                x + j,
                                y + 0.12,
                                edge + 0.05,
                                0.25,
                                0.44,
                                0.04
                            );
                            box(
                                ink,
                                x - k * 1.86,
                                y,
                                z + j * d * 0.29,
                                0.08,
                                0.78,
                                0.34
                            );
                        }
                    }
                    box(
                        "ac3429",
                        x - k * 2.14,
                        1.28,
                        z,
                        0.95,
                        0.13,
                        d * 0.7,
                        0,
                        0,
                        k * 0.35
                    );
                    box("721f39", x - k * 2.28, 0.04, z, 1.2, 0.12, d);
                    box(c, x + k * 3.9, h * 0.43, z, 4, h * 0.86, d);
                    edge -= d + 0.09;
                }
            });
            box("c94a2e", -0.55, 0.48, 1, 0.98, 0.92, 2.45, -0.41);
            box(ink, -0.98, 0.59, 2.08, 0.82, 0.43, 0.08, -0.41);
            return true;
        }
        case "regency":
            box("758596", 0, -0.07, 0, 65, 0.1, 65);
            glass(-6, 3, 5, 14, "d9dedb", "587797", 0.88);
            glass(6.6, 1, 6, 12, "8b9fae", "+a2cddd", 0.57);
            glass(-4, -6, 4, 10, "99aabd", "+c3d9e0", 0.72);
            glass(1, -10, 5, 6, "e2ded5", "+8fb8c8", 1);
            glass(0.1, -16, 3, 12, "96a0ae", "cfdae2");
            put("roof", "6c798a", 0.1, 12.7, -16, 2.14, 1.4, 2);
            disk(ink, 0.1, 14, -16, 0.052, 2);
            screen(3.7, 6, 3, 5.5, 3.15, "+bd5678");
            for (let i = 0; i < 2; i++)
                for (let j = 0; j < 12; j++)
                    box(
                        "+f7e2cd",
                        1.42 + j * 0.31,
                        5.56 + i * 0.86,
                        3.15,
                        0.19,
                        0.49 + rand() * 0.24,
                        0.04
                    );
            screen(5.88, 6, 3.2, 1.1, 3.13, "+efdfac");
            disk("415455", -3, 2, 5, 0.09, 4);
            box("415455", -1, 4, 5, 4.16, 0.13, 0.15);
            screen(-1.6, 3.65, 5, 1.48, 0.36, "+56885d");
            box(ink, 0, 3.38, 5, 0.45, 1.2, 0.4);
            for (let j = 0; j < 3; j++)
                put(
                    "dome",
                    j ? "364349" : "+ff4038",
                    0,
                    3.75 - j * 0.36,
                    5.21,
                    0.14,
                    0.14,
                    0.06
                );
            for (const [x, y, z, c] of [
                [-1, 1.4, 1, "708da1"],
                [2, 2, 4, "a44868"],
                [-1.6, 8, -2, "647283"],
            ]) {
                put("dome", c, x, y, z, 1.36, 0.27, 0.62);
                put("cap", "bad6dd", x, y + 0.1, z, 0.86, 0.4, 0.5);
                box(ink, x, y - 0.2, z, 1.9, 0.14, 0.78);
            }
            return true;
        case "hydra": {
            const mint = "+66b699";
            box("20252d", 0, -0.07, 0, 60, 0.1, 60);
            glass(-5, 0, 4.7, 13, ink, "+91b4a5", 0.32);
            glass(6, -3, 3.6, 10, ink, "374c49", 0.38);
            glass(1, -7, 2.9, 8.9, ink, "496558", 0.23);
            for (const [x, z, h] of [
                [-8, 4, 8],
                [7, 3, 12],
                [3.6, -10, 13],
                [-2, -14, 6],
                [9, -8, 14],
            ]) {
                box("090f18", x, h / 2, z, 3.2, h, 3);
                disk(ink, x, h + 0.85, z, 0.07, 2.2);
                for (let j = 0; j < 35; j++)
                    box(
                        "+adc5ac",
                        x + Math.floor(rand() * 5) * 0.55 - 1.1,
                        rand() * h,
                        z + 1.52,
                        0.26,
                        0.09,
                        0.05
                    );
            }
            disk("090f18", -4, 2.7, 3, 2.14, 5.5);
            for (let j = 0; j < 7; j++)
                disk("527472", -4, 1 + j * 0.38, 3, 2.18, 0.09);
            disk(mint, -4, 4.4, 3, 2.17, 1.85);
            screen(-5, 6.6, 5.2, 3.8, 2.3, mint);
            screen(1, 4.6, -5.3, 2.45, 1.7, mint);
            screen(1, 2.45, -5.3, 1.75, 2, "+457e70");
            screen(5, 3.8, 4.8, 2.65, 4, "405950");
            put("ring", "+abc68b", 5, 4, 5, 0.98, 0.98, 0.98);
            for (let i = -3; i <= 3; i++)
                box(
                    "+e3dec0",
                    i * 2.1,
                    8,
                    -13,
                    0.095,
                    19,
                    0.08,
                    0,
                    0,
                    i % 2 ? -0.27 : 0.2
                );
            put("dome", "455054", -0.4, 8.6, -1, 2.75, 0.66, 0.76, 0, 0, 0.24);
            box(ink, -2.63, 8.25, -1, 0.52, 1.37, 0.19, 0, 0, 0.35);
            box(ink, -0.4, 7.97, -1, 1.4, 0.31, 0.42, 0, 0, 0.24);
            box(ink, 2.7, 5.9, -3, 4.2, 0.17, 0.22, 0, 0, -0.21);
            return true;
        }
        case "killville":
            // Low, broken skyline in front of the luminous column.
            for (let i = -15; i <= 15; i++) {
                const h = 0.5 + rand() * 1.28;
                box(i % 3 ? "134351" : ink, i, h / 2, rand() * 3, 1.12, h, 2);
                put(
                    "dome",
                    i % 3 ? "+ffad52" : "+ffe39b",
                    i,
                    1,
                    -10,
                    1.8,
                    1 + rand() * 1.8,
                    1.4
                );
            }
            for (const [x, h, w] of [
                [-6, 5.5, 1.9],
                [-2.8, 3.9, 1.5],
                [0.75, 3.3, 1.22],
                [4, 4.6, 2],
            ]) {
                box(ink, x, h / 2, 3, w, h, 2);
                box(
                    x === -6 ? "+138596" : "193848",
                    x,
                    h * 0.58,
                    3,
                    w * 0.74,
                    h,
                    1.85
                );
                for (let y = 0.65; y < h - 0.3; y += 0.29)
                    for (let i = -2; i <= 2; i++)
                        if (rand() < 0.72)
                            box(
                                x === -6 ? ink : "+fff0b9",
                                x + i * w * 0.16,
                                y,
                                4.04,
                                w * 0.14,
                                0.15,
                                0.08
                            );
            }
            disk("+ffbc64", 0, 4.4, -12, 2.1, 8.8);
            disk("+fff4bc", 0.4, 4.4, -11.52, 1.85, 8.8);
            put("dome", "+ffcd78", 0, 10, -12, 7.1, 3.18, 4);
            for (let i = 0; i < 110; i++) {
                const x = rand() * 14 - 7,
                    y = 9.9 + Math.sqrt(49 - x * x) * (rand() - 0.5) * 0.74;
                put(
                    "dome",
                    y + x * 0.24 < 9.5
                        ? "+c35433"
                        : rand() < 0.5
                        ? "+fff1bf"
                        : "+ffcd78",
                    x,
                    y,
                    -9 + rand() * 1.6,
                    0.65 + rand(),
                    0.49 + rand(),
                    1.2
                );
            }
            return true;
        case "monarchy": {
            const palette = ["925346", "af7260", "643a37"];
            box(ink, 0, -0.1, 0, 80, 0.14, 80);
            for (let j = -4; j <= 4; j++)
                for (let i = -6; i <= 6; i++) {
                    if (j > 0 && Math.abs(i) < 2) continue;
                    const h = (2 + rand() ** 1.6 * 12) * (j > 0 ? 0.54 : 1);
                    block(
                        i * 3.4,
                        j * 3.5,
                        2.15 + rand() * 0.75,
                        h,
                        palette[Math.floor(rand() * 3)],
                        "+febd92"
                    );
                }
            return true;
        }
        case "perfection":
            circle(8, 5, (x, z, a, i) => {
                const h = z > 2 ? 2 : 5 + rand() * 3;
                disk(ink, x, h / 2, z, 1.23, h);
                for (let j = 0; j < 6; j++)
                    disk(
                        j % 2 ? "768293" : "+e53039",
                        x,
                        (h * j) / 6,
                        z,
                        1.29,
                        0.1
                    );
                circle(12, 1.28, (u, v, r) =>
                    box("748699", x + u, h / 2, z + v, 0.22, h + 0.28, 0.25, r)
                );
            });
            disk(ink, 0, 3.9, 0, 2.16, 8);
            circle(26, 2.15, (x, z, a, i) =>
                box(i % 2 ? "8693a2" : "+d92739", x, 4, z, 0.28, 8, 0.28, a)
            );
            for (let j = 0; j < 4; j++)
                disk("8992a1", 0, 1.2 + j * 2, 0, 2.4, 0.41);
            return true;
        case "sentinel":
            for (let j = -2; j <= 1; j++)
                for (let i = -2; i <= 2; i++) {
                    if (i === 0 && j >= 0) continue;
                    const x = i * 5,
                        z = j * 5,
                        h = j === 1 ? 1.4 : 3.4;
                    box("334b65", x, h / 2, z, 4, h, 4);
                    put("roof", "557b9b", x, h + 0.41, z, 3, 0.85, 3);
                    for (let k = -1; k <= 1; k++)
                        box(ink, x + k * 1.57, h / 2, z, 0.16, h + 0.18, 4.21);
                    box(ink, x, h * 0.68, z + 2, 4, 0.32, 0.12);
                }
            sides((k) => {
                disk(ink, k * 1.8, 2, 1, 0.22, 4);
                put("dome", "+fb4728", k * 1.8, 4, 1, 0.19);
            });
            return true;
        case "hala":
            for (const [x, z, a] of [
                [-4.6, 5, 0.48],
                [-3.7, -1, 0.28],
                [5, 3, -0.64],
            ]) {
                const hull = "c5bd96",
                    shade = "726858";
                function part(shape, c, u, y, v, w, h, d, pitch = 0) {
                    put(
                        shape,
                        c,
                        x + u * Math.cos(a) + v * Math.sin(a),
                        y,
                        z + v * Math.cos(a) - u * Math.sin(a),
                        w,
                        h,
                        d,
                        a,
                        pitch
                    );
                }
                part("dome", shade, 0, 1.48, 0, 1.52, 1, 3.02);
                part("dome", hull, 0, 1.69, 0, 1.49, 1.06, 3.05);
                part("dome", "363337", 0, 2.46, 0.8, 1, 0.52, 1.54);
                part("box", shade, 0, 3.48, 0.06, 1.9, 0.22, 2.68, 0.86);
                part("dome", "e2ce87", 0, 3.59, 0.06, 0.94, 0.24, 1.32, 0.86);
                sides((k) => {
                    part(
                        "box",
                        hull,
                        k * 0.73,
                        2.88,
                        -2,
                        0.28,
                        2.8,
                        1.1,
                        -0.31
                    );
                    part("dome", hull, k * 1.44, 1.57, -0.34, 1.34, 0.28, 1.14);
                    part("disk", shade, k * 0.82, 0.66, 0.99, 0.095, 1, 0.095);
                    part("dome", ink, k * 0.82, 0.27, 0.99, 0.17, 0.37, 0.37);
                });
            }
            for (const x of [-8, 7, 9]) {
                disk("71563c", x, 3, -8, 0.15, 6);
                circle(10, 1.1, (u, v, a) =>
                    put(
                        "dome",
                        "756638",
                        x + u,
                        6,
                        -8 + v,
                        0.35,
                        0.12,
                        1.52,
                        a,
                        rand() - 0.4
                    )
                );
            }
            put("dome", "615746", 0.2, 7.4, -9, 1.16, 0.19, 0.35, 0, 0, -0.26);
            box("968769", 0.2, 7.4, -9, 0.45, 0.1, 3, -0.45);
            return true;
        default:
            return false;
    }
}
