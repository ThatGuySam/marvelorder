import { architecture } from "./panel-architecture.js";
import { terrain as panelTerrain } from "./panel-terrain.js";
import { streets } from "./panel-streets.js";
import { terrain } from "./terrain.js";
// Domain names follow the Secret Wars #2 map. The scenes are original interpretations.
const atlas = [
    [
        "greenland",
        "Greenland",
        "A settlement spreads below the fortress on the red mesa.",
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
        "Broken spires frame a ribbed archway.",
        "573c56 6e8fb0 25283b ff3251",
    ],
    [
        "egyptia",
        "Egyptia",
        "A narrow passage winds between mudbrick walls and broken columns.",
        "c08449 f9cf7b 7c422c 56efff",
    ],
    [
        "valley-doom",
        "Valley of Doom",
        "A dry channel cuts between sandstone mesas.",
        "b46037 eab577 623632 ffe395",
    ],
    [
        "spider-island",
        "Spider-Island",
        "Look up between the office towers toward the orange sky.",
        "304350 899baa 323443 e1f8ff",
    ],
    [
        "regency",
        "The Regency",
        "Billboards line a city avenue.",
        "61586c bcc9da 453953 ffd661",
    ],
    [
        "1602",
        "King James’ England · 1602",
        "Rain falls over the battlements of Windsor Castle.",
        "64703f f0dca3 553633 ffd763",
    ],
    [
        "weirdworld",
        "Weirdworld",
        "Vines trail from the edges of floating islands.",
        "435a65 8fab57 4b3057 72edff",
    ],
    [
        "kun-lun",
        "K’un-Lun",
        "Look down into a courtyard framed by terracotta roofs.",
        "657e88 f8eee0 8b3432 ffc849",
    ],
    [
        "utopolis",
        "Utopolis",
        "Rubble and wrecked cars fill the street.",
        "768c83 fff0d4 36699b 75ffff",
    ],
    [
        "new-mars",
        "New Mars",
        "Dust drifts across an open ochre plain.",
        "b34833 eed7bb 6c2625 6affc6",
    ],
    [
        "doomgard",
        "Doomgard",
        "Red spires rise above the castle walls.",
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
        "A brick gateway welcomes visitors to town.",
        "789e4b ffe095 3372af fff4af",
    ],
    [
        "eye",
        "The Isle of Agamotto",
        "The domed sanctuary sits between steep cliffs above the sea.",
        "62435e f5b955 372445 5bffc9",
    ],
    [
        "doomstadt",
        "Doomstadt",
        "Red rooftops crowd the walls beneath enormous trees.",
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
        "Crooked yellow buildings lean over a magenta street.",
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
        "Look for the wrecked plane along the jungle river.",
        "57392f 97372a 302732 ff7015",
    ],
    [
        "hydra",
        "The Hydra Empire",
        "Giant screens overlook the plaza.",
        "233f3b 55966e 173238 ff4142",
    ],
    [
        "hala",
        "Hala Field",
        "Aircraft line the field near the palms.",
        "657268 e7d4ab 3b5058 fcde89",
    ],
    [
        "monarchy",
        "The Monarchy of M",
        "A dense grid of towers stretches below the aircraft.",
        "674367 d64853 422954 ffc157",
    ],
    [
        "sentinel",
        "Sentinel Territories",
        "Rows of barracks line the compound roads.",
        "504459 a15a9f 31375f ff5371",
    ],
    [
        "wastelands",
        "The Wastelands",
        "A settlement shelters in the wreckage of a giant carrier.",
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
        "Across the parking lot, look for a cupola above the red roof.",
        "50743b a54b39 393444 ffd179",
    ],
    [
        "killville",
        "Killville",
        "A plume rises above the distant skyline.",
        "373749 725278 281d38 ff335a",
    ],
    [
        "arcadia",
        "Arcadia",
        "A river bends past domes and terracotta rooftops.",
        "248797 f8eed9 356080 ffe393",
    ],
    [
        "limbo",
        "Limbo",
        "Red smoke hangs over a broken skyline.",
        "571f37 782838 291a34 ff641b",
    ],
    [
        "deadlands",
        "The Deadlands",
        "Pink rock tips emerge from the mist.",
        "4e5341 938d71 362b3c b4fa76",
    ],
    [
        "perfection",
        "Perfection",
        "Red panels trace the ribs of a curved metal structure.",
        "434c58 bbc6d5 242835 ff3b37",
    ],
    [
        "xandar",
        "New Xandar",
        "Fallen buildings cover the streets.",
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
    const sea = ["arcadia", "spider-island"].includes(slug);
    const forest = ["weirdworld", "flame", "westchester", "marville"].includes(
        slug
    );
    {
        if (sea) disk("75914f", 0, -0.1, -3, 7, 0.24);
        const urban = [
            "regency",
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
        const mountains =
            !urban &&
            !sea &&
            ![
                "1602",
                "hala",
                "eye",
                "new-mars",
                "doomgard",
                "shield",
                "sentinel",
                "perfection",
                "deadlands",
                "kun-lun",
                "swamp",
                "egyptia",
                "apocalypse",
                "flame",
            ].includes(slug);
        if (!mountains)
            disk(
                {
                    eye: "598586",
                    "new-mars": "da9957",
                    doomgard: "647b88",
                    hala: "af9e70",
                    1602: "727889",
                }[slug] ?? land,
                0,
                -0.62,
                0,
                86,
                1
            );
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
        if (slug === "attilan") {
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
            else if (mountains && !mars)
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
        if (mountains || mars || sea)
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
    const kit = {
        T,
        root,
        put,
        box,
        disk,
        rock,
        circle,
        sides,
        tree,
        rand,
        dark,
        wall,
        land,
        glow,
        gold,
        white,
        wood,
        green,
    };
    const modeled =
        architecture(slug, kit) ||
        panelTerrain(slug, kit) ||
        streets(slug, kit);
    switch (modeled ? null : slug) {
        case null:
            break;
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
        default:
            throw new Error("No reference model for " + slug);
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
