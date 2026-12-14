import { terrain } from "./terrain.js";
// All dimensions are local to the site. Rebuilding a site preserves the same terrain.
export function landscape(T, index) {
    const root = new T.Group();
    let seed = 9001 + index;
    const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const { sin, cos, hypot, PI, max, min, abs } = Math;
    const tau = PI * 2;
    const [doom, hero, magnet, village, , tower] = [0, 1, 2, 3, 4, 5].map(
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
        ["76294c", "ec8ca4", "ad4369", "ffda63"],
        ["225449", "9fbf60", "457a64", "35dbce"],
        ["715953", "ba805a", "724c54", "ffcb6c"],
        ["244a63", "67bdc7", "455181", "fff2af"],
    ][index];
    const [dark, light, stone, shine] = palette;
    const level = tower ? 0.03 : magnet ? -0.14 : doom ? -0.29 : -1;
    function lowland(x, z) {
        const r = hypot(x, z);
        const variation =
            0.46 * sin(x * 0.84 + sin(z * 0.4) * 2) +
            0.38 * cos(z * 1.17 + x * 0.42) +
            0.16 * sin(3 * x - z * 1.9);
        const rise = min(1, max(0, (r - 4) * 0.38));
        const hills = village ? 1.4 : tower ? 0.08 : doom ? 1 : 0.45;
        const bridge =
            doom && z > 0 && z < 12 ? min(1, max(0, (abs(x) - 1.3) * 1.4)) : 1;
        return (
            rise *
            (bridge * (variation * hills + 0.42 * sin(0.2 * x + 0.4 * z)) -
                (1 - bridge) * 0.65)
        );
    }
    const relief = terrain(
        T,
        root,
        ["doombase", "herobase", "magneto", "village", "denver", "tower"][
            index
        ],
        index,
        dark,
        light,
        stone,
        lowland
    );
    if (doom || magnet || tower) {
        box(tower ? "2c90ac" : "+" + shine, 0, level - 0.05, 0, 125, 0.1, 125);
    }
    for (let i = 0; i < (doom ? 650 : 120); i++) {
        const a = rand() * tau,
            r = 5 + rand() ** 2 * 27;
        const x = sin(a) * r,
            z = cos(a) * r,
            y = relief(x, z);
        const size = 0.04 + rand() ** 3 * (r < 14 ? 0.55 : 1.35);
        if (y > level && !(doom && abs(x) < 1.7 && z > 0)) {
            rock(x, y, z, size, rand() < 0.65 ? stone : dark);
        }
    }
    const ink = "192137",
        iron = "424863",
        brass = "d99446",
        snow = "f4edcd";
    const mint = "+53ffb7",
        cyan = "+58ebff",
        amber = "+ffe190";
    if (doom) {
        const green = "166556";
        // The curtain wall runs between the keeps. A stepped exterior follows
        // the basalt apron and leaves only the gatehouse open to the causeway.
        around(12, 5.45, (x, z, a, i) => {
            if (!i) return;
            box(ink, x, 0.62, z, 2.98, 3.1, 0.88, a);
            box(green, x, 2.12, z, 3.03, 0.31, 1.1, a);
            box(brass, x, 2.32, z, 3.01, 0.08, 1.12, a);
            for (let j = -3; j <= 3; j++) {
                const u = x + j * 0.405 * cos(a),
                    v = z - j * 0.405 * sin(a);
                box(iron, u, 2.49, v, 0.26, 0.36, 0.72, a);
                if (j % 2 === 0)
                    box(
                        mint,
                        u + sin(a) * 0.45,
                        1.46,
                        v + cos(a) * 0.45,
                        0.057,
                        0.47,
                        0.055,
                        a
                    );
            }
            for (const sign of [-1, 1]) {
                const u = x + sign * 1.15 * cos(a),
                    v = z - sign * 1.15 * sin(a);
                box(
                    "343848",
                    u + 0.51 * sin(a),
                    0.83,
                    v + 0.51 * cos(a),
                    0.53,
                    3.35,
                    0.79,
                    a,
                    -0.29
                );
            }
        });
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
            around(8, r * 0.78, (dx, dz, a, i) => {
                const spire = i % 2 ? 1.02 : 1.66;
                disk(iron, x + dx, h + 0.35, z + dz, r * 0.18, 0.98, "oct");
                disk(
                    green,
                    x + dx,
                    h + 0.77 + spire / 2,
                    z + dz,
                    r * 0.21,
                    spire,
                    "cone"
                );
                disk(
                    brass,
                    x + dx,
                    h + 0.77 + spire,
                    z + dz,
                    0.028,
                    0.4,
                    "oct"
                );
            });
            around(
                8,
                r * 0.93,
                (dx, dz, a) => {
                    for (let j = 0; j < 4; j++)
                        box(
                            j % 3 ? "+fbad57" : mint,
                            x + dx,
                            h - 1.12 - j * 0.37,
                            z + dz,
                            0.079,
                            0.19,
                            0.048,
                            a
                        );
                },
                PI / 8
            );
        }
        keep(0, -0.65, 7.12, 2.01);
        around(
            6,
            4.96,
            (x, z, a, i) =>
                keep(x, z, [3.64, 4.82, 5.74, 5.74, 4.82, 3.64][i], 1.09),
            PI / 6
        );
        disk("27534d", 0, 8.2, -0.65, 1.03, 1.18, "taper");
        disk(brass, 0, 9.32, -0.65, 0.54, 1.32, "cone");
        box(ink, 0, 1.6, 4.74, 3.14, 3.28, 1.42);
        box(green, 0, 3.33, 4.74, 3.51, 0.34, 1.69);
        box("080d18", 0, 1.32, 5.5, 1.59, 2.6, 0.16);
        for (const k of [-1, 1]) {
            box(iron, k * 1.1, 1.5, 5.52, 0.53, 3.14, 0.66);
            box(mint, k * 0.79, 1.26, 5.79, 0.065, 2.48, 0.06);
            box(mint, k * 0.4, 2.68, 5.79, 0.067, 0.94, 0.06, 0, 0, k * 1.07);
            box(brass, k * 1.1, 3.29, 5.52, 0.66, 0.21, 0.76);
            disk(green, k * 1.1, 3.96, 5.52, 0.43, 1.21, "cone");
            for (let j = 0; j < 6; j++) {
                const z = 6 + j * 0.95;
                box(ink, k * 1.27, 0.19, z, 0.24, 0.96, 0.28);
                box(brass, k * 1.27, 0.69, z, 0.27, 0.06, 0.31);
                disk(mint, k * 1.27, 0.84, z, 0.069, 0.27, "oct");
            }
        }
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
        const plasma = "+ff82e2";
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
        // Cantilevered wings leave the underside and the worm fields visible.
        const steel = "92b8ce",
            shadow = "132538";
        disk(steel, 0, 1.25, 0, 2.1, 2.7, "taper");
        disk(shadow, 0, 2.7, 0, 1.75, 0.42, "oct");
        disk(steel, 0, 3.58, 0, 2.35, 1.55, "oct");
        disk(shadow, 0, 4.39, 0, 2.45, 0.14, "oct");
        disk(steel, 0, 4.84, 0, 1.94, 0.83, "oct");
        for (const side of [-1, 1]) {
            const x = side * 3.28;
            box(shadow, x, 4, 0, 2.54, 0.89, 7.5);
            box(steel, x, 4.5, 0, 2.67, 0.27, 7.64);
            for (let j = 0; j < 12; j++) {
                const z = j * 0.61 - 3.36;
                box("5d8399", x, 3.52, z, 2.3, 0.22, 0.48);
                box(cyan, x, 3.39, z, 1.44, 0.04, 0.065);
                box(steel, x + side * 1.28, 4, z, 0.17, 0.77, 0.49);
                box(shadow, x + side * 1.38, 4, z, 0.06, 0.48, 0.33);
                box("cee2df", x, 4.69, z, 1.9, 0.13, 0.5);
            }
            box(ink, x, 4, 3.78, 2.28, 0.68, 0.08);
            for (let j = -2; j <= 2; j++)
                box(cyan, x + j * 0.39, 4, 3.84, 0.25, 0.08, 0.05);
            for (let j = 0; j < 4; j++) {
                const h = 1.8 - j * 0.41;
                box(steel, x, 4.67 + h / 2, j - 2, 1.25, h, 0.88);
                box(shadow, x, 4.57 + h, j - 2, 1.29, 0.09, 0.93);
            }
        }
        around(16, 1.72, (x, z, a) =>
            box(steel, x, 1.48, z, 0.22, 2.63, 0.21, a, -0.32)
        );
        for (let j = 0; j < 6; j++)
            disk(
                j % 2 ? shadow : steel,
                0,
                5.26 + j * 0.17,
                0,
                1.66 - j * 0.16,
                0.18,
                "oct"
            );
        disk(cyan, 0, 6.33, 0, 0.48, 0.17);
        for (let j = 0; j < 170; j++) {
            const x = rand() * 18 - 9,
                z = rand() * 18 - 9;
            put(
                "bud",
                j % 2 ? "b54a76" : "df7792",
                x,
                relief(x, z),
                z,
                0.33,
                0.24,
                0.71,
                rand() * tau
            );
        }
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
