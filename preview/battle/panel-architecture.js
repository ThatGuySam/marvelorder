// Frame numbers refer to the source stills in battle/compare/refs.
// Keep details in realm's instance batches so they survive the engine bake.
export function architecture(slug, kit) {
    const { put, box, disk, rock, sides, circle, rand } = kit;
    const { PI, sin, cos } = Math;
    const ink = "272333";
    function roundel(color, x, y, z, r, depth = 0.05) {
        put("disk", color, x, y, z, r, depth, r, 0, PI / 2);
    }
    function arch(x, y, z, width, height, color = ink) {
        const r = width / 2;
        box(color, x, y + (height - r) / 2, z, width, height - r, 0.06);
        roundel(color, x, y + height - r, z, r, 0.06);
    }
    function block(c, x, z, w, h, d) {
        box(c, x, h / 2 - 0.15, z, w, h + 0.3, d);
    }
    function gable(c, x, y, z, w, d, rise) {
        for (let i = 0; i < 10; i++)
            box(
                c,
                x,
                y + (rise * (i + 0.5)) / 10,
                z,
                w * 0.95,
                rise / 10,
                d * (0.94 - i * 0.1)
            );
        sides((s) =>
            box(
                c,
                x,
                y + rise / 2,
                z + (s * d) / 4,
                w,
                0.13,
                Math.hypot(d / 2, rise) + 0.08,
                0,
                s * Math.atan2(rise, d / 2)
            )
        );
    }

    if (slug === "1602") {
        // 871. Two visible faces of the projecting clock tower.
        kit.root.rotation.y -= 0.61;
        // Fine slanted rain across the front of the battlements.
        const drops = new Float32Array(420 * 6);
        for (let i = 0; i < drops.length; i += 6) {
            const x = rand() * 32 - 16,
                y = rand() * 17,
                z = rand() * 10 + 2;
            drops.set([x, y, z, x + 0.07, y - 0.38, z], i);
        }
        const geometry = new kit.T.BufferGeometry();
        geometry.setAttribute(
            "position",
            new kit.T.BufferAttribute(drops.slice(), 3)
        );
        const rain = new kit.T.LineSegments(
            geometry,
            new kit.T.LineBasicMaterial({
                color: 0xe8f2ff,
                transparent: true,
                opacity: 0.24,
                depthWrite: false,
            })
        );
        kit.root.add(rain);
        kit.root.userData.update = (time) => {
            const pos = geometry.attributes.position;
            for (let i = 0; i < pos.count; i += 2) {
                const y =
                    ((drops[i * 3 + 1] + 17 - ((time * 7) % 17)) % 17) - 4;
                pos.setY(i, y);
                pos.setY(i + 1, y - 0.38);
            }
            pos.needsUpdate = true;
        };

        const stone = "b39496",
            trim = "d4b9af",
            shade = "826978";
        function facade(x, z, width, depth, h, bays, tower = false) {
            block(stone, x, z, width, h, depth);
            for (const y of [0.31, 1.72, h - 1.55, h - 0.48, h])
                box(
                    y === h ? trim : shade,
                    x,
                    y,
                    z,
                    width + 0.1,
                    0.085,
                    depth + 0.1
                );
            box(shade, x, h + 0.01, z, width - 0.17, 0.09, depth - 0.17);
            for (let f = 0; f < 4; f++) {
                const a = (f * PI) / 2,
                    span = f % 2 ? depth : width;
                function detail(c, u, y, w, t, offset = 0.03, roll = 0) {
                    const v = (f % 2 ? width : depth) / 2 + offset;
                    box(
                        c,
                        x + cos(a) * u + sin(a) * v,
                        y,
                        z + cos(a) * v - sin(a) * u,
                        w,
                        t,
                        0.075,
                        a,
                        0,
                        roll
                    );
                }
                if (tower) {
                    const n = Math.round(span / 0.58);
                    for (let i = 0; i < n; i++)
                        detail(
                            stone,
                            span * ((i + 0.5) / n - 0.5),
                            h + 0.19,
                            (span / n) * 0.76,
                            0.4,
                            -0.04
                        );
                }
                if (f === 2 || (!tower && f !== 0)) continue;
                function lancet(u, base, w, t) {
                    detail(shade, u, base + t / 2, w, t);
                    detail(ink, u, base + t / 2, w * 0.71, t - 0.09, 0.062);
                    sides((s) => {
                        detail(
                            trim,
                            u + (s * w) / 2,
                            base + t / 2,
                            0.044,
                            t,
                            0.09
                        );
                        detail(
                            trim,
                            u + (s * w) / 4,
                            base + t + w * 0.19,
                            0.055,
                            w * 0.68,
                            0.09,
                            s * 0.9
                        );
                    });
                }
                const count = f % 2 ? 2 : bays;
                for (let i = 0; i < count; i++) {
                    const u = span * ((i + 0.5) / count - 0.5);
                    lancet(u, 0.52, 0.23, 0.82);
                    const t = h - 3.98;
                    sides((s) => {
                        lancet(u + s * 0.156, 1.99, 0.255, t);
                        detail(
                            trim,
                            u + s * 0.226,
                            2.17 + t,
                            0.06,
                            0.61,
                            0.11,
                            s * 0.88
                        );
                    });
                    detail(trim, u, 2.05 + t, 0.14, 0.14, 0.09, PI / 4);
                    if (!tower || f || i !== 1)
                        lancet(u, h - 1.27, 0.16, tower ? 0.53 : 0.18);
                }
            }
        }
        facade(-6.2, -1.7, 10, 3.3, 5.25, 8);
        facade(5.65, -1.7, 10, 3.3, 5.03, 9);
        facade(-1, 0, 4.1, 4.2, 6.87, 3, true);
        facade(6.9, 0.02, 1.75, 1.86, 5.82, 1, true);
        facade(10.1, 0.02, 1.75, 1.86, 5.82, 1, true);
        for (const x of [-7, -4, 2, 4])
            facade(x, -3.6, 1.85, 1.65, 5.65, 1, true);
        box(shade, -1, 5.86, 2.15, 1.12, 1.01, 0.1);
        roundel(ink, -1, 5.86, 2.23, 0.48);
        roundel("e7ccaf", -1, 5.86, 2.27, 0.415);
        circle(12, 0.345, (x, y, a) =>
            box(ink, x - 1, y + 5.86, 2.31, 0.03, 0.08, 0.03, 0, 0, -a)
        );
        box(ink, -1, 6, 2.33, 0.04, 0.32, 0.025);
        box(ink, -0.89, 5.81, 2.34, 0.25, 0.042, 0.025, 0, 0, -0.4);
        return true;
    }

    if (slug === "eye") {
        // 1393, 971. Split plateau with a narrow cleft facing the water.
        disk("76a5ab", 0, -0.07, 0, 10, 0.26);
        function shelf(x, z, r, h) {
            circle(13, r * 0.71, (u, v, a, i) => {
                const radius = r * (0.37 + rand() * 0.1),
                    top = h + rand() * 0.15;
                disk(
                    i % 3 ? "71999a" : "628989",
                    x + u,
                    top / 2,
                    z + v,
                    radius,
                    top
                );
                disk(
                    i % 4 ? "518563" : "61936c",
                    x + u,
                    top + 0.045,
                    z + v,
                    radius + 0.018,
                    0.13
                );
                for (let j = 0; j < 4; j++)
                    put(
                        "cone",
                        "274f40",
                        x + u + rand() * 0.45,
                        top + 0.19,
                        z + v,
                        0.047,
                        0.22 + rand() * 0.18,
                        0.05
                    );
            });
            disk("518563", x, h / 2, z, r * 0.59, h + 0.17);
        }
        shelf(0, -6, 3.6, 6.5);
        shelf(-5, -3.7, 2.85, 6);
        shelf(5, -3.8, 3.1, 6.35);
        shelf(-5, 0.65, 2.26, 4.9);
        shelf(5.45, 0.9, 2.35, 5.28);
        shelf(-3.65, 4, 2.15, 2.53);
        shelf(3.95, 4.45, 1.33, 2.93);
        shelf(-1.92, 5.9, 1.15, 1.83);
        const shell = "b4d1d0";
        disk(shell, 0, 1.93, 0, 1.79, 3.92);
        put("cap", shell, 0, 3.88, 0, 1.79, 1.38, 1.79);
        disk("8eacad", 0, 4.81, 0, 1.38, 0.1);
        put("cap", "e1ece6", 0, 4.84, 0, 1.34, 0.46, 1.34);
        disk("779999", 0, 3.76, 0, 1.81, 0.055);
        circle(28, 1.79, (x, z, a, i) => {
            box("39515a", x, 3.12, z, 0.12, 0.055, 0.04, a);
            if (i % 2 === 0)
                put(
                    "cone",
                    "718e96",
                    x * 0.96,
                    4.29,
                    z * 0.96,
                    0.09,
                    0.38,
                    0.09
                );
            if (i % 4 === 0) {
                const r = i % 8 ? 0.26 : 0.56,
                    h = i % 8 ? 3.74 : 2.11;
                disk(shell, x, h / 2, z, r, h);
                put("cap", shell, x, h, z, r, r * 1.34, r);
            }
        });
        box(shell, 2.36, 1.62, 0.45, 1.75, 0.19, 0.42);
        disk(shell, 3, 1.28, 0.45, 0.23, 2.56);
        put("cap", shell, 3, 2.56, 0.45, 0.23, 0.32, 0.23);
        return true;
    }
    if (slug === "shield") {
        // 1264, 735, 1323. Parapet road and recessed flat gatehouse roof.
        const masonry = "a57470",
            lip = "d8997c";
        kit.root.rotation.y -= 0.38;
        block(masonry, 0, 5, 3.6, 4.1, 16);
        box("efb485", 0, 4.12, 5, 3.56, 0.08, 16);
        sides((s) => {
            block(masonry, s * 7, -3.8, 11, 4.1, 3.6);
            for (const z of [-5.5, -2.1])
                box(lip, s * 7, 4.32, z, 11, 0.47, 0.23);
            box(lip, s * 1.7, 4.32, 5, 0.24, 0.49, 16);
            for (let z = 0; z < 13; z += 2.6)
                box(
                    "89595c",
                    s * 1.81,
                    3.29,
                    z,
                    0.32,
                    1.62,
                    0.38,
                    0,
                    0,
                    -s * 0.16
                );
            box(lip, s * 2.36, 5.82, -2.8, 0.25, 0.32, 4);
        });
        block("bb8474", 0, -2.8, 5, 5.67, 4);
        for (const z of [-4.7, -0.9]) box(lip, 0, 5.82, z, 5, 0.32, 0.2);
        arch(0, 4.14, -0.74, 1.03, 1.24);
        return true;
    }

    if (slug === "doomstadt" || slug === "doomgard") {
        // 648 and 619. The two keeps have different rooflines and surrounds.
        const grove = slug === "doomstadt",
            stone = grove ? "b7b998" : "6994a6";
        const roof = grove ? "42595a" : "985b80";
        function turret(x, z, h, r, point) {
            disk(stone, x, h / 2 - 0.1, z, r, h + 0.2);
            disk(stone, x, h - 0.21, z, r * 1.12, 0.32);
            circle(10, r, (u, v, a) => {
                box(ink, x + u, h - 0.86, z + v, 0.105, 0.45, 0.05, a);
                if (!point)
                    box(stone, x + u, h + 0.13, z + v, 0.31, 0.3, 0.19, a);
            });
            if (point)
                put(
                    "cone",
                    roof,
                    x,
                    h + r * 1.14,
                    z,
                    r * 1.18,
                    r * 2.32,
                    r * 1.18
                );
        }
        block(stone, 0, -3, 7, 4.3, 4);
        for (let x = -3; x <= 3; x++) arch(x, 3, -0.96, 0.33, 0.89);
        sides((s) => {
            turret(s * 3.6, -3, 5.52, 0.97, true);
            block(stone, s * 4, 0, 0.54, 2.74, 6);
            block(stone, s * 2.46, 2.8, 3.1, 2.68, 0.6);
            turret(s * 4, 2.8, 3.6, 0.78, !grove);
            turret(s * 1, 2.84, 3.1, 0.55, false);
        });
        if (grove) {
            for (const [x, z] of [
                [-5, -1],
                [5.8, 1],
                [-1, -6],
            ]) {
                // Trunks rising through the enclosure, with exposed roots.
                disk("3d5244", x, 5, z, 1.15, 10.4);
                circle(8, 1.48, (u, v, a, i) => {
                    rock("465d49", x + u, 0.45, z + v, 0.55, 0.82, 1.65, a);
                    put(
                        "disk",
                        "35493d",
                        x + u * 0.84,
                        6 + (i % 3),
                        z + v * 0.84,
                        0.59,
                        5,
                        0.59,
                        a,
                        0.58
                    );
                });
            }
            for (let i = 0; i < 3; i++) {
                block(stone, -2, 1 - i * 1.72, 2.58, 2.96, 1.72);
                gable("8f5245", -2, 2.96, 1 - i * 1.72, 2.84, 1.87, 0.75);
            }
        } else {
            block(stone, -2, -3, 2.4, 5.68, 2.7);
            gable(roof, -2, 5.68, -3, 2.76, 3, 0.97);
            turret(1.6, -4, 7, 0.52, false);
            put("dome", "+bcffdf", 1.6, 7.4, -4, 0.42, 0.42, 0.42);
            block(stone, -1, 4.4, 2.8, 2.1, 3);
            arch(-1, 0.04, 5.94, 0.68, 1.44);
        }
        return true;
    }

    if (slug === "kun-lun") {
        // 896. Paired tiled halls along an oval and a long enclosed court.
        box("cbb699", 0, 0.01, 0, 15, 0.27, 16);
        put("disk", "e8ceb4", 0, 0.17, 2, 2, 0.1, 1.77);
        put("ring", "657853", 0, 0.28, 2, 2, 1.8, 2, 0, PI / 2);
        sides((s) => {
            for (let i = 0; i < 3; i++) {
                const x = s * 5.68,
                    z = 3 - i * 4.3,
                    h = i === 1 ? 4.8 : 3;
                block("eed0a6", x, z, 3.52, h, 4);
                for (let y = 1; y < h - 0.5; y += 1.64) {
                    for (let j = -1; j <= 1; j++)
                        arch(x + j, y, z + 2.04, 0.41, 0.91);
                    box("764344", x, y - 0.26, z, 3.63, 0.14, 4.1);
                    for (let j = -1; j <= 1; j++)
                        box(ink, s * 3.91, y + 0.43, z + j, 0.07, 0.83, 0.37);
                }
                put("roof", "a35553", x, h + 0.64, z, 3.15, 1.38, 3.32);
                for (let j = -7; j <= 7; j++) {
                    const f = j / 8;
                    const run = Math.hypot(1.88, 1.78 * f);
                    sides((k) =>
                        box(
                            "793c41",
                            x + f * 1.34,
                            h + 0.66,
                            z + k * 1.41,
                            0.052,
                            0.064,
                            Math.hypot(run, 1.38),
                            Math.atan2(1.78 * f, k * 1.88),
                            Math.atan2(1.38, run)
                        )
                    );
                }
                sides((k) =>
                    box("e4bf91", x + k * 2.2, h + 0.17, z, 0.12, 0.12, 4.87)
                );
                disk("684436", s * 2.72, 1.25, z, 0.045, 2.5);
                box("ba2048", s * 2.72 + 0.28, 2.19, z, 0.58, 0.46, 0.055);
            }
            for (let i = 0; i < 21; i++)
                rock("567755", s * 1.17, 0.44, -1 - i * 0.29, 0.29, 0.53, 0.34);
        });
        return true;
    }

    if (slug === "egyptia") {
        // 681, 684. Ochre stepped houses and barred gate.
        for (let i = -4; i <= 4; i++) {
            const x = i * 2.9,
                h = 2.6 + rand() * 3.2;
            block("ae7749", x, -5, 3, h, 3.4);
            box("cd9561", x, h, -5, 3.11, 0.21, 3.55);
            for (let j = -1; j <= 1; j++)
                arch(x + j * 0.74, h - 1.21, -3.25, 0.34, 0.73);
            if (Math.abs(i) < 2) continue;
            block("c59259", x, -1, 2.88, 2.64, 3.7);
            arch(x, 0.02, 0.89, 0.75, 1.41);
            for (let j = -2; j <= 2; j++)
                box("664533", x + j * 0.53, 2.26, 0.97, 0.13, 0.14, 0.53);
        }
        box("30232a", 0, 1.86, -2.95, 8.8, 3.82, 0.3);
        for (let i = -12; i <= 12; i++)
            box("806451", i * 0.35, 1.92, -2.59, 0.1, 4, 0.14);
        for (let i = 0; i < 4; i++)
            box("95775d", 0, 0.58 + i, -2.47, 8.9, 0.14, 0.14);
        for (let i = 0; i < 45; i++)
            rock(
                "9f704f",
                5 + rand() * 3,
                rand() * 0.62,
                1 + rand() * 3,
                0.76,
                0.47,
                0.58,
                rand()
            );
        return true;
    }

    if (slug === "westchester") {
        // 1229. Glazed street frontage, awning posts and distant red roofs.
        box("86818a", 0, 0, 0, 19, 0.2, 17);
        block("ae7855", -5.5, 0.25, 5.6, 5.24, 7);
        for (let i = -2; i <= 2; i++) {
            box("837fa7", -5.5 + i * 1.06, 4.23, 3.78, 0.98, 1.2, 0.09);
            box("746f94", -5.5 + i * 1.06, 1.52, 3.79, 0.96, 2.62, 0.1);
            box("898bb4", -2.66, 1.54, i * 1.31, 0.12, 2.68, 1.18);
            box("838ab5", -2.66, 4.23, i * 1.31, 0.12, 1.2, 1.18);
        }
        for (const y of [3.04, 5.22])
            box("d9aa79", -5.5, y, 0.25, 5.96, 0.22, 7.35);
        box("754935", -5.5, 3.16, 4.72, 5.78, 0.22, 2.32);
        for (const x of [-7.85, -3.24])
            disk("b67e53", x, 1.55, 5.59, 0.085, 3.1);
        block("c2ada5", 2, -5, 11, 3.22, 2);
        for (const y of [1, 2.38])
            box("9dbcc4", 2, y, -3.94, 10.72, 0.87, 0.11);
        block("e1d8c1", 4, -7, 6, 5.04, 3);
        gable("bc7972", 4, 5.04, -7, 6.45, 3.42, 1.23);
        block("e1d8c1", -1, -7, 1.35, 5.55, 1.35);
        put("roof", "bc7972", -1, 6, -7, 1.33, 1, 1.33);
        return true;
    }

    if (slug === "marville") {
        // 956. Arched enamel panel between capped brick piers.
        const brown = "78352e",
            cream = "fff1d7";
        sides((s) => {
            const x = s * 3.75;
            block(brown, x, 1, 1.26, 4.5, 1.23);
            for (let j = 0; j < 12; j++) {
                const n = j % 2 ? 2 : 3;
                for (let i = 0; i < n; i++)
                    box(
                        rand() < 0.5 ? "be5e42" : "a94937",
                        x + 1.26 * ((i + 0.5) / n - 0.5),
                        0.19 + j * 0.37,
                        1.62,
                        1.26 / n - 0.029,
                        0.341,
                        0.09
                    );
            }
            box(cream, x, 4.53, 1, 1.62, 0.23, 1.62);
            put("roof", cream, x, 4.83, 1, 1.12, 0.41, 1.12);
            put("dome", cream, x, 5.22, 1, 0.49, 0.49, 0.49);
            for (let i = 0; i < 24; i++)
                rock(
                    i % 3 ? "77b736" : "a3cf46",
                    s * (3.4 + rand() * 4),
                    rand() * 1.24,
                    rand() * 3 - 1,
                    0.81,
                    0.77,
                    0.78
                );
        });
        for (const [c, z, w] of [
            [brown, 1, 3.23],
            ["eba83e", 1.12, 3.11],
            [cream, 1.24, 2.93],
        ]) {
            box(c, 0, 2.05, z, w * 2, w - 0.62, 0.14);
            put("disk", c, 0, 3.07, z, w, 0.135, w * 0.51, 0, PI / 2);
        }
        // Stroke lettering stays legible when baked without textures.
        const letters = {
            M: "0004224440",
            A: "002440 1131",
            R: "000434433202 2240",
            V: "042044",
            I: "2024 1434 1030",
            L: "040040",
            E: "44040040 0232",
            W: "0410223044",
            C: "441403011040",
            O: "103041433414030110",
            T: "0444 2420",
        };
        function line(word, y, scale) {
            [...word].forEach((ch, i) => {
                for (const path of letters[ch].split(" ")) {
                    for (let j = 2; j < path.length; j += 2) {
                        const ax = +path[j - 2],
                            ay = +path[j - 1],
                            bx = +path[j],
                            by = +path[j + 1];
                        const x = (i - (word.length - 1) / 2) * 6;
                        box(
                            "562d3b",
                            (x + (ax + bx) / 2 - 2) * scale,
                            y + (ay + by) * scale * 0.77,
                            1.343,
                            scale * Math.hypot(bx - ax, (by - ay) * 1.54) +
                                0.026,
                            scale * 0.48,
                            0.045,
                            0,
                            0,
                            Math.atan2((by - ay) * 1.54, bx - ax)
                        );
                    }
                }
            });
        }
        line("WELCOME", 3.39, 0.069);
        line("TO", 2.84, 0.062);
        line("MARVILLE", 1.53, 0.114);
        return true;
    }

    if (slug === "apocalypse") {
        // 719. Nested metal ribs torn open above the rubble ramp.
        sides((s) => {
            for (let i = 0; i < 5; i++) {
                const x = s * (6 + rand() * 2),
                    z = 3 - i * 2.6;
                block(
                    i % 2 ? "617477" : "859085",
                    x,
                    z,
                    3.2,
                    6 + rand() * 5,
                    2.6
                );
                for (let j = -2; j <= 2; j++)
                    box("455657", x + j * 0.52, 4, z + 1.34, 0.13, 7, 0.14);
            }
            for (let i = 0; i < 58; i++) {
                const x = s * (1.84 + rand() * 3.9);
                box(
                    i % 3 ? "927655" : "665549",
                    x,
                    rand() * (Math.abs(x) - 1.5) * 0.66,
                    rand() * 8 - 3,
                    1.68,
                    0.41,
                    0.68,
                    rand() * 3,
                    rand(),
                    rand() * 2 - 1
                );
            }
        });
        for (let i = 0; i < 24; i++)
            box(
                "c7ad82",
                0,
                i * 0.112,
                5 - i * 0.33,
                3 + rand() * 0.61,
                0.22,
                0.49,
                rand() * 0.08
            );
        for (let level = 0; level < 7; level++) {
            const radius = 5.5 - level * 0.49,
                z = -3.6 - level * 0.51;
            for (let i = -25; i <= 25; i++) {
                const a = i * 0.06;
                const x = sin(a) * radius,
                    y = cos(a) * radius + level * 1.11 - 1.8;
                if (y < 0) continue;
                box(
                    i % 5 ? "627879" : "272f38",
                    x,
                    y,
                    z,
                    radius * 0.061,
                    2.4,
                    1.34,
                    0,
                    0,
                    -a
                );
                box(
                    "35494e",
                    x,
                    y,
                    z + 0.71,
                    radius * 0.064,
                    0.24,
                    0.19,
                    0,
                    0,
                    -a
                );
                if (i % 5 === 0)
                    for (let k = 1; k <= 3; k++)
                        box(
                            "a3b6ae",
                            x + sin(a) * k * 0.23,
                            y + cos(a) * k * 0.23,
                            z + 0.69,
                            0.16,
                            0.074,
                            0.075,
                            0,
                            0,
                            -a
                        );
            }
        }
        // Dark opening and bent ends of the cladding.
        roundel("111723", 0, 3.98, -2.65, 1.53, 0.33);
        circle(15, 1.5, (x, y, a, i) => {
            box(
                i % 3 ? "809996" : "45575c",
                x,
                3.98 + y,
                -2.53,
                0.24,
                0.24 + rand() * 0.64,
                0.39,
                0,
                rand() * 0.85,
                -a
            );
        });
        return true;
    }
    return false;
}
