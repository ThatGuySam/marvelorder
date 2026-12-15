// Frame numbers refer to the supplied Battleworld video. All parts stay in
// the realm's instance batches, including the tilted ruins and wrecks.
export function terrain(slug, kit) {
    const { put, box, disk, rock, sides, circle, rand } = kit;
    const { sin, cos, PI } = Math;
    const pick = (colors) => colors[Math.floor(rand() * colors.length)];
    // Local X/Y plane, rolled before yaw to match put's YXZ order.
    function frame(x, y, z, roll = 0, yaw = 0) {
        return (shape, c, u, v, w, a, b, d, tilt = 0) => {
            const dx = u * cos(roll) - v * sin(roll);
            put(
                shape,
                c,
                x + dx * cos(yaw) + w * sin(yaw),
                y + u * sin(roll) + v * cos(roll),
                z - dx * sin(yaw) + w * cos(yaw),
                a,
                b,
                d,
                yaw,
                0,
                roll + tilt
            );
        };
    }
    function tower(x, z, floors, lean, c, width = 3) {
        const p = frame(x, -0.45, z, lean);
        const h = floors * 0.73;
        p("box", c, 0, h / 2, 0, width, h, 2.4);
        p("box", "e5cbbc", 0, h, 0, width + 0.16, 0.15, 2.56);
        p("box", c, 0.34, h + 0.22, -0.38, 0.85, 0.32, 0.74);
        for (let j = 0; j < floors; j++) {
            const y = 0.37 + j * 0.73;
            for (let k = -2; k <= 2; k++)
                p(
                    "box",
                    pick(["486062", "748783", "42393d"]),
                    k * width * 0.18,
                    y,
                    1.21,
                    width * 0.124,
                    0.4,
                    0.06
                );
            p("box", "887477", 0, y - 0.31, 1.21, width, 0.06, 0.09);
            sides((s) =>
                p("box", "564e52", (s * width) / 2, y, 0, 0.06, 0.37, 1.89)
            );
        }
    }
    function car(x, z, yaw, roll = 0, bus = false) {
        const body = frame(x, bus ? 0.54 : roll ? 0.51 : 0.31, z, roll, yaw);
        // The bus lies on its side, with the window row facing up.
        const p = bus
            ? (shape, color, u, v, w, a, b, d) =>
                  body(shape, color, u, w, -v, a, d, b)
            : body;
        const paint = bus
            ? "e1d6c1"
            : pick(["c7ad7d", "aaa991", "a78978", "ddd1ae"]);
        const length = bus ? 4.4 : 1.83;
        p("box", paint, 0, 0, 0, length, 0.39, 0.86);
        p("box", "302931", 0, -0.18, 0, length * 0.91, 0.12, 0.78);
        p(
            "box",
            "393a40",
            0,
            0.3,
            0,
            length * (bus ? 0.98 : 0.66),
            bus ? 0.6 : 0.33,
            0.77
        );
        p(
            "box",
            paint,
            0,
            bus ? 0.62 : 0.49,
            0,
            length * (bus ? 1 : 0.63),
            0.07,
            0.81
        );
        const n = bus ? 4 : 1;
        for (let i = -n; i <= n; i++)
            p("box", paint, i * 0.51, 0.33, 0, 0.058, bus ? 0.57 : 0.31, 0.8);
        sides((s) =>
            sides((t) => {
                const u = s * length * 0.32;
                p("dome", "28242a", u, -0.14, t * 0.42, 0.21, 0.21, 0.09);
                p("dome", "ac9e90", u, -0.14, t * 0.5, 0.11, 0.11, 0.03);
            })
        );
    }
    switch (slug) {
        case "utopolis": // 641, Supremia
        case "xandar": {
            // 1277
            const city = slug === "xandar";
            box(city ? "dac8b9" : "c5a399", 0, -0.12, 0, 24, 0.31, 23);
            for (let i = -4; i <= 4; i++)
                tower(
                    i * 3.35,
                    -10,
                    6 + Math.floor(rand() * 8),
                    rand() * 0.08 - 0.04,
                    pick(["bfa594", "cbb5ae", "bfa5a1"]),
                    3.25
                );
            if (city) {
                tower(-6, 1, 10, -0.05, "a57470");
                tower(-6.8, 2.9, 8, -0.71, "bb8581", 2.2);
                tower(-3, -6, 8, -0.91, "93aaa3");
                tower(2.3, -5, 9, -0.22, "b78780");
                tower(1.8, -0.8, 6, 0.02, "bc928b");
                tower(4.1, 2.6, 3, 0, "c68378");
                tower(7, -3, 5, 0.3, "d8bba9");
                for (let i = 0; i < 4; i++)
                    rock(
                        "534649",
                        -1 + i * 0.4,
                        0.05,
                        5 - i * 2.6,
                        1.2,
                        0.075,
                        0.7
                    );
                car(-1.9, 3.6, 1.2);
                car(0.5, 5.4, 1.36, 0.16);
            } else {
                for (let i = 0; i < 8; i++)
                    box(
                        "98645c",
                        -10 + i * 1.19,
                        1,
                        -5,
                        0.32,
                        2,
                        2.8,
                        0,
                        0,
                        rand() * 0.28
                    );
                box("b77d70", -7.4, 2.1, -5, 6, 0.42, 3.6, 0, 0, -0.09);
                box("b77d70", -2.9, 1.49, -5, 3.8, 0.43, 3, 0, 0, 0.38);
                for (let i = 0; i < 38; i++) {
                    const y = rand() * 7;
                    put(
                        "dome",
                        pick(["c3a69a", "b29489", "dfc5aa"]),
                        4 + y * 0.69 + rand() * 3,
                        y,
                        -7 + rand() * 5,
                        2.7,
                        2.2,
                        2.1
                    );
                }
                car(-4, -2, -0.34, 1.2);
                car(-2.8, 0.4, 0.69);
                car(2, -0.7, -0.36);
                car(5, 3, 0.3, 3);
                car(-4.8, 3, -0.4);
                car(-1, 5, 0.82, 0.04, true);
            }
            for (let i = 0; i < 385; i++) {
                const x = rand() * 19 - 9.5,
                    z = rand() * 15 - 8;
                const r = 0.06 + rand() ** 2 * (Math.abs(x) > 4 ? 1.08 : 0.32);
                box(
                    pick(["ab8274", "dec3ab", "967570", "c79b8e"]),
                    x,
                    r * 0.34,
                    z,
                    r * 1.6,
                    r * 0.57,
                    r,
                    rand() * PI,
                    rand() * 0.8,
                    rand() - 0.5
                );
            }
            return true;
        }
        case "warzone": {
            // 1065, the Divide
            box("20161b", 0, -0.04, 0, 29, 0.2, 23);
            sides((s) => {
                for (let j = -5; j <= 4; j++) {
                    const edge = 2.1 + rand() * 1.4 + sin(j) * s;
                    for (let k = 0; k < 4; k++) {
                        const x = s * (edge + 1.4 + k * 3),
                            z = j * 2.2;
                        const h = 2.35 + rand() * 0.64 + k * 0.25;
                        put(
                            "disk",
                            pick(["75483c", "503339", "976052"]),
                            x,
                            h / 2,
                            z,
                            2,
                            h,
                            1.65
                        );
                        rock(
                            pick(["e3b078", "dda073", "c78b6a"]),
                            x,
                            h,
                            z,
                            2.44,
                            0.44,
                            2.05,
                            rand()
                        );
                        for (let i = 0; i < 3; i++)
                            rock(
                                "704238",
                                x - s * 1.46,
                                h * 0.48,
                                z + rand(),
                                0.52,
                                h * 0.62,
                                0.57
                            );
                    }
                }
            });
            // Narrow crossing with exposed diagonal lattice.
            for (let i = -12; i <= 12; i++) {
                box("ad9f88", i * 0.32, 3.36, 0, 0.3, 0.11, 1.38);
                sides((s) => {
                    box(
                        "746d60",
                        i * 0.32,
                        3.03,
                        s * 0.63,
                        0.07,
                        0.78,
                        0.07,
                        0,
                        0,
                        i % 2 ? 0.55 : -0.55
                    );
                    if (i % 3 === 0)
                        box(
                            "65594b",
                            i * 0.32,
                            3.61,
                            s * 0.63,
                            0.05,
                            0.57,
                            0.05
                        );
                });
            }
            sides((s) => {
                for (const y of [2.72, 3.31, 3.86])
                    box("948875", 0, y, s * 0.63, 8, 0.075, 0.085);
            });
            return true;
        }
        case "wastelands": {
            // 1193, canted wreck with exposed fans
            const p = frame(0, 2.46, -0.7, 0.21);
            p("box", "803e28", 0, -0.45, 0, 17, 1.75, 3.9);
            p("box", "cb8037", 0, 0.65, 0, 17.5, 1.28, 4.1);
            for (let j = 0; j < 10; j++) {
                const w = 7 - j * 0.52;
                p(
                    "box",
                    "d69746",
                    -3 - j * 0.22,
                    1.38 + j * 0.38,
                    0,
                    w,
                    0.4,
                    0.66
                );
            }
            for (let i = 0; i < 120; i++)
                p(
                    "box",
                    pick(["82452b", "e9a947", "643027"]),
                    rand() * 16 - 8,
                    rand() * 1.9 - 0.64,
                    2.06,
                    0.1 + rand() * 1.1,
                    0.03 + rand() * 0.14,
                    0.06
                );
            for (let i = 0; i < 9; i++)
                box("79412a", i * 0.77 - 2, 1, 0, 0.66, 2, 3.5);
            function fan(x, y, z, r) {
                put("dome", "442026", x, y, z, r, r, 0.15);
                put("ring", "e2a752", x, y, z + 0.1, r, r, r);
                circle(14, r * 0.6, (u, v, a) =>
                    box(
                        "bc793b",
                        x + u,
                        y + v,
                        z + 0.15,
                        r * 0.14,
                        r * 0.76,
                        0.06,
                        0,
                        0,
                        -a + 0.26
                    )
                );
                put("dome", "743629", x, y, z + 0.18, r * 0.31, r * 0.31, 0.16);
            }
            fan(-3.3, 2.29, 1.44, 1.1);
            fan(2.4, 0.04, 1.95, 1.44);
            fan(-4.55, 4.72, -0.26, 1.02);
            return true;
        }
        case "weirdworld": {
            // 884
            for (const [x, z, r, y] of [
                [-1.6, -2, 5.8, 2.5],
                [6, 1, 2.35, 2.1],
                [-7, -5, 2, 3.2],
            ]) {
                put("peak", "844138", x, y - 1, z, r, 1.9, r * 0.8, 0, PI);
                circle(33, r * 0.84, (u, v, a) => {
                    rock(
                        pick(["663737", "966035", "553442"]),
                        x + u,
                        y - 0.69,
                        z + v * 0.8,
                        0.23 * r,
                        0.8 + rand(),
                        0.2 * r,
                        a
                    );
                    rock(
                        "58914a",
                        x + u,
                        y,
                        z + v * 0.8,
                        0.26 * r,
                        0.22,
                        0.21 * r,
                        a
                    );
                });
                put("disk", "669955", x, y, z, r, 0.25, r * 0.82);
            }
            for (let i = 0; i < 10; i++) {
                const r = 3.75 - i * 0.34;
                const x = -2.25 + sin(i) * 0.21,
                    y = 2.76 + i * 0.46;
                put("disk", "574043", x, y, -2.3, r, 0.52, r * 0.78);
                put(
                    "disk",
                    i % 3 ? "746351" : "819254",
                    x - 0.18,
                    y + 0.22,
                    -2.3,
                    r + 0.23,
                    0.12,
                    r * 0.86
                );
            }
            for (const [x, z, h, r] of [
                [1.3, 1.8, 7.4, 1.13],
                [-7, -3, 6, 0.84],
                [6, -6, 5, 0.8],
            ]) {
                circle(22, r * 0.75, (u, v, a) => {
                    const l = 2 + rand() * 4;
                    disk(
                        pick(["315b35", "729846", "447743"]),
                        x + u,
                        h - l / 2,
                        z + v,
                        0.045,
                        l
                    );
                    rock(
                        pick(["346537", "649343", "498346"]),
                        x + u * 0.78,
                        h + rand() * 0.5,
                        z + v * 0.78,
                        r * 0.73,
                        r * 0.8,
                        r * 0.66,
                        a
                    );
                });
            }
            for (let i = 0; i < 3; i++) {
                const y = 4.25 - i * 0.77,
                    z = 0.55 + i * 0.95;
                put("disk", "3f5553", -3.7, y - 0.81, z, 1.65, 1.55, 1.05);
                put("disk", "a2c4a0", -3.7, y, z, 1.74, 0.09, 1.09);
                if (i < 2)
                    for (let j = 0; j < 4; j++)
                        disk(
                            "d2eee0",
                            -4.4 + j * 0.078,
                            y - 0.41,
                            z + 1.04,
                            0.046,
                            0.86
                        );
            }
            return true;
        }
        case "valley-doom": {
            // 833
            for (const [x, z, h, r] of [
                [-7, -6, 7, 4],
                [7, -5, 4.6, 5],
                [9, 1, 2.6, 4],
                [-4, -12, 4, 3],
            ]) {
                for (let i = 0; i < 10; i++) {
                    const w = r * (1 - 0.042 * i + 0.04 * rand());
                    put(
                        "disk",
                        pick(["be683e", "e29b5f", "b05736", "da8950"]),
                        x,
                        (h * (i + 0.4)) / 10,
                        z,
                        w,
                        h * 0.115,
                        w * 0.86
                    );
                }
                circle(25, r * 0.65, (u, v, a) =>
                    rock(
                        "c3794a",
                        x + u,
                        h * 0.32,
                        z + v * 0.84,
                        r * 0.24,
                        h * (0.4 + 0.24 * rand()),
                        r * 0.23,
                        a
                    )
                );
            }
            for (const [x, z, h] of [
                [-4.5, 3, 4.7],
                [-1, -4, 1.4],
                [5, -2, 1.9],
            ]) {
                disk("38432d", x, h / 2, z, h * 0.051, h);
                sides((s) => {
                    const y = h * (0.42 + s * 0.075);
                    box(
                        "38432d",
                        x + s * h * 0.08,
                        y,
                        z,
                        h * 0.18,
                        h * 0.07,
                        h * 0.07
                    );
                    disk(
                        "39472c",
                        x + s * h * 0.16,
                        y + h * 0.115,
                        z,
                        h * 0.038,
                        h * 0.3
                    );
                });
            }
            for (let i = 0; i < 6; i++)
                box("583627", -5 + i * 0.76, 0.46, -3, 0.085, 1, 0.09);
            for (const y of [0.39, 0.77])
                box("603924", -3.1, y, -3, 4.1, 0.08, 0.08);
            for (let i = 0; i < 17; i++)
                rock(
                    "513238",
                    -7 + rand() * 4,
                    0.2,
                    3 + rand() * 2,
                    1.3,
                    rand() * 1.4,
                    1.2
                );
            return true;
        }
        case "flame": {
            // 1090
            put("disk", "478b84", 0, 0.04, 2, 9, 0.37, 6);
            for (let i = 0; i < 105; i++)
                rock(
                    i % 3 ? "89c6af" : "d6f2da",
                    rand() * 13 - 6.5,
                    0.233,
                    rand() * 7 - 1,
                    0.2 + rand(),
                    0.017,
                    0.05
                );
            const p = frame(-0.8, 1.82, 0, -0.48, -0.54);
            p("dome", "46675a", -0.6, 0, 0, 4.7, 0.86, 0.86);
            p("disk", "354541", 2.14, 0, 0, 0.91, 2.7, 0.91, PI / 2);
            p("disk", "c7c6ab", 3.41, 0, 0, 0.96, 0.25, 0.96, PI / 2);
            p("disk", "202728", 3.57, 0, 0, 0.86, 0.12, 0.86, PI / 2);
            p("dome", "739280", -4.23, 0.44, 0, 0.65, 1.13, 0.09);
            p("box", "567661", -4, 0, 0, 1.2, 0.13, 3.4);
            p("dome", "1c272b", -0.42, 0.77, 0, 0.84, 0.29, 0.55);
            for (const y of [-0.62, 1.97]) {
                p("box", "58725e", 0, y, 0, 1.88, 0.14, 10);
                for (let i = -12; i <= 12; i++)
                    p(
                        "box",
                        "849578",
                        0,
                        y + 0.076,
                        i * 0.39,
                        1.85,
                        0.025,
                        0.04
                    );
            }
            sides((s) => {
                for (const u of [-0.67, 0.67])
                    p("box", "a97848", u, 0.69, s * 3.55, 0.1, 2.63, 0.1);
                p("box", "283637", 0, 0.68, s * 3.55, 0.034, 2.97, 0.034, 0.49);
                p("box", "323935", 0.56, -1, s * 0.98, 0.13, 1.56, 0.13, 0.28);
                p("dome", "191e20", 0.77, -1.56, s * 0.98, 0.58, 0.58, 0.18);
                p("dome", "b6b69e", 0.77, -1.56, s * 1.14, 0.37, 0.37, 0.05);
                for (const [c, r, w] of [
                    ["41586c", 0.37, 0.72],
                    ["e6e0c7", 0.25, 0.75],
                    ["ad5348", 0.11, 0.78],
                ])
                    p("dome", c, -2.52, 0.08, s * w, r, r, 0.045);
            });
            for (let i = 0; i < 20; i++)
                rock(
                    "6f9546",
                    rand() * 16 - 8,
                    0.42,
                    -4 - rand() * 2,
                    1.45,
                    1.6 * rand(),
                    1
                );
            return true;
        }
        case "new-mars": {
            // 907, low dust bank and figures flanking the clearing
            for (let i = 0; i < 49; i++) {
                const t = rand(),
                    r = (1 - t) * 2.7 + 0.48;
                put(
                    "dome",
                    pick(["e3b67d", "f1ce94", "d1a371"]),
                    t * 18 - 12,
                    rand() * r * 0.8,
                    -9 + rand() * 3,
                    r * 1.4,
                    r,
                    r
                );
            }
            for (let i = 0; i < 70; i++) {
                const r = 0.11 + rand() * 0.88;
                rock(
                    pick(["8d4f34", "da915a", "ad6f49"]),
                    rand() * 12 - 6,
                    0.07,
                    rand() * 4 - 3,
                    r,
                    r * 0.41,
                    r * 0.72,
                    rand() * PI
                );
            }
            sides((s) => {
                for (let i = 0; i < 19; i++) {
                    const x = s * (4 + rand() * 5),
                        z = rand() * 5 - 5,
                        h = 1.5 + rand() * 0.8;
                    const c = pick(["634336", "72503e", "9e7051", "80583e"]);
                    put("dome", c, x, h * 0.91, z, 0.14, h * 0.108, 0.15);
                    put("peak", c, x, h * 0.61, z, 0.29, h * 0.48, 0.18, 0, PI);
                    sides((t) => {
                        box(
                            c,
                            x + t * 0.14,
                            h * 0.22,
                            z,
                            0.12,
                            h * 0.51,
                            0.14,
                            0,
                            0,
                            t * 0.12
                        );
                        box(
                            c,
                            x + t * 0.31,
                            h * 0.56,
                            z,
                            0.11,
                            h * 0.38,
                            0.12,
                            0,
                            0,
                            t * 0.21
                        );
                    });
                }
            });
            return true;
        }
        case "limbo": {
            // 695, jagged skyline and three red arches
            box("83475b", 0, -0.05, 0, 26, 0.22, 22);
            for (let i = -9; i <= 9; i++) {
                const x = i * 1.32,
                    h = 2 + rand() * 5;
                const p = frame(x, 0, -8, 0.19 + rand() * 0.26);
                p(
                    "box",
                    pick(["53706a", "767872", "4f5352"]),
                    0,
                    h / 2,
                    0,
                    1.21,
                    h,
                    1.64
                );
                for (let k = -1; k <= 1; k++) {
                    p(
                        "cone",
                        "8b9184",
                        k * 0.4,
                        h,
                        0,
                        0.31,
                        0.8 + rand() * 2.3,
                        0.51
                    );
                    p(
                        "box",
                        "363e42",
                        k * 0.4,
                        h * 0.48,
                        0.83,
                        0.16,
                        h * 0.91,
                        0.07
                    );
                }
            }
            for (const [x, r] of [
                [-6, 2.9],
                [0.32, 3.47],
                [7, 2.73],
            ]) {
                for (let i = 0; i <= 24; i++) {
                    const a = (i * PI) / 24;
                    const u = x + r * cos(a),
                        y = r * sin(a);
                    rock(
                        i % 2 ? "a86452" : "cb7959",
                        u,
                        y,
                        -4,
                        0.72,
                        0.6,
                        1.1,
                        0,
                        0,
                        a
                    );
                    rock(
                        "934342",
                        u + 0.48 * cos(a),
                        y + 0.48 * sin(a),
                        -4,
                        0.42,
                        0.34,
                        0.91,
                        0,
                        0,
                        a
                    );
                }
            }
            for (let i = 0; i < 260; i++) {
                const x = rand() * 18 - 9,
                    z = rand() * 12 - 5;
                rock(
                    pick(["348486", "b56363", "e08a57", "533953"]),
                    x,
                    0.052,
                    z,
                    rand() + 0.23,
                    0.086,
                    0.42,
                    rand() * PI
                );
            }
            // Small horned and winged silhouettes in the foreground swarm.
            for (let i = 0; i < 45; i++) {
                const x = rand() * 16 - 8,
                    z = rand() * 8 - 3;
                const r = i < 4 ? 0.55 : 0.12 + rand() * 0.15;
                const y = i < 4 ? 2 + rand() * 1.8 : 0.46 + rand() * 1.7;
                const c = pick(["46a790", "97ae4d", "874789", "35949c"]);
                rock(c, x, y, z, r, r * 0.73, r * 1.64);
                rock(
                    c,
                    x,
                    y - 0.12 * r,
                    z + r * 1.38,
                    r * 0.56,
                    r * 0.56,
                    r * 0.68
                );
                sides((s) => {
                    put(
                        "cone",
                        c,
                        x + s * r * 0.4,
                        y + r * 0.42,
                        z + r * 1.42,
                        0.16 * r,
                        r,
                        0.15 * r,
                        0,
                        0,
                        -s * 0.4
                    );
                    rock(
                        c,
                        x + s * r * 1.42,
                        y + r * 0.91,
                        z,
                        r * 0.68,
                        r * 2.04,
                        0.16 * r,
                        0,
                        0,
                        -s * 0.81
                    );
                    box(
                        "344342",
                        x + s * r * 1.46,
                        y + r * 1.37,
                        z + 0.13 * r,
                        r * 0.07,
                        r * 3.82,
                        r * 0.07,
                        0,
                        0,
                        -s * 0.83
                    );
                });
            }
            return true;
        }
        default:
            return false;
    }
}
