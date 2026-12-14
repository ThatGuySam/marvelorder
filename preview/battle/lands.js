// All dimensions are local to the site. Rebuilding a site preserves the same terrain.
export function landscape(T, index) {
    const root = new T.Group();
    let seed = 9001 + index;
    const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const { sin, cos, hypot, PI, max, min, abs } = Math;
    const tau = PI * 2;
    const [doom, hero, magnet, village, denver, tower] = [0, 1, 2, 3, 4, 5].map(
        (n) => n === index
    );
    const batches = new Map();
    const part = new T.Object3D();
    // A leading + marks self-lit glass, vents, and beacons.
    function put(shape, color, x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0) {
        const key = (color.startsWith("+") ? "+" : "") + shape;
        if (!batches.has(key)) {
            batches.set(key, []);
        }
        part.position.set(x, y, z);
        part.scale.set(w, h, d);
        part.rotation.set(pitch, yaw, roll, "YXZ");
        part.updateMatrix();
        batches
            .get(key)
            .push([
                part.matrix.clone(),
                new T.Color("#" + color.replace("+", "")),
            ]);
    }
    function box(...args) {
        put("box", ...args);
    }
    function disk(c, x, y, z, r, h, type = "drum") {
        put(type, c, x, y, z, r, h, r);
    }
    function around(n, r, cb, offset = 0) {
        for (let i = 0; i < n; i++) {
            const a = offset + (i * tau) / n;
            cb(sin(a) * r, cos(a) * r, a, i);
        }
    }
    const rock = (x, y, z, r, c) =>
        put(
            "stone",
            c,
            x,
            y,
            z,
            r,
            r * (0.45 + rand()),
            r * 0.82,
            rand() * tau,
            rand(),
            rand()
        );
    const palette = [
        ["623642", "c47752", "422639", "ff6518"],
        ["966545", "ffc983", "94564b", "4fc8ef"],
        ["422340", "aa5377", "4b2f5f", "f96dba"],
        ["225449", "9fbf60", "457a64", "35dbce"],
        ["715953", "ba805a", "724c54", "ffcb6c"],
        ["244a63", "67bdc7", "455181", "fff2af"],
    ][index];
    const [dark, light, stone, shine] = palette;
    const base = new T.Color("#" + dark);
    const high = new T.Color("#" + light);
    const far = new T.Color("#" + stone);
    const level = tower ? 0.03 : magnet ? -0.14 : doom ? -0.29 : -1;
    function relief(x, z) {
        const r = hypot(x, z);
        const variation =
            0.46 * sin(x * 0.84 + sin(z * 0.4) * 2) +
            0.38 * cos(z * 1.17 + x * 0.42) +
            0.16 * sin(3 * x - z * 1.9);
        const ridge = max(0, min(1, (r - 17) / 14));
        const rise = min(1, max(0, (r - (denver ? 11 : 4)) * 0.38));
        const hills = village ? 2.1 : tower ? 0.16 : 1;
        return (
            rise * (variation * hills + 0.42 * sin(0.2 * x + 0.4 * z)) +
            ridge *
                (2.2 +
                    3 * sin(x * 0.35 + z * 0.09) +
                    3 * cos(z * 0.36) +
                    2 * variation) *
                (village ? 1.45 : 1)
        );
    }
    // Quadratic spacing reserves most facets for the close foreground.
    const steps = 180;
    const ground = new T.PlaneGeometry(1, 1, steps, steps);
    const pos = ground.attributes.position;
    const pigment = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
    function axis(v) {
        return v * (23 + abs(v) * 52) + (rand() - 0.5) * 0.15;
    }
    for (let i = 0; i < pos.count; i++) {
        const x = axis(pos.getX(i) * 2),
            z = axis(-pos.getY(i) * 2);
        const r = hypot(x, z);
        const y = relief(x, z);
        const col = base
            .clone()
            .lerp(
                high,
                min(
                    1,
                    max(
                        0,
                        0.44 +
                            0.25 * sin(0.52 * x + 0.23 * z) +
                            y * 0.27 +
                            rand() * 0.14
                    )
                )
            );
        col.lerp(far, min(1, max(0, (r - 16) / 12)));
        col.multiplyScalar(0.43 + 0.57 * min(1, max(0, (r - 3) * 0.35)));
        pos.setXYZ(i, x, y, z);
        pigment.setXYZ(i, col.r, col.g, col.b);
    }
    ground.setAttribute("color", pigment);
    ground.computeVertexNormals();
    const terrain = new T.Mesh(
        ground,
        new T.MeshStandardMaterial({ vertexColors: true, flatShading: true })
    );
    terrain.receiveShadow = true;
    root.add(terrain);
    if (doom || magnet || tower) {
        box(tower ? "2c90ac" : "+" + shine, 0, level - 0.05, 0, 125, 0.1, 125);
    }
    for (let i = 0; i < 850; i++) {
        const a = rand() * tau,
            r = (denver ? 12 : 5) + rand() ** 2 * 27;
        const x = sin(a) * r,
            z = cos(a) * r,
            y = relief(x, z);
        const size = 0.04 + rand() ** 3 * (r < 14 ? 0.55 : 1.35);
        if (y > level && !(doom && abs(x) < 1.7 && z > 0)) {
            rock(x, y, z, size, rand() < 0.65 ? stone : dark);
        }
    }
    around(65, 31, (x, z, a) => {
        const r = 1 + rand() ** 2 * 6;
        put(
            "stone",
            stone,
            x,
            relief(x, z) - 1,
            z,
            r,
            3 + rand() * 9,
            r * 1.4,
            a,
            0.2
        );
    });
    const ink = "192137",
        iron = "424863",
        brass = "d99446",
        snow = "f4edcd";
    const mint = "+53ffb7",
        cyan = "+58ebff",
        amber = "+ffe190";
    if (doom) {
        const green = "22645d";
        disk(ink, 0, 0.42, 0, 5, 0.9, "oct");
        disk(green, 0, 1, 0, 4.65, 0.45, "oct");
        disk(iron, 0, 1.35, 0, 3.95, 0.55, "oct");
        disk(ink, 0, 2, 0, 3.5, 1.15, "oct");
        disk(mint, 0, 2.39, 0, 3.54, 0.09, "oct");
        disk(green, 0, 2.73, 0, 3.87, 0.51, "oct");
        around(
            24,
            3.35,
            (x, z, a) => {
                box(iron, x, 1.94, z, 0.35, 1.35, 0.54, a);
            },
            PI / 24
        );
        function keep(x, z, h, r) {
            disk(ink, x, h * 0.5, z, r, h, "oct");
            disk(green, x, h - 0.45, z, r * 1.1, 0.72, "oct");
            disk(brass, x, h - 0.1, z, r * 1.14, 0.14, "oct");
            disk(iron, x, h + 0.2, z, r * 0.92, 0.55, "taper");
            around(8, r * 0.94, (dx, dz, a) => {
                box(
                    green,
                    x + dx,
                    h * 0.52,
                    z + dz,
                    r * 0.41,
                    h * 0.76,
                    r * 0.23,
                    a
                );
                box(
                    mint,
                    x + dx * 1.14,
                    h * 0.64,
                    z + dz * 1.14,
                    r * 0.09,
                    h * 0.43,
                    0.06,
                    a
                );
                box(ink, x + dx, h + 0.22, z + dz, r * 0.32, 0.97, r * 0.35, a);
            });
            disk(mint, x, h + 0.52, z, r * 0.52, 0.12);
        }
        keep(0, -0.65, 6.6, 1.66);
        around(
            6,
            4.22,
            (x, z, a, i) =>
                keep(x, z, [3.4, 4.65, 5.4, 5.8, 4.6, 3.3][i], 0.84),
            PI / 6
        );
        disk("27534d", 0, 7.69, -0.65, 0.74, 1.1, "taper");
        disk(brass, 0, 8.64, -0.65, 0.43, 0.98, "cone");
        box(ink, 0, 1.51, 4.04, 2.18, 3.03, 1.3);
        box(green, 0, 2.94, 4.04, 2.57, 0.31, 1.6);
        box(mint, 0, 1.24, 4.72, 1.51, 2.28, 0.11);
        box("0c2029", 0, 1.17, 4.82, 1.34, 2.19, 0.12);
        box(iron, 0, -0.46, 8, 2.62, 1.3, 6.6);
        for (let i = 0; i < 15; i++) {
            box(i % 2 ? ink : green, 0, 0.2, 5 + i * 0.42, 2.6, 0.15, 0.4);
            for (const s of [-1, 1]) {
                box(mint, s * 1.15, 0.29, 5 + i * 0.42, 0.05, 0.035, 0.29);
            }
        }
        for (let i = 0; i < 240; i++) {
            const x = rand() * 26 - 13,
                z = rand() * 26 - 13;
            if (relief(x, z) < level) {
                rock(x, level + rand() ** 3 * 2, z, 0.025, "+ffb34a");
            }
        }
    }
    if (hero) {
        around(23, 22, (x, z) => {
            const r = 1.5 + rand() * 3;
            for (let j = 0; j < 8; j++) {
                disk(
                    ["a96350", "d89362", "f4c983", "b37a54"][j % 4],
                    x,
                    j * 0.74 - 1,
                    z,
                    r * (1 - j * 0.06 + 0.1 * rand()),
                    0.82,
                    "oct"
                );
            }
        });
        function dome(x, z, r, h) {
            disk(iron, x, h / 2 - 0.24, z, r, h + 0.52);
            disk(snow, x, h * 0.43, z, r * 1.06, h * 0.78);
            disk("216099", x, h, z, r * 1.07, 0.54);
            disk(cyan, x, h + 0.2, z, r * 1.08, 0.06);
            disk("d6ecf4", x, h + 0.42, z, r * 1.18, 0.25);
            put("globe", "429add", x, h + 0.52, z, r, 0.74 * r, r);
            around(18, r * 1.06, (dx, dz, a) => {
                box(snow, x + dx, h, z + dz, 0.09, 0.6, 0.12, a);
                box(iron, x + dx, h * 0.42, z + dz, 0.12, h * 0.56, 0.08, a);
            });
        }
        dome(0, -0.5, 3, 3.3);
        dome(-3.65, 1, 1.65, 1.65);
        dome(3.65, 1, 1.65, 1.65);
        dome(0, 3.1, 1.35, 1.12);
        for (const s of [-1, 1]) {
            const x = s * 3.54,
                h = s === 1 ? 5.5 : 7;
            disk(iron, x, h / 2, -2.32, 0.28, h);
            disk(snow, x, h * 0.44, -2.32, 0.51, h * 0.84, "taper");
            disk(snow, x, h, -2.32, 1, 0.55);
            disk("186099", x, h + 0.37, -2.32, 0.87, 0.28);
            disk(snow, x, h + 0.58, -2.32, 0.96, 0.16);
            disk(ink, x, h + 1, -2.32, 0.04, 0.9);
            disk("+ff6244", x, h + 1.46, -2.32, 0.086, 0.14);
        }
        box("35536e", 0, 0.24, 5.9, 1.5, 0.19, 3.4, 0, 0.18);
        for (let i = 0; i < 9; i++) {
            box(cyan, 0, 0.57 - i * 0.055, 4.6 + i * 0.3, 1.35, 0.055, 0.07);
        }
    }
    if (magnet) {
        const violet = "764da8",
            ruby = "bf356b",
            plasma = "+ff82e2";
        for (let i = 0; i < 110; i++) {
            const a = rand() * tau,
                r = 4 + rand() * 10;
            const x = sin(a) * r,
                z = cos(a) * r;
            const baseY = relief(x, z) - 0.25;
            let px = x,
                pz = z;
            for (let j = 0; j < 7; j++) {
                const tilt = 0.58 * sin(a * 12 + j * 0.68);
                const dx = 0.21 * cos(a) * sin(tilt),
                    dz = -0.21 * sin(a) * sin(tilt);
                const width = 0.17 - 0.017 * j;
                put(
                    "bud",
                    j === 6 ? plasma : "e3749e",
                    px + dx * 0.5,
                    baseY + 0.18 * j,
                    pz + dz * 0.5,
                    width,
                    0.19,
                    width,
                    a,
                    0,
                    -tilt
                );
                px += dx;
                pz += dz;
            }
        }
        disk(ink, 0, 0.36, 0, 3.5, 0.74, "oct");
        disk(violet, 0, 1.3, 0, 3.1, 1.28, "taper");
        disk(plasma, 0, 2, 0, 1.6, 0.12);
        disk(ink, 0, 4, 0, 1.44, 4);
        disk(ruby, 0, 6, 0, 1.93, 1.14, "taper");
        disk(plasma, 0, 6.62, 0, 0.84, 0.14);
        disk(ink, 0, 7.28, 0, 0.84, 1.2, "cone");
        around(12, 1.39, (x, z, a, i) => {
            box(i % 2 ? plasma : violet, x, 3.96, z, 0.25, 3.24, 0.24, a);
            box(ink, x * 1.45, 1.45, z * 1.45, 0.34, 3, 0.6, a, -0.33);
        });
        for (const s of [-1, 1]) {
            put("ring", ruby, 0, 4.32, 0, 4.1, 4.1, 4.1, 0.46, s * 0.46);
            put("ring", plasma, 0, 4.32, 0, 3.68, 3.68, 3.68, 0.46, s * 0.46);
            put("ring", violet, 0, 4.32, 0, 3.19, 3.19, 3.19, 0.46, -s * 0.46);
            disk(ink, s * 3.61, 1.98, -s * 1.8, 0.65, 4.05, "taper");
        }
        around(17, 5.45, (x, z, a) =>
            rock(x, 3 + 0.8 * cos(a * 3), z, 0.12 + 0.3 * rand(), violet)
        );
    }
    function tree(x, y, z, r) {
        disk("583742", x, y + r * 0.62, z, r * 0.11, r * 1.44, "oct");
        for (let j = 0; j < 4; j++) {
            const a = j * 2.4;
            put(
                "stone",
                ["145b50", "398956", "78ac4e", "b6c654"][j],
                x + 0.26 * r * sin(a),
                y + r * (1.12 + 0.23 * j),
                z + 0.26 * r * cos(a),
                r * 0.58,
                r * 0.56,
                r * 0.61,
                a
            );
        }
    }
    if (village) {
        const tile = "c95b3f";
        function hut(x, z, r, a) {
            const y = relief(x, z);
            disk("774f3c", x, y - 0.82, z, r * 1.13, 1.88, "oct");
            disk("ffe0a1", x, y + 0.72 * r, z, r, 1.44 * r, "oct");
            disk("873d3e", x, y + 1.42 * r, z, 1.34 * r, 0.14 * r, "oct");
            disk(tile, x, y + 1.8 * r, z, 1.36 * r, 0.72 * r, "taper");
            disk("ffc365", x, y + 2.36 * r, z, 0.75 * r, 0.83 * r, "cone");
            disk(brass, x, y + 2.85 * r, z, 0.06 * r, 0.61 * r);
            around(8, r * 0.96, (dx, dz, angle, i) => {
                box(
                    "744535",
                    x + dx,
                    y + 0.76 * r,
                    z + dz,
                    0.098 * r,
                    1.37 * r,
                    0.1 * r,
                    angle
                );
                const b = angle + PI / 8;
                box(
                    i === a ? ink : amber,
                    x + sin(b) * r * 0.93,
                    y + (i === a ? 0.56 : 0.87) * r,
                    z + cos(b) * r * 0.93,
                    0.45 * r,
                    (i === a ? 1.08 : 0.45) * r,
                    0.06 * r,
                    b
                );
            });
        }
        hut(-1.25, -1.4, 1.73, 0);
        hut(2.2, -0.35, 1.22, 7);
        hut(-3.25, 1.75, 1, 2);
        hut(3.85, 2.17, 0.78, 6);
        around(13, 7, (x, z, a, i) => {
            if (z < 3) {
                hut(x, z, 0.68 + rand() * 0.59, (i + 4) % 8);
            }
        });
        for (let i = 0; i < 240; i++) {
            const a = rand() * tau,
                r = 7 + rand() * 20;
            const x = sin(a) * r,
                z = cos(a) * r;
            if (z < 5 || abs(x) > 4) {
                tree(x, relief(x, z), z, 0.45 + rand() * 1.6);
            }
        }
        for (let i = 0; i < 26; i++) {
            const z = 1 + i * 0.28,
                x = 0.46 * sin(z);
            disk("dcb47d", x, relief(x, z) + 0.04, z, 0.39, 0.09, "oct");
        }
        for (let i = 0; i < 17; i++) {
            box(
                ["f95e36", "ffc42c", "168a97"][i % 3],
                -3 + i * 0.4,
                2.4 + 0.012 * (i - 8) ** 2,
                1.6,
                0.34,
                0.45,
                0.035,
                0,
                0.15
            );
        }
    }
    if (denver) {
        const street = "343849";
        for (const turn of [0, PI / 2]) {
            box(street, 0, turn ? 0.059 : 0.057, 0, 21, 0.1, 2.45, turn);
            for (let i = -10; i <= 10; i++) {
                if (abs(i) > 1) {
                    box(
                        "ffda68",
                        i * cos(turn),
                        0.118,
                        -i * sin(turn),
                        0.58,
                        0.018,
                        0.05,
                        turn
                    );
                }
            }
        }
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                box("b6ada1", sx * 5.85, 0.17, sz * 5.85, 9.2, 0.17, 9.2);
                box("789960", sx * 6, 0.25, sz * 6, 8.16, 0.12, 8.16);
                for (let k = 0; k < 4; k++) {
                    const x = sx * (3.8 + (k % 2) * 4.13),
                        z = sz * (3.8 + Math.floor(k / 2) * 4.13);
                    const levels =
                        sz === 1 && sx === 1 ? 2 : 3 + Math.floor(rand() * 4);
                    const h = levels * 0.78 + 0.44;
                    box(
                        ["af5c47", "c28463", "944842", "b9784e"][k],
                        x,
                        h * 0.5,
                        z,
                        3.24,
                        h,
                        3.24
                    );
                    box("ddd1b3", x, h, z, 3.47, 0.2, 3.47);
                    box(street, x, h + 0.11, z, 3.13, 0.08, 3.13);
                    box(
                        "898893",
                        x + 0.45,
                        h + 0.35,
                        z - 0.41,
                        0.67,
                        0.46,
                        0.85
                    );
                    around(4, 1.63, (dx, dz, a) => {
                        for (let j = 0; j < levels; j++) {
                            for (let n = -2; n <= 2; n++) {
                                const wx = x + dx + n * 0.61 * cos(a),
                                    wz = z + dz - n * 0.61 * sin(a);
                                box(
                                    rand() > 0.67 ? amber : ink,
                                    wx,
                                    0.78 + 0.77 * j,
                                    wz,
                                    0.35,
                                    0.46,
                                    0.06,
                                    a
                                );
                                box(
                                    snow,
                                    wx,
                                    0.52 + 0.77 * j,
                                    wz,
                                    0.46,
                                    0.065,
                                    0.14,
                                    a
                                );
                            }
                        }
                    });
                }
                for (let j = 0; j < 4; j++) {
                    tree(sx * 1.84, 0.24, sz * (2 + j * 2.5), 0.91);
                }
                disk(ink, 1.52 * sx, 1.04, 1.52 * sz, 0.043, 1.8);
                disk(amber, 1.52 * sx, 2, 1.52 * sz, 0.14, 0.26);
                for (let n = 0; n < 3; n++) {
                    const x = (3 + n * 2.5) * sx,
                        z = 0.81 * sz;
                    box(
                        [snow, "b73333", "377298"][n],
                        x,
                        0.35,
                        z,
                        1.16,
                        0.29,
                        0.58
                    );
                    box(ink, x, 0.56, z, 0.62, 0.23, 0.55);
                    for (const s of [-1, 1]) {
                        put(
                            "drum",
                            ink,
                            x + s * 0.36,
                            0.24,
                            z,
                            0.14,
                            0.64,
                            0.14,
                            0,
                            PI / 2
                        );
                    }
                }
            }
        }
    }
    if (tower) {
        const gold = "f2ad46",
            pearl = "fff8de";
        for (let j = 0; j < 9; j++) {
            disk(
                j % 3 === 2 ? gold : pearl,
                0,
                0.12 + j * 0.15,
                0,
                5 - j * 0.31,
                0.16
            );
        }
        disk(iron, 0, 4, 0, 1.53, 5.52);
        around(16, 1.66, (x, z, a, i) => {
            const h = i % 2 ? 4.72 : 6.26;
            box(pearl, x, 1.3 + h / 2, z, 0.43, h, 0.5, a, -0.105);
            box(gold, x * 1.2, 1.3 + h / 2, z * 1.2, 0.1, h, 0.1, a, -0.105);
            disk(gold, x * 1.38, 1.58 + h, z * 1.38, 0.3, 0.75, "cone");
        });
        disk(gold, 0, 6.43, 0, 1.93, 0.33);
        disk(pearl, 0, 6.8, 0, 2.12, 0.53, "taper");
        put("globe", amber, 0, 7.85, 0, 0.87, 0.87, 0.87);
        put("ring", gold, 0, 7.85, 0, 1.37, 1.37, 1.37, 0.52);
        around(10, 6.2, (x, z, a, i) => {
            const h = 1.5 + (i % 3);
            disk(pearl, x, h * 0.5, z, 0.53, h, "taper");
            disk(gold, x, h + 0.24, z, 0.27, 0.51, "cone");
        });
        around(100, 9, (x, z, a) =>
            rock(x * rand() * 2, 1 + rand() * 6, z * rand() * 2, 0.041, amber)
        );
    }
    const shapes = {
        box: () => new T.BoxGeometry(),
        drum: () => new T.CylinderGeometry(1, 1, 1, 32),
        oct: () => new T.CylinderGeometry(1, 1, 1, 8),
        taper: () => new T.CylinderGeometry(0.49, 1, 1, 12),
        cone: () => new T.ConeGeometry(1, 1, 12),
        bud: () => new T.SphereGeometry(1, 7, 4),
        globe: () => new T.SphereGeometry(1, 16, 10),
        stone: () => new T.IcosahedronGeometry(),
        ring: () => new T.TorusGeometry(1, 0.043, 8, 72),
    };
    for (const [name, items] of batches) {
        const glow = name.startsWith("+");
        const geometry = shapes[name.replace("+", "")]();
        const material = glow
            ? new T.MeshBasicMaterial()
            : new T.MeshStandardMaterial({ roughness: 0.78, metalness: 0.12 });
        const mesh = new T.InstancedMesh(geometry, material, items.length);
        items.forEach(([matrix, color], i) => {
            mesh.setMatrixAt(i, matrix);
            mesh.setColorAt(i, color);
        });
        mesh.castShadow = mesh.receiveShadow = !glow;
        root.add(mesh);
    }
    return root;
}
