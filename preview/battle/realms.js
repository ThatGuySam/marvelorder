import { terrain } from "./terrain.js";
// Domain names follow the Secret Wars #2 map. The scenes are original interpretations.
const atlas = [
    [
        "greenland",
        "Greenland",
        "A crater lake lies deep in the gamma jungle.",
        "416439 6d9132 283b29 c8ff31",
    ],
    [
        "dystopia",
        "Dystopia",
        "Broken towers surround the Maestro’s citadel.",
        "746449 e0b269 36363d ffb440",
    ],
    [
        "apocalypse",
        "Domain of Apocalypse",
        "An immense stepped monument dominates a barren plain.",
        "573c56 6e8fb0 25283b ff3251",
    ],
    [
        "egyptia",
        "Egyptia",
        "A pair of obelisks marks the road to the pyramids.",
        "c08449 f9cf7b 7c422c 56efff",
    ],
    [
        "valley-doom",
        "Valley of Doom",
        "A frontier town stands between sandstone mesas.",
        "b46037 eab577 623632 ffe395",
    ],
    [
        "spider-island",
        "Spider-Island",
        "Webs stretch from rooftop to rooftop across the island.",
        "304350 899baa 323443 e1f8ff",
    ],
    [
        "regency",
        "The Regency",
        "A gilded high-rise overlooks orderly city blocks.",
        "61586c bcc9da 453953 ffd661",
    ],
    [
        "1602",
        "King James’ England · 1602",
        "Timber houses crowd the streets beneath a clock tower.",
        "64703f f0dca3 553633 ffd763",
    ],
    [
        "weirdworld",
        "Weirdworld",
        "Waterfalls spill from islands suspended above the forest.",
        "435a65 8fab57 4b3057 72edff",
    ],
    [
        "kun-lun",
        "K’un-Lun",
        "A long stair climbs to a mountain temple.",
        "657e88 f8eee0 8b3432 ffc849",
    ],
    [
        "utopolis",
        "Utopolis",
        "White colonnades line a hilltop plaza.",
        "768c83 fff0d4 36699b 75ffff",
    ],
    [
        "new-mars",
        "New Mars",
        "A bubble colony sits among red dust and craters.",
        "b34833 eed7bb 6c2625 6affc6",
    ],
    [
        "doomgard",
        "Doomgard",
        "A hall of gold stands above an elevated causeway.",
        "456373 e1ac50 434055 b8f4ff",
    ],
    [
        "avalon",
        "Higher Avalon",
        "A castle rises from a lake in the green hills.",
        "436346 d4cbaa 384a7c ffce79",
    ],
    [
        "arachnia",
        "Arachnia",
        "A web spans the treetops of a violet forest.",
        "423052 b67687 241d42 ffbfe8",
    ],
    [
        "marville",
        "Marville",
        "Bright cottages and a water tower flank the town green.",
        "789e4b ffe095 3372af fff4af",
    ],
    [
        "eye",
        "The Eye of Agamotto",
        "Concentric circles hang above a remote sanctuary.",
        "62435e f5b955 372445 5bffc9",
    ],
    [
        "doomstadt",
        "Doomstadt",
        "Castle Doom towers over the capital’s green rooftops.",
        "445448 c7cdbe 1c413d 8affbd",
    ],
    [
        "city",
        "The City",
        "Two skylines face each other across a divide.",
        "54607a 99cde1 323264 f467be",
    ],
    [
        "warzone",
        "The Warzone",
        "A broken road ends at the Divide.",
        "834338 af9690 493839 ffa549",
    ],
    [
        "quack",
        "New Quack City",
        "A yellow cab crosses a checkerboard plaza.",
        "537a91 fcc151 204873 9cffff",
    ],
    [
        "far-east",
        "The Far East",
        "Red gates trace a path through flowering trees.",
        "747f52 d34e35 453754 ffe4a4",
    ],
    [
        "flame",
        "Valley of Flame",
        "Lava pours through a volcanic jungle.",
        "57392f 97372a 302732 ff7015",
    ],
    [
        "hydra",
        "The Hydra Empire",
        "Green industrial stacks enclose a red-lit square.",
        "233f3b 55966e 173238 ff4142",
    ],
    [
        "hala",
        "Hala Field",
        "Runway lights guide the approach to a control tower.",
        "657268 e7d4ab 3b5058 fcde89",
    ],
    [
        "monarchy",
        "The Monarchy of M",
        "A crimson palace opens onto a reflecting pool.",
        "674367 d64853 422954 ffc157",
    ],
    [
        "sentinel",
        "Sentinel Territories",
        "Purple foundries loom over a network of conduits.",
        "504459 a15a9f 31375f ff5371",
    ],
    [
        "wastelands",
        "The Wastelands",
        "An empty highway winds past the remains of a settlement.",
        "9c6035 e4a556 55382e ffe57f",
    ],
    [
        "mutopia",
        "Mutopia",
        "A garden city curves around a silver spire.",
        "3a7873 c5e7d9 275165 69ffe0",
    ],
    [
        "westchester",
        "Westchester",
        "A tree-lined drive leads to the mansion.",
        "50743b a54b39 393444 ffd179",
    ],
    [
        "killville",
        "Killville",
        "Red neon signs crowd a narrow street.",
        "373749 725278 281d38 ff335a",
    ],
    [
        "arcadia",
        "Arcadia",
        "A white seaside temple overlooks turquoise water.",
        "248797 f8eed9 356080 ffe393",
    ],
    [
        "limbo",
        "Limbo",
        "A burning portal opens among the shattered buildings of Inferno.",
        "571f37 782838 291a34 ff641b",
    ],
    [
        "deadlands",
        "The Deadlands",
        "A ruined chapel stands in a neglected graveyard.",
        "4e5341 938d71 362b3c b4fa76",
    ],
    [
        "perfection",
        "Perfection",
        "Identical steel pylons repeat across a machine landscape.",
        "434c58 bbc6d5 242835 ff3b37",
    ],
    [
        "xandar",
        "New Xandar",
        "An alien hive rises from a sea of jagged rock.",
        "483652 9873b0 2e1c38 e8ff65",
    ],
    [
        "shield",
        "The Shield",
        "Follow the narrow parapet to the gatehouse high above the southern wastes.",
        "965647 b88374 533749 ffb14f",
    ],
    [
        "attilan",
        "New Attilan",
        "Long banners frame the Inhumans’ fortress as it floats above Manhattan.",
        "173650 58839a 122337 7fefff",
        "Manhattan",
    ],
    [
        "monster-metropolis",
        "Monster Metropolis",
        "Look beneath Manhattan for a hidden settlement lit by lanterns in the rock.",
        "202039 693d61 342736 ff9437",
        "Manhattan",
    ],
    [
        "earth-311",
        "Earth-311",
        "A harbor in the world of Marvel 1602. Compare its timber houses with King James’ England.",
        "326484 b78158 40263d ffc96b",
        "Related",
    ],
    [
        "earth-1610",
        "Earth-1610",
        "The Ultimate Universe’s Manhattan waterfront and the Triskelion.",
        "296887 a3b9c8 304565 81ebff",
        "Related",
    ],
    [
        "ta-lo",
        "Ta-Lo",
        "A lakeside village shelters beneath steep green peaks.",
        "268582 d64734 293f43 ffe496",
        "Related",
    ],
    [
        "battlerealm",
        "Battlerealm",
        "A narrow bridge connects the arena to a lone orange tree.",
        "4a4059 f7d6a1 5b4964 ffb03f",
        "Related",
    ],
    [
        "swamp",
        "The Swamp",
        "Exposed roots and trailing moss shelter a maze of turquoise channels.",
        "294c3d bba354 283746 94ffff",
        "1984",
    ],
    [
        "twisted-plains",
        "Twisted Plains",
        "A maze of folded red rock drops away into steep ravines.",
        "762336 ef6246 441c35 ffb53d",
        "1984",
    ],
];
export const realms = atlas.map(([id, name, caption, , era = "2015"]) => [
    id,
    name,
    caption,
    era,
]);

export function realm(T, slug) {
    const index = atlas.findIndex((row) => row[0] === slug);
    const [land, wall, dark, sun] = atlas[index][3].split(" "),
        glow = "+" + sun;
    const gold = "eeb04a",
        white = "f4edce",
        wood = "794131",
        green = "54914d";
    let seed = 8421 + index;
    const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const { sin, cos, PI, abs } = Math,
        turn = PI * 2;
    const root = new T.Group(),
        part = new T.Object3D(),
        batches = new Map();
    root.rotation.y = 0.54;
    const shapes = {
        box: () => new T.BoxGeometry(),
        cap: () => new T.SphereGeometry(1, 32, 12, 0, turn, 0, PI / 2),
        rib: () => new T.TorusGeometry(1, 0.013, 5, 24, PI),
        stone: () => new T.IcosahedronGeometry(),
        dome: () => new T.SphereGeometry(1, 16, 10),
        disk: () => new T.CylinderGeometry(1, 1, 1, 32),
        roof: () => new T.CylinderGeometry(0.2, 1, 1, 4).rotateY(PI / 4),
        peak: () => new T.CylinderGeometry(0.27, 1, 1, 8),
        cone: () => new T.ConeGeometry(1, 1, 10),
        ring: () => new T.TorusGeometry(1, 0.033, 6, 48),
    };
    function put(
        shape,
        c,
        x,
        y,
        z,
        w,
        h = w,
        d = w,
        yaw = 0,
        pitch = 0,
        roll = 0
    ) {
        const key = (c.startsWith("+") ? "+" : "") + shape;
        if (!batches.has(key)) batches.set(key, []);
        part.position.set(x, y, z);
        part.scale.set(w, h, d);
        part.rotation.set(pitch, yaw, roll, "YXZ");
        part.updateMatrix();
        batches
            .get(key)
            .push([part.matrix.clone(), new T.Color("#" + c.replace("+", ""))]);
    }
    const box = (...args) => put("box", ...args);
    const disk = (c, x, y, z, r, h) => put("disk", c, x, y, z, r, h, r);
    const rock = (...args) => put("stone", ...args);
    const circle = (n, r, fn) => {
        for (let i = 0; i < n; i++) {
            const a = (i * turn) / n;
            fn(r * sin(a), r * cos(a), a, i);
        }
    };
    const sides = (fn) => [-1, 1].forEach(fn);
    function tree(x, z, s, c = green, y = 0) {
        put("peak", wood, x, y + s, z, 0.23 * s, 2.2 * s, 0.23 * s);
        circle(7, 0.68 * s, (u, v, a, i) => {
            box(
                wood,
                x + u * 0.59,
                y + s * 1.6,
                z + v * 0.59,
                0.13 * s,
                1.3 * s,
                0.13 * s,
                a,
                0.72
            );
            rock(
                i % 3 ? c : c === green ? "81b550" : "ffbe4d",
                x + u,
                y + s * (2 + rand() * 0.45),
                z + v,
                0.94 * s,
                0.72 * s,
                0.85 * s,
                a
            );
        });
        rock(c, x, y + 2.74 * s, z, s, 0.73 * s, s);
    }
    function island(x, z, r, y, c) {
        put("peak", dark, x, y - r * 0.64, z, r, r * 1.25, r, 0, PI);
        circle(19, r * 0.77, (u, v, a) =>
            rock(
                dark,
                x + u,
                y - r * 0.32,
                z + v,
                r * 0.33,
                r * (0.38 + rand() * 0.24),
                r * 0.32,
                a
            )
        );
        disk(c, x, y - 0.1, z, r, 0.22);
    }
    const sea = [
        "earth-311",
        "arcadia",
        "ta-lo",
        "earth-1610",
        "spider-island",
    ].includes(slug);
    const forest = [
        "greenland",
        "weirdworld",
        "arachnia",
        "flame",
        "ta-lo",
        "1602",
        "avalon",
        "far-east",
        "westchester",
        "marville",
        "mutopia",
    ].includes(slug);
    if (slug !== "battlerealm") {
        if (sea) disk("75914f", 0, -0.1, -3, 7, 0.24);
        const urban = [
            "regency",
            "city",
            "dystopia",
            "limbo",
            "killville",
            "quack",
            "warzone",
            "spider-island",
            "earth-1610",
            "hydra",
            "monarchy",
            "mutopia",
            "doomstadt",
            "arcadia",
            "attilan",
        ].includes(slug);
        const mars = slug === "new-mars";
        const mountains = (!urban && !sea) || slug === "ta-lo";
        if (!mountains || sea) disk(land, 0, -0.62, 0, 86, 1);
        const elevation = mountains
            ? terrain(
                  T,
                  root,
                  slug,
                  index,
                  sea ? "285c50" : land,
                  mars ? "ff9155" : forest ? "91af5b" : wall,
                  dark
              )
            : () => -0.12;
        if (urban) {
            for (let row = 0; row < 3; row++)
                for (let i = -11; i <= 11; i++) {
                    const h = 2 + rand() * (6 + row * 3);
                    const x = i * 3.1 + row,
                        z = -12 - row * 4;
                    box(i % 3 ? dark : wall, x, h * 0.5 - 0.2, z, 2.65, h, 2.8);
                    for (let y = 0.4; y < h - 0.28; y += 1.25)
                        box(i % 4 ? wall : glow, x, y, z + 1.41, 2, 0.08, 0.08);
                }
            if (!sea)
                for (let i = -2; i <= 2; i++) {
                    box(dark, i * 5, -0.11, 0, 1.5, 0.035, 28);
                    box(dark, 0, -0.11, i * 5, 34, 0.035, 1.5);
                }
        }
        circle(160, 10, (x, z, a, i) => {
            const r = 1 + rand() * 1.1;
            if (forest && (!sea || z < 0))
                tree(
                    x * r,
                    z * r,
                    rand() * (z > 5 ? 0.42 : 1.35) + 0.46,
                    i % 4 ? green : "36806a",
                    elevation(x * r, z * r) - 0.09
                );
            else if (!sea && !urban && !mars)
                rock(
                    i % 4 ? land : dark,
                    x * r,
                    elevation(x * r, z * r) - 0.03,
                    z * r,
                    0.3 + rand(),
                    0.1 + rand() ** 3 * 0.84,
                    0.78,
                    a
                );
        });
        if (!urban || sea)
            for (let i = 0; i < (mars ? 980 : 210); i++) {
                const x = rand() * 34 - 17,
                    z = rand() * 30 - 12;
                if (mars) {
                    const scale = 0.023 + rand() ** 4 * 0.24;
                    rock(
                        i % 3 ? "933822" : "632e27",
                        x,
                        elevation(x, z),
                        z,
                        scale,
                        scale * (0.29 + rand() * 0.5),
                        scale * 0.84,
                        rand() * turn,
                        rand()
                    );
                } else if (sea)
                    box(
                        i % 3 ? "5ab9bd" : "8ededa",
                        x,
                        -0.112,
                        z,
                        rand() * 1.6,
                        0.012,
                        0.06
                    );
                else
                    rock(
                        i % 4 ? land : dark,
                        x,
                        elevation(x, z),
                        z,
                        0.04 + rand() * 0.28,
                        0.05 + rand() * 0.13,
                        0.25,
                        rand() * turn
                    );
            }
    }
    function steps(x, z, n, w, rise = 0.17, y = 0) {
        for (let i = 0; i < n; i++)
            box(
                i % 2 ? white : "c7b392",
                x,
                y + (rise * (i + 1)) / 2 - 0.07,
                z - i * 0.37,
                w,
                rise * (i + 1) + 0.14,
                0.4
            );
    }
    function house(x, z, s, c = wall, roof = dark, y = 0) {
        box(c, x, y + s, z, 2.4 * s, 2.12 * s, 1.93 * s);
        put("roof", roof, x, y + 2.45 * s, z, 2.13 * s, s, 1.79 * s);
        box(wood, x + 0.75 * s, y + 2.55 * s, z, 0.29 * s, 1.2 * s, 0.29 * s);
        box(wood, x, y + 0.54 * s, z + s, 0.5 * s, 1.08 * s, 0.1 * s);
        for (let i = -2; i <= 2; i++) {
            box(
                wood,
                x + i * 0.56 * s,
                y + s,
                z + 0.99 * s,
                0.07 * s,
                2 * s,
                0.09 * s
            );
            if (i === 2) continue;
            box(
                glow,
                x + (i + 0.5) * 0.56 * s,
                y + 1.51 * s,
                z + 0.988 * s,
                0.35 * s,
                0.5 * s,
                0.05 * s
            );
        }
        box(wood, x, y + 1.1 * s, z + s, 2.4 * s, 0.1 * s, 0.1 * s);
    }
    function tower(x, z, h, r = 1, c = wall, y = 0) {
        disk(c, x, y + h / 2 - 0.08, z, r, h + 0.16);
        for (let i = 0; i < 3; i++)
            disk(
                i === 1 ? gold : dark,
                x,
                y + h - 0.4 + i * 0.21,
                z,
                r * 1.12,
                0.15
            );
        put("cone", dark, x, y + h + r, z, 1.36 * r, 2 * r, 1.36 * r);
        disk(gold, x, y + h + 2 * r, z, 0.06, 0.72);
        circle(10, r, (u, v, a) =>
            box(glow, x + u, y + h - 1.18, z + v, 0.17, 0.84, 0.05, a)
        );
    }
    function block(x, z, h, w = 1.8, c = wall, y = 0) {
        box(c, x, y + h / 2 - 0.12, z, w, h + 0.24, w);
        box(dark, x, y + h, z, w + 0.16, 0.18, w + 0.16);
        box(c, x, y + h + 0.24, z, w * 0.62, 0.36, w * 0.57);
        for (let i = 0.5; i < h - 0.15; i += 0.56) {
            const pane = rand() < 0.16 ? glow : dark;
            box(pane, x, y + i, z, w + 0.03, 0.25, w + 0.03);
        }
        sides((k) =>
            sides((j) =>
                box(
                    c,
                    x + k * w * 0.41,
                    y + h / 2,
                    z + j * w * 0.41,
                    w * 0.19,
                    h,
                    w * 0.19
                )
            )
        );
    }
    function skyline() {
        for (let i = -5; i <= 5; i++) {
            block(i * 2.4, -6, 2 + rand() * 6, 2, i % 2 ? wall : dark);
            if (abs(i) > 1) block(i * 2.4, -2.9, 1 + rand() * 3, 2);
        }
    }
    function pagoda(x, z, n, s, y = 0) {
        for (let i = 0; i < n; i++) {
            const r = s * (1 - i * 0.12),
                b = y + i * s * 1.5;
            box(wood, x, b + 0.71 * s, z, 2.5 * r, 1.45 * s, 2.5 * r);
            for (let j = -3; j <= 3; j++)
                box(
                    glow,
                    x + j * 0.35 * r,
                    b + 0.77 * s,
                    z + 1.26 * r,
                    0.24 * r,
                    0.79 * s,
                    0.055
                );
            sides((k) =>
                sides((l) => {
                    box(
                        "cb392a",
                        x + k * 1.38 * r,
                        b + 0.69 * s,
                        z + l * 1.38 * r,
                        0.19 * r,
                        1.5 * s,
                        0.19 * r
                    );
                    box(
                        gold,
                        x + k * 1.83 * r,
                        b + 1.48 * s,
                        z + l * 1.83 * r,
                        0.14,
                        0.62,
                        0.14,
                        0,
                        0,
                        -k * 0.65
                    );
                })
            );
            put("roof", dark, x, b + 1.68 * s, z, 2.76 * r, 0.83 * s, 2.76 * r);
            box(gold, x, b + 1.28 * s, z, 3.9 * r, 0.08, 3.9 * r);
        }
        disk(gold, x, y + n * 1.5 * s + 0.55 * s, z, 0.08, 1.5 * s);
    }
    function web(x, y, z, r) {
        for (let j = 1; j <= 6; j++)
            put("ring", glow, x, y, z, (r * j) / 6, (r * j) / 6, 0.23);
        circle(12, r, (u, v, a) =>
            box(glow, x + u * 0.5, y + v * 0.5, z, 0.037, r, 0.04, 0, 0, -a)
        );
    }
    switch (slug) {
        case "swamp":
            disk("279fac", 0, 0.01, 0, 33, 0.12);
            for (let j = 0; j < 38; j++) {
                const a = j * 2.4,
                    r = j === 0 ? 1.8 : 4 + rand() * 12;
                const x = sin(a) * r,
                    z = j === 0 ? -1.7 : cos(a) * r;
                if (z > 0 && abs(x) < 3) continue;
                const h = j === 0 ? 7.5 : 3 + rand() * 4;
                put("peak", "61412c", x, h / 2, z, h * 0.138, h, h * 0.138);
                for (let n = 0; n < 42; n++) {
                    const r = rand() * 2.4;
                    rock(
                        n % 3 ? "496437" : "778d45",
                        x + sin(n) * r,
                        h + rand() * 1.88 - 0.53,
                        z + cos(n) * r,
                        0.74,
                        0.48,
                        0.86,
                        n
                    );
                }
                circle(9, h * 0.181, (u, v, yaw, i) => {
                    put(
                        "peak",
                        i % 2 ? "805227" : "553326",
                        x + u * 0.78,
                        h * 0.12,
                        z + v * 0.78,
                        h * 0.046,
                        h * 0.42,
                        h * 0.051,
                        yaw,
                        -0.89
                    );
                    rock(
                        i % 2 ? "467044" : "698543",
                        x + u,
                        h - 0.42 + rand(),
                        z + v,
                        1.55,
                        1.15,
                        1.53,
                        yaw
                    );
                    const l = rand() * 3 + 0.72;
                    box(
                        "557344",
                        x + u * 1.7,
                        h - l / 2,
                        z + v * 1.7,
                        0.06,
                        l,
                        0.05
                    );
                    disk(
                        "42552f",
                        x + u * 1.54,
                        0.15,
                        z + v * 1.54,
                        0.03,
                        rand() * 0.97
                    );
                });
            }
            break;
        case "twisted-plains":
            // Sweep both cliff faces along a common winding riverbed. Carry
            // the mesh over the lip and back down into the surrounding hills.
            sides((k) => {
                const geo = new T.PlaneGeometry(1, 1, 48, 144);
                const pos = geo.attributes.position;
                for (let i = 0; i < pos.count; i++) {
                    const t = pos.getX(i) + 0.5,
                        z = pos.getY(i) * 37 - 6;
                    const bend = sin(z * 0.62) * 0.69 + sin(z * 1.73) * 0.24;
                    const crown =
                        5.8 +
                        1.27 * sin(z * 0.81 + k) +
                        0.65 * sin(z * 2.51) -
                        0.28 * z;
                    const y = Math.min(1, t * 1.54, (1 - t) * 4.5) * crown - 1;
                    const fold =
                        0.57 * sin(y * 0.81 + z * 0.5) +
                        0.13 * sin(z * 4.7 + y * 0.64) +
                        0.07 * rand();
                    const gap =
                        2.42 + 2.25 * t + Math.max(0, t - 0.65) * 15 + fold;
                    pos.setXYZ(i, bend + k * gap, y, z);
                }
                geo.computeVertexNormals();
                const cliff = new T.Mesh(
                    geo,
                    new T.MeshStandardMaterial({
                        color: k === 1 ? 0xb2352d : 0x942a39,
                        side: T.DoubleSide,
                    })
                );
                cliff.castShadow = cliff.receiveShadow = true;
                root.add(cliff);
            });
            break;
        case "attilan": {
            circle(44, 7.5, (x, z, a, i) => {
                const h = 0.49 + rand() * 1.6;
                box(i % 3 ? dark : wall, x, h / 2 - 0.12, z, 0.88, h, 1.15, a);
            });
            const cityEnd = new Map(
                [...batches].map(([key, items]) => [key, items.length])
            );
            put("peak", dark, 0, -0.91, 0, 5.58, 1.74, 5.58, 0, PI);
            for (let j = 0; j < 4; j++)
                disk(
                    j % 2 ? glow : wall,
                    0,
                    -1.8 + j * 0.39,
                    0,
                    1.53 + j * 0.91,
                    0.11
                );
            for (let j = 0; j < 5; j++)
                disk(j % 2 ? dark : wall, 0, j * 0.29, 0, 5.8 - 0.53 * j, 0.31);
            circle(36, 4.3, (x, z, a, i) => {
                const h = 3.9 - z * 0.62 + rand() * 1.6;
                box(dark, x, h / 2, z, 0.61, h, 1.46, a);
                box(wall, x, h / 2, z, 0.39, h + 0.14, 1.57, a);
                for (let j = 0; j < 3; j++)
                    box(
                        i % 4 ? dark : glow,
                        x + sin(a) * 0.81,
                        h - 0.27 - j * 0.15,
                        z + cos(a) * 0.81,
                        0.32,
                        0.06,
                        0.06,
                        a
                    );
            });
            disk(dark, 0, 4, 0, 1.64, 6);
            circle(32, 1.65, (x, z, a, i) => {
                box(wall, x, 4.45, z, 0.12, 4.4, 0.14, a);
                if (i % 2)
                    box(glow, x * 1.05, 4.74, z * 1.05, 0.04, 2.2, 0.04, a);
            });
            for (let j = 0; j < 9; j++)
                disk(
                    j === 5 ? glow : wall,
                    0,
                    6.45 + j * 0.28,
                    0,
                    1.85 - j * 0.16,
                    0.19
                );
            put("cone", wall, 0, 9.6, 0, 0.63, 3.8, 0.63);
            sides((k) => {
                const x = 2.23 * k;
                box("951135", x, 4.53, 2.62, 0.96, 5.6, 0.1);
                for (const edge of [-1, 1])
                    box(gold, x + edge * 0.43, 4.53, 2.7, 0.045, 5.6, 0.06);
                put("ring", gold, x, 3.7, 2.71, 0.36, 0.36, 1);
                box(dark, x, 7.41, 2.61, 1.45, 0.18, 0.22);
                disk(wall, x, 4, 2.45, 0.19, 8.2);
            });
            for (const [key, items] of batches)
                for (let j = cityEnd.get(key) ?? 0; j < items.length; j++)
                    items[j][0].elements[13] += 3.1;
            break;
        }
        case "monster-metropolis":
            disk(dark, 0, 17, 0, 47, 2);
            circle(64, 12, (x, z, a, i) => {
                const h = 1 + rand() * 9;
                put("cone", wall, x, 16 - h * 0.5, z, 1.4, h, 1.4, 0, PI);
                if (z < 4) house(x * 0.72, z * 0.72, 0.8, wall, dark);
            });
            circle(9, 4, (x, z, a) => {
                if (z > 3) return;
                tower(x, z, 3 + rand() * 3, 0.85);
                put("dome", glow, x, 1, z + 0.82, 0.22, 0.41, 0.22);
            });
            disk(glow, 0, -0.04, 0, 2, 0.1);
            break;
        case "earth-311":
            for (let j = -3; j <= 3; j++) {
                house(1.65 * j, -3 - Math.abs(j) * 0.28, 0.8 + rand() * 0.54);
                box(wood, j * 0.83, 0, 2, 0.77, 0.32, 6);
            }
            sides((k) => {
                const x = k * 4.1;
                put("peak", wood, x, 0.32, 3, 0.58, 1, 2, 0, PI);
                disk(dark, x, 2.4, 3, 0.065, 4.5);
                for (let i = 0; i < 2; i++)
                    box(
                        white,
                        x,
                        1.7 + i * 1.61,
                        3,
                        1.8 - i * 0.5,
                        1.36,
                        0.1,
                        k * 0.55
                    );
            });
            break;
        case "battlerealm":
            island(-3, 0, 4.8, 0, "b48760");
            island(5.25, 0, 2.2, 0.05, "699047");
            for (let i = 0; i < 9; i++) {
                const r = 2.25 + i * 0.26;
                circle(60, r, (x, z, a, j) => {
                    if ((z > 0 && abs(x) < 1.92) || (x > 0 && abs(z) < 0.78))
                        return;
                    const h = (i + 1) * 0.28;
                    box(
                        j % 4 ? wall : "ca976d",
                        x - 3,
                        h / 2,
                        z,
                        r * 0.108,
                        h,
                        0.32,
                        a
                    );
                });
            }
            circle(32, 4.34, (x, z, a, i) => {
                if ((z > 0 && abs(x) < 2) || (x > 0 && abs(z) < 0.88)) return;
                disk(wall, x - 3, 3.49, z, 0.21, 2.1);
                disk(gold, x - 3, 4.42, z, 0.27, 0.18);
                box(i % 3 ? wall : gold, x - 3, 4.74, z, 0.88, 0.43, 0.52, a);
            });
            for (let i = 0; i < 3; i++)
                put(
                    "ring",
                    i === 1 ? white : gold,
                    -3,
                    0.04,
                    0,
                    0.9 + i * 0.46,
                    0.9 + i * 0.46,
                    0.55,
                    0,
                    PI / 2
                );
            for (let i = 0; i <= 20; i++) {
                const x = 1.17 + i * 0.127,
                    y = 0.24 - 0.23 * sin((i * PI) / 20);
                box(wood, x, y, 0, 0.119, 0.09, 1.18);
                sides((k) => {
                    if (i % 5 === 0)
                        disk(wood, x, y + 0.31, k * 0.54, 0.049, 0.75);
                    box(
                        gold,
                        x,
                        y + 0.56,
                        k * 0.54,
                        0.14,
                        0.045,
                        0.045,
                        0,
                        0,
                        -0.28 * cos((i * PI) / 20)
                    );
                });
            }
            tree(5.35, 0, 1.72, "ff7321", 0.06);
            circle(55, 18, (x, z, a) =>
                rock(dark, x, -4 - rand() * 10, z, rand() * 2, rand() * 3, 2, a)
            );
            break;
        case "ta-lo":
            pagoda(0, -1, 3, 1.29);
            sides((k) => {
                pagoda(4.1 * k, -2, 1, 0.82);
                tree(k * 3, 1.5, 1.15, "ee9193");
            });
            for (let i = 0; i < 24; i++) {
                box(wood, 0, 0.2, 1.4 + i * 0.32, 1.8, 0.22, 0.3);
                if (i % 4 === 0)
                    sides((k) => {
                        disk(wood, k, 0.3, 1.4 + i * 0.32, 0.08, 1.35);
                        rock(glow, k, 1, 1.4 + i * 0.32, 0.18);
                    });
            }
            break;
        case "kun-lun":
            put("peak", land, 0, 1.5, -3, 6, 3, 6);
            box(dark, 0, 2.9, -3, 6, 0.3, 6);
            pagoda(0, -3, 3, 1.02, 3);
            steps(0, 5.5, 16, 2.9, 0.19);
            sides((k) => pagoda(k * 4, -0.5, 2, 0.78));
            break;
        case "far-east":
            for (let j = 0; j < 5; j++) {
                const z = 3 - j * 3;
                sides((k) => {
                    disk(wall, k * 1.86, 1.95, z, 0.22, 4.2);
                    disk(dark, k * 1.86, 0.45, z, 0.28, 1.1);
                    tree(k * (4 + rand() * 2), z, 1.5, "ff92ac");
                });
                box(wall, 0, 3.23, z, 4.75, 0.28, 0.29);
                box(dark, 0, 4, z, 5.8, 0.35, 0.57);
            }
            break;
        case "doomstadt":
        case "avalon":
        case "monarchy":
            if (slug !== "doomstadt") disk("306089", 0, -0.06, 0, 8, 0.14);
            disk(land, 0, 0.09, -2, 5, 0.42);
            box(wall, 0, 1.85, -2, 8.3, 3.5, 4.8);
            tower(0, -3, 7, 1.53);
            sides((k) => {
                tower(k * 3.75, -3, 5.51);
                tower(k * 3.4, 0.1, 4, 0.88);
                tower(k * 1.34, 0.5, 4.8, 0.68);
                if (slug === "doomstadt")
                    for (let i = 0; i < 4; i++)
                        house(k * (5.4 + i * 0.74), 2 - i * 2, 0.76);
            });
            box(dark, 0, 1.51, 0.55, 1.85, 3, 0.28);
            for (let i = -3; i <= 3; i++)
                box(gold, i * 0.24, 1.51, 0.74, 0.07, 2.82, 0.06);
            box("a29482", 0, 0.14, 4, 2.8, 0.35, 7);
            sides((k) => box(dark, k * 1.32, 0.41, 4, 0.22, 0.42, 7));
            if (slug === "monarchy")
                sides((k) =>
                    box(
                        gold,
                        k * 0.4,
                        4.25,
                        0.55,
                        0.19,
                        1.7,
                        0.26,
                        0,
                        0,
                        -k * 0.5
                    )
                );
            break;
        case "shield":
            // The uninterrupted cap and tiny door establish the wall's scale.
            for (let i = -25; i <= 25; i++) {
                const x = i * 2.4,
                    z = -1 - abs(x) * 0.16,
                    a = Math.sign(x) * 0.159;
                box(wall, x, 2.31, z, 2.46, 8.9, 2.63, a);
                box("ce957b", x, 6.73, z, 2.47, 0.19, 2.88, a);
                sides((k) =>
                    box(
                        dark,
                        x + k * sin(a) * 1.33,
                        6.9,
                        z + k * 1.33,
                        2.48,
                        0.21,
                        0.1,
                        a
                    )
                );
                box("906059", x, 5.36, z + 1.38, 0.41, 2.65, 0.53, a, -0.16);
            }
            box(wall, 0, 7, -1, 3.8, 2, 3.82);
            box("d79a80", 0, 8, -1, 4.04, 0.14, 4.01);
            box("372638", 0, 7.06, 0.93, 0.75, 0.55, 0.05);
            put("disk", "372638", 0, 7.32, 0.94, 0.38, 0.07, 0.38, 0, PI / 2);
            box(wall, 0, 3.04, 5, 2, 7.56, 9);
            sides((k) => box("d4a183", k * 0.96, 6.93, 5, 0.12, 0.26, 9));
            for (let j = 0; j < 3; j++) {
                disk(dark, 0.25 * j - 0.36, 6.94, 3 + 0.35 * j, 0.044, 0.23);
                put("dome", gold, 0.25 * j - 0.36, 7.09, 3 + 0.35 * j, 0.048);
            }
            break;
        case "1602":
        case "marville":
        case "valley-doom":
            if (slug === "valley-doom")
                circle(17, 7.8, (x, z) => {
                    if (abs(x) < 5.3) return;
                    x *= 0.91 + rand() * 0.36;
                    z += rand() * 1.8;
                    const h = 1 + rand() * 2.68;
                    disk("404e34", x, h * 0.45, z, 0.135, h);
                    sides((k) => {
                        const y = h * (0.34 + 0.15 * k);
                        box("505833", x + k * 0.22, y, z, 0.52, 0.18, 0.18);
                        disk("505833", x + k * 0.44, y + 0.31, z, 0.102, 0.72);
                    });
                });
            sides((k) => {
                for (let i = 0; i < 5; i++)
                    house(
                        k * (3 + (i % 2) * 1.18),
                        4 - i * 2.58,
                        0.95 + rand() * 0.26,
                        i % 2 ? wall : white
                    );
            });
            if (slug === "1602") {
                tower(0, -3, 5, 1.32);
                put("disk", white, 0, 3.61, -1.61, 0.83, 0.12, 0.83, 0, PI / 2);
                circle(12, 0.66, (x, z, a) =>
                    box(wood, x, 3.61 + z, -1.53, 0.05, 0.14, 0.06, 0, 0, -a)
                );
                box(wood, 0, 3.86, -1.5, 0.06, 0.55, 0.05);
                box(wood, 0.19, 3.61, -1.5, 0.43, 0.065, 0.04);
            } else {
                sides((k) =>
                    sides((j) =>
                        box(
                            wood,
                            k * 0.83,
                            1.8,
                            -3 + j * 0.83,
                            0.17,
                            3.88,
                            0.17
                        )
                    )
                );
                disk(wall, 0, 4.24, -3, 1.48, 1.88);
                put("cone", dark, 0, 5.6, -3, 1.72, 0.9, 1.72);
                if (slug === "valley-doom")
                    sides((k) => {
                        box(wood, k * 1.7, 1.5, 0, 0.15, 3.4, 0.15);
                        box(wood, 0, 3.2, 0, 4.2, 0.27, 0.27);
                    });
            }
            break;
        case "westchester":
            house(0, -2, 2.24);
            sides((k) => {
                house(k * 4, -1, 1.64);
                for (let j = 0; j < 6; j++) tree(k * 2.53, 2 + j * 1.9, 0.66);
            });
            box("d0b591", 0, -0.04, 5, 3, 0.15, 11);
            break;
        case "greenland":
        case "flame":
        case "xandar":
            for (let j = 0; j < 3; j++) {
                const x = (j - 1) * 5,
                    z = j === 1 ? -1 : -4,
                    h = slug === "greenland" ? 1.25 : j === 1 ? 5.3 : 3.4;
                put("peak", dark, x, h / 2 - 0.12, z, 4.4, h, 4.4);
                disk(glow, x, h - 0.1, z, 1.2, 0.1);
                circle(11, 1.2, (u, v, a, i) => {
                    rock(land, x + u, h, z + v, 0.52, 0.43, 0.58, a);
                    if (i % 3 === 0)
                        for (let n = 0; n < 13; n++) {
                            const r = 1.24 + n * 0.26;
                            rock(
                                glow,
                                x + r * sin(a),
                                h * (1 - n / 12),
                                z + r * cos(a),
                                0.29,
                                0.34,
                                0.33,
                                a
                            );
                        }
                });
                if (slug === "xandar")
                    circle(9, 2.2, (u, v, a) =>
                        put(
                            "cone",
                            wall,
                            x + u,
                            h,
                            z + v,
                            0.56,
                            3 + rand() * 3,
                            0.56,
                            a,
                            0.36
                        )
                    );
            }
            if (slug === "greenland") {
                disk(glow, 0, 0.04, 2, 3.6, 0.15);
                sides((k) => tree(k * 4, 2, 1.78));
            } else
                circle(110, 2, (x, z) =>
                    rock(glow, x * rand(), 4 + rand() * 4, z - 1, 0.045)
                );
            break;
        case "egyptia":
        case "apocalypse":
            for (let j = -1; j <= 1; j++) {
                const n = j === 0 ? 21 : 13;
                for (let i = 0; i < n; i++) {
                    const w = (n - i) * 0.43;
                    box(
                        i === n - 1
                            ? gold
                            : i % 4 === 1 && slug === "apocalypse"
                            ? glow
                            : wall,
                        j * 7,
                        i * 0.32,
                        -2 - abs(j) * 4,
                        w,
                        0.33,
                        w
                    );
                }
            }
            sides((k) => {
                put("peak", dark, k * 2.86, 2.33, 4, 0.51, 4.95, 0.51);
                put("cone", gold, k * 2.86, 5.12, 4, 0.23, 0.7, 0.23);
            });
            steps(0, 6, 12, 2, 0.21);
            break;
        case "weirdworld":
            circle(10, 7.2, (x, z, a, i) => {
                if (z > 4 && abs(x) < 4) return;
                z -= 1.9;
                const y = 6.6 - z * 0.42;
                rock("638542", x, y, z, 1.25, 1.36, 1.25, a);
                for (let j = 0; j < 64; j++) {
                    const v = rand() * 2 - 1,
                        r = Math.sqrt(1 - v * v) * 1.13;
                    rock(
                        j % 3 ? "658644" : "88b657",
                        x + sin(j) * r,
                        y + v * 1.24,
                        z + cos(j) * r,
                        0.38,
                        0.27,
                        0.35,
                        j
                    );
                }
                for (let j = 0; j < 19; j++) {
                    const l = 1.4 + rand() * 4.6;
                    disk(
                        j % 3 ? "4c7333" : "98be50",
                        x + sin(j) * 0.87,
                        y - l * 0.5,
                        z + cos(j) * 0.87,
                        0.025 + rand() * 0.047,
                        l
                    );
                }
                put(
                    "ring",
                    "c5dba6",
                    x,
                    y - 0.68,
                    z,
                    1.56,
                    1.56,
                    0.42,
                    a,
                    PI / 2
                );
            });
            for (let j = -1; j <= 1; j++) {
                const y = j ? 2 : 4,
                    x = j * 5,
                    z = j ? -1 : -3;
                island(x, z, 2.6, y, wall);
                tree(x, z, 1.14, green, y);
                for (let i = -3; i <= 3; i++)
                    box(
                        i % 2 ? "b2e3ca" : "65ae92",
                        x + i * 0.16,
                        y / 2,
                        z + 2.57,
                        0.16,
                        y + 0.21,
                        0.24
                    );
            }
            disk("399caf", 0, 0, 1, 6, 0.13);
            break;
        case "eye":
        case "limbo":
            if (slug === "limbo") skyline();
            else {
                steps(0, 5, 10, 4, 0.14);
                disk(dark, 0, 0.65, -1, 3.29, 1.5);
            }
            for (let j = 0; j < 4; j++)
                put(
                    "ring",
                    j % 2 ? gold : glow,
                    0,
                    4,
                    0,
                    2.4 + j * 0.29,
                    2.4 + j * 0.29,
                    2.1,
                    j * 0.19,
                    0,
                    j
                );
            circle(38, 3.2, (u, v, a, i) =>
                rock(
                    i % 2 ? glow : wall,
                    u,
                    4 + v,
                    0.2,
                    0.16,
                    0.42,
                    0.26,
                    0,
                    0,
                    -a
                )
            );
            if (slug === "eye") {
                put("dome", gold, 0, 4, 0, 2.3, 1.05, 0.89);
                put("dome", glow, 0, 4, 0.65, 0.93);
                put("dome", dark, 0, 4, 1.23, 0.47);
            } else {
                put("dome", dark, 0, 4, 0, 2.45, 2.45, 0.28);
                circle(110, 3.1, (x, z) =>
                    rock(glow, x, 4 + z, rand() * 4, 0.06)
                );
                sides((k) => {
                    box(dark, k * 4.1, 1.98, 2, 1, 5, 1, 0, 0.11, k * 0.31);
                    disk(glow, k * 3.32, 0.03, 2, 2, 0.19);
                });
            }
            break;
        case "arachnia":
        case "spider-island":
            if (slug === "arachnia")
                sides((k) => tree(k * 4.1, 0, 2.36, "a14784"));
            else {
                skyline();
                sides((k) => block(k * 4, 0, 6));
            }
            web(0, 3.61, 0.5, 3.55);
            break;
        case "arcadia":
        case "doomgard":
            steps(0, 5, 9, 6);
            box(wall, 0, 0.69, -1, 8, 1.6, 6);
            for (let i = -3; i <= 3; i++)
                sides((k) => {
                    disk(wall, i * 1.14, 3.09, -1 + k * 2.43, 0.29, 3.37);
                    disk(gold, i * 1.14, 4.63, -1 + k * 2.43, 0.43, 0.34);
                });
            box(wall, 0, 5, -1, 8.61, 0.52, 6.7);
            put("roof", dark, 0, 5.97, -1, 6.25, 1.56, 4.99);
            if (slug === "doomgard")
                sides((k) => {
                    tower(k * 4.84, 1, 6, 0.97);
                    box(gold, k * 2, 0.18, 7, 0.19, 0.27, 6);
                });
            if (slug === "arcadia") sides((k) => tree(k * 5, 0.36, 1.42));

            break;
        case "utopolis": {
            const marble = "fff7df",
                sandstone = "c5a17b",
                bronze = "96672c";
            // A raised peristyle with a darker inner sanctuary, visible through
            // the columns from the front, sides and back.
            for (let i = 0; i < 5; i++)
                box(
                    i % 2 ? marble : sandstone,
                    0,
                    0.04 + i * 0.31,
                    -1.5,
                    11 - i * 0.39,
                    0.32,
                    8.2 - i * 0.38
                );
            steps(0, 6.5, 13, 5.7, 0.111);
            box(dark, 0, 3.18, -1.5, 5.8, 3.52, 3.64);
            function column(x, z) {
                box(sandstone, x, 1.55, z, 0.78, 0.24, 0.78);
                disk(marble, x, 1.72, z, 0.39, 0.16);
                disk(gold, x, 1.86, z, 0.31, 0.12);
                disk(wall, x, 3.23, z, 0.26, 2.72);
                circle(12, 0.25, (dx, dz, a) =>
                    box(marble, x + dx, 3.22, z + dz, 0.089, 2.63, 0.059, a)
                );
                disk(gold, x, 4.6, z, 0.32, 0.15);
                disk(marble, x, 4.76, z, 0.4, 0.2);
                box(sandstone, x, 4.91, z, 0.8, 0.12, 0.8);
            }
            sides((k) => {
                for (let j = 0; j < 8; j++)
                    column((j - 3.5) * 1.18, -1.5 + k * 2.68);
                for (let j = -1; j <= 1; j++) column(k * 4.13, -1.5 + j * 1.34);
                box(bronze, 0, 3.02, -1.5 + k * 1.84, 2.26, 3.16, 0.14);
                box("202938", 0, 2.91, -1.5 + k * 1.93, 1.85, 2.95, 0.1);
                box(gold, 0, 2.91, -1.5 + k * 2, 0.07, 2.95, 0.08);
                for (let i = 0; i < 5; i++) {
                    const z = 3 + i * 1.76;
                    box(sandstone, k * 3.36, 0.25, z, 0.83, 0.79, 0.83);
                    disk(marble, k * 3.36, 1.1, z, 0.26, 1);
                    disk(gold, k * 3.36, 1.61, z, 0.44, 0.14);
                    put("dome", glow, k * 3.36, 1.73, z, 0.26, 0.27, 0.26);
                    tree(
                        k * (6.2 + i * 0.74),
                        2 - i * 2.8,
                        0.76 + i * 0.17,
                        "46674a"
                    );
                }
            });
            box(marble, 0, 5.1, -1.5, 9.44, 0.32, 6.43);
            box(dark, 0, 5.43, -1.5, 9.37, 0.35, 6.37);
            box(gold, 0, 5.65, -1.5, 9.78, 0.12, 6.77);
            box(marble, 0, 5.81, -1.5, 9.88, 0.21, 6.87);
            sides((k) => {
                for (let i = -16; i <= 16; i++)
                    box(gold, i * 0.28, 5.43, -1.5 + k * 3.2, 0.12, 0.31, 0.09);
                for (let i = -10; i <= 10; i++)
                    box(gold, k * 4.7, 5.43, -1.5 + i * 0.29, 0.09, 0.31, 0.12);
            });
            disk(sandstone, 0, 6.23, -1.5, 2.49, 0.66);
            circle(32, 2.45, (x, z, a) =>
                box(marble, x, 6.22, z - 1.5, 0.2, 0.61, 0.19, a)
            );
            disk(gold, 0, 6.6, -1.5, 2.65, 0.15);
            put("cap", "b77c30", 0, 6.66, -1.5, 2.51, 1.94, 2.51);
            circle(12, 1, (_, v, a) =>
                put("rib", gold, 0, 6.66, -1.5, 2.52, 1.96, 2.52, a / 2)
            );
            disk(marble, 0, 8.62, -1.5, 0.48, 0.24);
            put("cone", gold, 0, 9.18, -1.5, 0.41, 1.11, 0.41);
            break;
        }
        case "new-mars": {
            function habitat(x, z, r) {
                const y = r * 0.31;
                disk("462e31", x, y / 2 - 0.11, z, r * 1.04, y + 0.26);
                disk(wall, x, y * 0.54, z, r * 1.06, y * 0.64);
                disk(glow, x, y * 0.97, z, r * 1.025, r * 0.025);
                put("cap", "327894", x, y, z, r, 0.91 * r, r);
                circle(8, 1, (_, v, a) =>
                    put(
                        "rib",
                        white,
                        x,
                        y,
                        z,
                        r * 1.006,
                        0.92 * r,
                        r * 1.006,
                        a / 2
                    )
                );
                for (const t of [0.24, 0.47, 0.71, 0.89]) {
                    const w = r * Math.sqrt(1 - t * t);
                    disk(
                        t === 0.89 ? glow : "b7d1d4",
                        x,
                        y + t * r * 0.91,
                        z,
                        w * 1.013,
                        r * 0.017
                    );
                }
                circle(16, r * 1.053, (u, v, a) =>
                    box(
                        "6f5147",
                        x + u,
                        y * 0.46,
                        z + v,
                        r * 0.09,
                        y * 0.85,
                        r * 0.07,
                        a
                    )
                );
                disk(wall, x, y + 0.91 * r, z, r * 0.17, r * 0.068);
            }
            habitat(0, -0.65, 3.12);
            circle(6, 5.21, (x, z, a, i) => {
                const r = [1.13, 1.57, 1.18, 1.42, 1.6, 1.28][i];
                habitat(x, z - 0.65, r);
                box(wall, x * 0.66, 0.21, z * 0.66 - 0.65, 0.71, 0.64, 2.19, a);
                for (let j = 0; j < 6; j++) {
                    const d = 0.57 + j * 0.055;
                    box(
                        "72544e",
                        x * d,
                        0.21,
                        z * d - 0.65,
                        0.8,
                        0.71,
                        0.068,
                        a
                    );
                }
            });
            break;
        }
        case "deadlands":
            house(0, -4, 1.65);
            tower(-1.62, -3, 4.42, 0.86);
            for (let i = -4; i <= 4; i++)
                for (let j = 0; j < 4; j++) {
                    if (!i) continue;
                    box(
                        wall,
                        i * 1.47,
                        0.41,
                        j * 2,
                        0.67,
                        1.15,
                        0.21,
                        0,
                        0,
                        rand() * 0.56 - 0.28
                    );
                    rock(dark, i * 1.47, 0, j * 2 + 0.65, 0.52, 0.19, 0.84);
                }
            break;
        case "warzone":
        case "wastelands":
        case "hala":
            box(dark, 0, -0.02, 0, 4.84, 0.19, 40);
            for (let i = -10; i <= 10; i++) {
                box(white, 0, 0.085, i * 2, 0.14, 0.03, 1.13);
                sides((k) => rock(glow, k * 2.42, 0.08, i * 2, 0.12));
            }
            if (slug === "hala") {
                disk(wall, -4, 2, 0, 0.82, 4.3);
                disk(dark, -4, 4.6, 0, 1.69, 1.13);
                disk(wall, -4, 5.24, 0, 1.88, 0.25);
                disk(glow, -4, 6, 0, 0.06, 1.53);
                for (let i = 0; i < 4; i++) {
                    box(wall, 5, 0.9, -i * 4, 4, 2, 3.6);
                    put("dome", wall, 5, 1.82, -i * 4, 2, 1, 1.8);
                }
            } else if (slug === "warzone") {
                skyline();
                box(land, 0, 0.18, 0, 40, 0.19, 3);
                circle(56, 1, (x, z) =>
                    rock(dark, x * 10, 0.42, z, 1.15, 0.3 + rand() * 1.14, 0.88)
                );
            } else {
                box(wood, -4, 1.75, 0, 0.28, 3.6, 0.28);
                box(wall, -4, 3.9, 0, 4.75, 2.2, 0.24);
                box(dark, -4, 3.92, 0.14, 3.8, 0.22, 0.04);
                for (let i = 0; i < 5; i++)
                    box(
                        wood,
                        4 + i * 1.6,
                        0.61,
                        -i,
                        1.22,
                        1.52,
                        1.53,
                        0.67,
                        0.23,
                        0.34
                    );
            }
            break;
        case "perfection":
        case "hydra":
        case "sentinel":
            for (let j = -3; j <= 3; j++)
                for (let i = -2; i <= 2; i++) {
                    if (i > 0 && abs(j) < 2) continue;
                    const x = j * 3,
                        z = i * 3,
                        h = slug === "perfection" ? 3 : 2 + rand() * 4;
                    box(dark, x, 0.09, z, 2.94, 0.3, 2.94);
                    if (slug === "hydra") disk(wall, x, h / 2, z, 0.72, h);
                    else block(x, z, h, 1.6);
                    disk(dark, x, h, z, 1, 0.47);
                    disk(glow, x, h + 0.27, z, 0.72, 0.12);
                    if (slug === "sentinel")
                        box(glow, x, h - 0.53, z + 0.85, 1.13, 0.15, 0.17);
                }
            if (slug === "hydra") put("ring", glow, 0, 4, 2, 2.43, 2.43, 5);
            break;
        case "mutopia":
            disk("499ba6", 0, 0.03, 0, 5, 0.2);
            circle(10, 5, (x, z, a, i) =>
                i % 2
                    ? tree(x, z, 0.91)
                    : put("dome", wall, x, 0, z, 1.4, 2, 1.4)
            );
            put("peak", wall, 0, 4, 0, 1.44, 8, 1.44);
            for (let i = 1; i <= 7; i++)
                put("ring", glow, 0, i, 0, 2, 2, 1, 0, 1.35, i);
            break;
        case "earth-1610":
            skyline();
            disk(dark, 0, 0.18, 1, 3.65, 0.62);
            circle(3, 1.75, (x, z, a) => {
                box(wall, x, 3.32, z + 1, 1.57, 6, 2.68, a);
                for (let j = 0; j < 11; j++)
                    box(dark, x, 0.72 + j * 0.49, z + 1, 1.61, 0.29, 2.71, a);
            });
            disk(dark, 0, 6.45, 1, 3.19, 0.42);
            disk(glow, 0, 6.7, 1, 2.96, 0.12);
            disk(wall, 0, 6.85, 1, 2.75, 0.21);
            break;
        case "regency":
        case "dystopia":
        case "city":
        case "quack":
        case "killville":
            skyline();
            if (slug === "regency") {
                block(0, 0, 6, 3);
                block(0, 0, 1.39, 2, gold, 6);
                disk(gold, 0, 8, 0, 0.12, 1.8);
            }
            if (slug === "dystopia") {
                tower(0, -1, 5, 1.9);
                sides((k) =>
                    box(dark, k * 3, 1.48, 2, 1.81, 4.5, 2.1, 0, 0, k * 0.47)
                );
            }
            if (slug === "city") {
                sides((k) =>
                    block(k * 2.5, 0, 6.5, 2.8, k === 1 ? wall : dark)
                );
                box(glow, 0, 0.03, 0, 0.56, 0.18, 20);
            }
            if (slug === "killville")
                sides((k) => {
                    for (let i = 0; i < 5; i++) {
                        block(k * 3.5, i * 2, 5 + rand() * 3);
                        box(
                            i % 2 ? glow : "+46dcff",
                            k * 2.48,
                            3,
                            i * 2,
                            0.41,
                            3.34,
                            0.52
                        );
                    }
                });
            if (slug === "quack") {
                for (let i = -6; i <= 6; i++)
                    for (let j = -2; j <= 6; j++)
                        box((i + j) % 2 ? dark : white, i, 0, j, 1, 0.25, 1);
                box(wall, 0, 0.85, 1, 4, 1, 1.98);
                box(dark, 0, 1.62, 1, 2.56, 0.75, 1.83);
                box(wall, 0, 2, 1, 2.68, 0.18, 1.96);
                box(glow, 0, 2.21, 1, 0.78, 0.25, 0.39);
                sides((k) =>
                    sides((j) =>
                        put(
                            "disk",
                            dark,
                            k * 1.28,
                            0.61,
                            1 + j,
                            0.49,
                            0.26,
                            0.49,
                            0,
                            PI / 2
                        )
                    )
                );
            }
            break;
    }
    for (const [key, items] of batches) {
        const lit = key.startsWith("+");
        const geometry = shapes[key.replace("+", "")]();
        const material = lit
            ? new T.MeshBasicMaterial()
            : new T.MeshStandardMaterial({ roughness: 0.82, metalness: 0.09 });
        const mesh = new T.InstancedMesh(geometry, material, items.length);
        items.forEach(([matrix, color], i) => {
            mesh.setMatrixAt(i, matrix);
            mesh.setColorAt(i, color);
        });
        mesh.castShadow = mesh.receiveShadow = !lit;
        root.add(mesh);
    }
    return root;
}
