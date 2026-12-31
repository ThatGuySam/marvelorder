import { carving, terrace } from "./carve.js";
import {
    HEIGHT,
    DECK,
    GUARDS,
    SILL,
    ROOF_FALL,
    ROSE,
    APERTURE,
    SLIT,
    flare,
    footprint,
    slot,
} from "./dimensions.js";
const { sin, cos, PI } = Math;
const tau = PI * 2;
const signs = [-1, 1];

// The two leaves are separate solid stone forms, each with a carved jamb.
// Sample the reveal by angle so even the ends of the circular cut stay round.
function slab(mesh, m, side) {
    const y = [DECK, DECK + 6];
    for (let i = 1; i <= 28; i++) y.push(DECK + 6 + 72 * (i / 28) ** 2);
    const a = Math.acos(SLIT / APERTURE);
    for (let i = 0; i <= 48; i++)
        y.push(ROSE + APERTURE * sin(a * (i / 24 - 1)));
    y.push(HEIGHT - 26);
    function profile(h, cap = false) {
        const f = flare(h);
        const { outer, front, edge, back } = footprint(h);
        const x = slot(h) + 7 * f;
        const z = front - ((front - edge) * (x - SLIT)) / (outer - SLIT);
        const top = h;
        const end = cap ? h - ROOF_FALL : h;
        const rear = -21 - 39 * f;
        return [
            [side * x, top, 10],
            [side * x, top, z - 1.36],
            [side * (x + 1.05), top, z - 0.6],
            [side * (outer - 0.86), end, edge + 0.64],
            [side * outer, end, edge - 0.95],
            [side * outer, end, rear + 1.15],
            [side * (outer - 1.09), end, rear],
            [side * 10.04, top, back],
            [side * 8.8, top, back + 1.1],
            [side * 8.8, top, 10],
        ];
    }
    // Most of the visible slope at the crown comes from the depth
    // of the fold in perspective. Keep the coping nearly level.
    const crown = (d) => profile(HEIGHT - d, true);
    const rows = y.map((h) => profile(h));
    rows.push(
        crown(10),
        crown(9.43),
        crown(3.1),
        crown(2.63),
        crown(0.62),
        crown(0)
    );
    const oriented = (a, b) => (side < 0 ? [b, a] : [a, b]);
    const edge = (r, i) => oriented(r[i], r[(i + 1) % r.length]);
    for (let i = 0; i < rows[0].length; i++) {
        const front = i === 2 || i === 6;
        const trim = i === 1 || i === 3 || i === 5 || i === 7;
        const finish = front ? m.palace : trim ? m.marble : m.jamb;
        const stop = rows.length - 6;
        mesh.ribbon(
            finish,
            rows.slice(0, stop + 1).map((r) => edge(r, i))
        );
        for (let j = 0; j < 5; j++) {
            const mat = j % 2 ? finish : m.brass;
            mesh.ribbon(mat, [
                edge(rows[stop + j], i),
                edge(rows[stop + j + 1], i),
            ]);
        }
    }
    const last = rows.at(-1);
    mesh.face(m.marble, side === 1 ? last : last.slice().reverse());
    const outline = last
        .slice(1, -1)
        .map(([x, y, z]) => [x * 0.94 + side * 2, y + 0.08, z * 0.935]);
    mesh.path(m.brass, outline, 0.47, 0.21, true);
    // Cove lamps are visible in the shadow at the foot of each leaf.
    for (let i = 0; i < 8; i++) {
        const z = 55 + i * 8.1;
        const x = side * (SLIT + 7 - 0.08);
        mesh.rod(m.brass, [x, DECK, z], [x, DECK + 4.92, z], 1.08, 1.94);
        mesh.rod(
            m.lamp,
            [x - side * 0.44, DECK, z],
            [x - side * 0.44, DECK + 4.6, z],
            0.51,
            1.26
        );
    }
}

function rose(mesh, m) {
    const { bezel, path, rod, face } = mesh;
    // Front-to-back sections of the stepped, machined bezel, in metres.
    const lathe = (mat, profile) => bezel(mat, 0, ROSE, profile, 80);
    lathe(m.recess, [
        [30, 13],
        [30, 32],
        [27, 37],
        [0.2, 37],
    ]);
    lathe(m.bronze, [
        [27.4, 30],
        [27.4, 37.6],
        [26.1, 39.2],
        [24.9, 39.2],
        [24.9, 36.5],
    ]);
    lathe(m.gold, [
        [25.8, 36],
        [25.8, 40.9],
        [25.2, 41.4],
        [24.7, 41.4],
        [24.2, 40.9],
        [24.2, 38],
    ]);
    lathe(m.brass, [
        [24, 37],
        [23.4, 40.3],
        [21, 41.6],
        [20.1, 43.2],
        [18.6, 43.2],
        [18.5, 40],
    ]);
    lathe(m.gold, [
        [22.2, 40],
        [22.2, 41.3],
        [21.55, 42.27],
        [21.22, 41.35],
        [21, 40],
    ]);
    lathe(m.recess, [
        [19, 39],
        [19, 43.34],
        [17.7, 43.34],
        [17.4, 41],
    ]);
    lathe(m.gold, [
        [18.23, 40],
        [18.23, 43.4],
        [17.76, 44.13],
        [17.45, 44.13],
        [17.28, 40],
    ]);
    const point = (angle, r, z) => [cos(angle) * r, ROSE + sin(angle) * r, z];
    const circle = (n, r, z, a = 0) =>
        Array.from({ length: n }, (_, i) => point((tau * i) / n + a, r, z));
    face(m.amber, circle(72, 18.7, 41.97));
    for (let i = 0; i < 48; i++) {
        const t = (tau * i) / 48;
        // Inlaid index marks around an astronomical dial.
        rod(
            i % 4 ? m.bronze : m.seal,
            point(t, 22.4, 41.12),
            point(t, 24.4, 41.12),
            i % 4 ? 0.36 : 0.82,
            1.22
        );
    }
    for (let i = 0; i < 12; i++) {
        const t = (i * tau) / 12;
        path(
            m.brass,
            [
                point(t - 0.246, 17.6, 42.35),
                point(t, 11.2, 42.35),
                point(t + 0.246, 17.6, 42.35),
            ],
            0.47,
            0.54
        );
        rod(m.gold, point(t, 14.84, 42.52), point(t, 17.63, 42.52), 0.66, 0.9);
    }
    for (const [z, r, angle, w] of [
        [42.72, 16.78, 0, 1.42],
        [43.27, 11.05, PI / 4, 0.67],
        [43.58, 8.7, 0, 0.74],
    ]) {
        path(m.bronze, circle(4, r, z, angle), w + 0.58, 1, true);
        path(m.gold, circle(4, r, z + 0.62, angle), w, 0.46, true);
    }
    for (const side of signs) {
        path(
            m.brass,
            [
                [side * 13.7, ROSE, 43.4],
                [0, ROSE + side * 3.95, 43.4],
                [-side * 13.7, ROSE, 43.4],
            ],
            0.49,
            0.75
        );
        path(
            m.brass,
            [
                [0, ROSE - 13.7, 43.42],
                [3.95 * side, ROSE, 43.42],
                [0, ROSE + 13.7, 43.42],
            ],
            0.53,
            0.82
        );
    }
    lathe(m.gold, [
        [4.32, 42.6],
        [4.32, 44],
        [3.34, 45.4],
        [2.84, 45.4],
        [2.65, 43],
    ]);
    face(m.seal, circle(20, 3.1, 44.97));
    for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8;
        const v = point(a, 20, 44);
        rod(m.gold, [v[0], v[1], 43.18], v, 1.4, 1.4, 8, 0.56);
    }
}

function shaft(mesh, m) {
    const { rod, path } = mesh;
    // Luminous panels sit well back from the stone jamb. Brass mullions
    // throw actual shadows over the glass as we approach from either side.
    for (const [start, n, span] of [
        [SILL, 10, (ROSE - 27.6 - SILL) / 10],
        [ROSE + 24.6, 2, (391 - ROSE - 24.6) / 2],
    ]) {
        const end = start + n * span;
        for (const side of signs) {
            for (const [x, z, w, d, finish] of [
                [7.64, 37, 1.55, 5.6, m.brass],
                [6.88, 40, 0.51, 1.3, m.gold],
                [5.65, 38, 0.31, 1.55, m.gold],
                [3.8, 37.7, 0.45, 0.87, m.brass],
            ]) {
                rod(finish, [side * x, start, z], [side * x, end, z], w, d);
            }
        }
        for (let i = 0; i < n; i++) {
            const y = start + span * i;
            rod(m.amber, [0, y, 36], [0, y + span - 0.29, 36], 12.61, 1.4);
            const mid = y + span * 0.5,
                z = 38.45;
            path(
                m.brass,
                [
                    [0, y, z],
                    [5.62, mid, z],
                    [0, y + span, z],
                    [-5.62, mid, z],
                ],
                0.97,
                1.47,
                true
            );
            for (const side of signs) {
                path(
                    m.gold,
                    [
                        [side * 6.4, y + 1.1, z],
                        [0, mid + 1.5, z],
                        [side * 6.4, y + span - 3, z],
                    ],
                    0.4,
                    0.7
                );
            }
            if (i % 3 === 0)
                rod(
                    m.seal,
                    [0, mid - 1, 39.12],
                    [0, mid + 1, 39.12],
                    1.44,
                    1.11,
                    6,
                    0.63
                );
        }
    }
    // Close the top of the chase below the notched roof. Stagger the
    // courses to cast a real shadow over the upper leaded pane.
    for (const [h, w, d, finish] of [
        [390.91, 15.8, 8.73, m.brass],
        [391.58, 17.53, 10.51, m.gold],
        [392.32, 18.03, 8.16, m.bronze],
        [397.9, 18.2, 10.04, m.brass],
    ]) {
        const end = h === 392.32 ? 398 : h + 0.9;
        rod(finish, [0, h, 34.1], [0, end, 34.1], w, d);
    }
    for (let i = -4; i <= 4; i++)
        rod(
            m.brass,
            [i * 1.93, 392.18, 38.09],
            [i * 1.93, 397.98, 38.09],
            0.96,
            1.02
        );
    for (const side of signs)
        path(
            m.gold,
            [
                [0, 392.41, 39.01],
                [3.71 * side, 395.2, 39.01],
                [0, 397.89, 39.01],
            ],
            0.63,
            1.13
        );
    // The glazed run stops above the door. A dark bronze throat with
    // vertex uplights connects the two, as on the earlier tower.
    for (const s of signs) {
        rod(m.brass, [s * 7.3, DECK, 36], [s * 7.3, SILL, 36], 1.16, 2.35);
        for (let i = 0; i < 3; i++) {
            const x = (1.2 + 1.87 * i) * s;
            rod(m.bronze, [x, DECK + 18, 34.2], [x, SILL, 34.2], 1.37, 1.05);
            rod(m.brass, [x, DECK + 30, 35], [x, SILL - 5, 35], 0.19, 0.64);
        }
        path(
            m.gold,
            [
                [s * 7.24, SILL, 38],
                [0, SILL - 7, 38],
            ],
            0.71,
            1.51
        );
    }
    rod(m.brass, [0, SILL - 1, 37], [0, SILL, 37], 18.2, 7);
    rod(m.lamp, [0, SILL - 2, 38], [0, SILL - 1, 38], 11.3, 5.8);
    const peak = DECK + 25;
    for (const side of signs) {
        path(
            m.gold,
            [
                [side * 6.84, DECK, 40],
                [side * 6.84, peak - 8, 40],
                [0, peak, 40],
            ],
            1.3,
            2.13
        );
        path(
            m.brass,
            [
                [side * 8.7, DECK, 37.9],
                [side * 8.7, peak - 7.9, 37.9],
                [0, peak + 2.9, 37.9],
            ],
            1.92,
            3
        );
    }
    rod(m.bronze, [0, DECK, 34], [0, peak - 4, 34], 12.8, 3.69);
    rod(m.gold, [0, DECK, 36], [0, peak - 4, 36], 0.23, 0.72);
    // Narrow relief to the north garden, with no second front window.
    for (const s of signs) {
        rod(
            m.brass,
            [s * 7.67, DECK, -52],
            [s * 7.67, HEIGHT - 13, -52],
            1.1,
            2.8
        );
        for (let i = 0; i < 16; i++) {
            const h = DECK + 20 + 21 * i;
            path(
                m.gold,
                [
                    [s * 7.27, h, -52.55],
                    [0, h + 9.9, -53],
                    [s * 7.27, h + 19.8, -52.55],
                ],
                0.61,
                0.83
            );
        }
    }
}
// These four statues mark the corners in the earlier frontal view.
// Their legs are braced apart and the folded arms cross at the chest.
// Reuse the diamond and rib detailing of the white court in their armor.
function sentinel(m) {
    const mesh = carving();
    const { shell, rod, path, face } = mesh;
    const base = (y, r) => terrace(r, 1.9, y);
    shell(m.marble, [base(0, 8.5), base(0.52, 8.5), base(1.09, 7.99)]);
    shell(m.brass, [base(1.09, 8.08), base(1.46, 8.08)]);
    shell(m.marble, [base(1.46, 7.85), base(1.87, 7.82)]);
    const ring = (y, w, d, offset, count = 12, fold = 0) =>
        Array.from({ length: count }, (_, i) => {
            const a = (tau * i) / count;
            const r = i % 2 ? 1 - fold : 1;
            return [sin(a) * r * w, y, offset + cos(a) * d * r];
        });
    for (const side of signs) {
        // Greaves with a relief down the shin, cuisses and kneecaps. Keep
        // daylight visible between the legs all the way up to the belt.
        function limb(x, y, w, d, z = 0) {
            return ring(y, w, d, z, 10).map(([u, v, p]) => [
                u + side * x,
                v,
                p,
            ]);
        }
        const leg = (mat, ...rows) =>
            shell(
                mat,
                rows.map((r) => limb(...r))
            );
        leg(
            m.marble,
            [4.94, 1.81, 1.86, 3.29, 1.11],
            [4.94, 2.84, 1.92, 3.32, 1.13],
            [4.86, 4.14, 1.55, 2.09, 0.31]
        );
        leg(
            m.brass,
            [4.97, 1.86, 1.84, 3.32, 1.16],
            [4.97, 2.13, 1.93, 3.35, 1.17]
        );
        leg(
            m.marble,
            [4.97, 3.71, 1.78, 2.07, 0.24],
            [4.36, 8.81, 2.12, 2.26, -0.17],
            [3.76, 11.52, 1.89, 1.91, 0.2]
        );
        leg(
            m.marble,
            [3.78, 10.68, 1.62, 1.86, 0.36],
            [2.99, 15.93, 2.37, 2.46, -0.47],
            [2.42, 20.58, 2.31, 2.67, -0.42]
        );
        leg(
            m.brass,
            [3.95, 10.56, 2.01, 2.16, 0.27],
            [3.83, 11.45, 2.06, 2.33, 0.38]
        );
        leg(
            m.marble,
            [3.97, 9.63, 0.67, 0.86, 2.09],
            [3.79, 11.44, 1.72, 1.21, 2.07],
            [3.64, 12.52, 1.34, 0.69, 1.96]
        );
        rod(
            m.brass,
            [4.86 * side, 3.97, 2.46],
            [4.02 * side, 10.26, 2.04],
            0.36,
            0.32,
            5
        );
        leg(
            m.marble,
            [3.29, 15.12, 2.42, 2.68, -0.33],
            [2.96, 18.93, 2.61, 3.06, -0.42],
            [2.76, 20.23, 2.02, 2.87, -0.41]
        );
    }
    shell(m.marble, [
        ring(17.73, 4.77, 3.16, -0.28),
        ring(21, 4.01, 2.93, -0.31),
        ring(27, 5.74, 3.42, -0.07),
        ring(31, 6.78, 3.81, -0.09),
        ring(33.89, 2.97, 2.71, 0),
    ]);
    shell(m.brass, [
        ring(19.13, 4.68, 3.36, -0.19),
        ring(20.4, 4.44, 3.2, -0.14),
    ]);
    rod(m.gold, [0, 19.76, 3.03], [0, 19.76, 3.51], 2.04, 2.04, 8);
    for (let k = 0; k < 3; k++) {
        const y = 21 + k * 1.29;
        shell(m.marble, [
            ring(y, 4.28 + 0.31 * k, 3.2 + 0.11 * k, -0.21),
            ring(y + 1.44, 4.94 + 0.36 * k, 3.68 + 0.11 * k, -0.18),
        ]);
    }
    for (const s of signs) {
        // Overlapping pauldrons, a recessed elbow and a vambrace. The
        // two wrists meet opposite shoulders, one in front of the other.
        rod(
            m.marble,
            [6.32 * s, 30.79, 0],
            [7.5 * s, 25.01, 2.35],
            4.09,
            4.51,
            9,
            0.87
        );
        rod(
            m.brass,
            [6.76 * s, 28, 1.76],
            [7.01 * s, 27.47, 1.96],
            4.8,
            4.93,
            9
        );
        rod(
            m.marble,
            [5.34 * s, 32.01, 0.12],
            [6.93 * s, 28.07, 1.13],
            5.08,
            6.68,
            9,
            1.05
        );
        const z = s > 0 ? 5.71 : 3.84;
        const a = [6.97 * s, 25.36, z - 1.32],
            b = [1.13 * s, 28.16, z],
            c = [-3.94 * s, 30.09, z - 0.42];
        rod(m.marble, a, b, 4.16, 4.18, 8, 0.89);
        rod(m.marble, b, c, 3.78, 3.97, 8, 0.82);
        rod(
            m.brass,
            [-2.97 * s, 29.68, z - 0.23],
            [-3.96 * s, 30.16, z - 0.42],
            3.56,
            3.76,
            8
        );
        rod(m.marble, c, [-6.09 * s, 30.64, 3.65], 2.99, 3.29, 8, 0.83);
        for (let k = 0; k < 3; k++) {
            rod(
                m.marble,
                [-4.93 * s, 29.77 + 0.74 * k, 4.52],
                [-6.96 * s, 30.02 + 0.74 * k, 3.84],
                0.72,
                0.94,
                6,
                0.85
            );
        }
        path(
            m.brass,
            [
                [s * 5.36, 30.64, -2.94],
                [0, 26.98, -3.57],
                [s * 3.36, 21.27, -2.51],
            ],
            0.36,
            0.42
        );
        path(
            m.gold,
            [
                [0, 31.69, -3.43],
                [s * 2.39, 29.12, -3.71],
                [0, 26.98, -3.57],
            ],
            0.29,
            0.32
        );
    }
    // Faceted helm. The dark eye band stays recessed below its rim.
    shell(m.brass, [ring(32.6, 3.39, 3.27, 0), ring(33.63, 3.22, 3.11, 0)]);
    shell(m.marble, [
        ring(32.88, 2.68, 2.62, 0.09),
        ring(36.3, 3.23, 2.97, 0.47),
        ring(38.52, 2.31, 2.49, 0.44),
        ring(39.81, 0.74, 0.83, 0.18),
    ]);
    shell(m.recess, [
        ring(34.91, 2.48, 0.91, 2.28),
        ring(36.61, 2.74, 1.14, 2.51),
    ]);
    shell(m.brass, [
        ring(36.4, 3.25, 3.15, 0.61),
        ring(36.96, 3.16, 3.1, 0.58),
    ]);
    shell(m.marble, [
        ring(33.37, 1.14, 0.54, 2.62, 6),
        ring(35.03, 2.27, 1.03, 2.43, 6),
        ring(35.62, 0.46, 0.64, 3.33, 6),
    ]);
    for (const s of signs) {
        path(
            m.marble,
            [
                [0, 38.81, 2.31],
                [s * 2.11, 37.43, 2.71],
                [s * 2.84, 34.67, 2.44],
                [s * 3.78, 32.73, 2.26],
            ],
            0.79,
            0.74
        );
    }
    const tip = [0, 28, 7.98];
    const q = [
        [-1.38, 28, 7.44],
        [0, 26.26, 7.46],
        [1.38, 28, 7.45],
        [0, 29.61, 7.43],
    ];
    for (let i = 0; i < 4; i++) face(m.gold, [q[i], q[(i + 1) % 4], tip]);
    return mesh.pack();
}

function podium(mesh, m) {
    let y = 0;
    const layer = (mat, h, r, d, cut = 34) => {
        mesh.shell(mat, [terrace(r, cut, y), terrace(r + d, cut, y + h)]);
        y += h;
    };
    layer(m.stone, 2.95, 155, 0);
    layer(m.brass, 0.58, 155.24, 0);
    layer(m.marble, 23.4, 153.71, -2.63);
    layer(m.bronze, 1.19, 151.31, 0);
    layer(m.marble, 4.32, 151.45, 1.63);
    layer(m.brass, 0.65, 153.18, 0);
    layer(m.marble, DECK - y, 152.5, 0);
    for (const k of [138, 140.4, 149.1])
        mesh.path(m.brass, terrace(k, k - 113, DECK + 0.05), 0.72, 0.18, true);
    // The throne-room floor pattern continues into the processional walk.
    const row = DECK + 0.116;
    const walk = (p, w = 0.48) =>
        mesh.path(
            m.brass,
            p.map(([x, z]) => [x, row, z]),
            w,
            0.17,
            true
        );
    for (const s of signs) {
        for (const offset of [7.9, 9.37]) {
            mesh.path(
                m.gold,
                [
                    [offset * s, row, 39],
                    [offset * s, row, 100],
                    [s * (offset + 24), row, 123],
                    [s * 104, row, 123],
                ],
                0.41,
                0.17
            );
            mesh.path(
                m.brass,
                [
                    [offset * s, row, 152],
                    [offset * s, row, 146],
                    [s * (offset + 24), row, 123],
                ],
                0.53,
                0.17
            );
        }
    }
    for (let i = 0; i < 5; i++) {
        const z = 44 + i * 14.31;
        walk(
            [
                [0, z],
                [6.39, z + 7.1],
                [0, z + 14.29],
                [-6.39, z + 7.1],
            ],
            0.36
        );
    }
    for (const [u, v] of [
        [29, 21],
        [23, 16.2],
        [12.6, 13.1],
        [6.7, 6.8],
    ])
        walk(
            [
                [0, 123 - v],
                [u, 123],
                [0, 123 + v],
                [-u, 123],
            ],
            u > 18 ? 1.04 : 0.62
        );
    const guardian = sentinel(m);
    for (const s of signs) {
        for (const { x, z, scale } of GUARDS) {
            // Match the lower podium courses on the projecting corner bays.
            if (z > 0) {
                const base = (r, h) =>
                    terrace(r, 8, h).map(([u, y, v]) => [x * s + u, y, z + v]);
                mesh.shell(m.stone, [base(17, 0), base(17, 3.43)]);
                mesh.shell(m.marble, [base(16.6, 3.42), base(14.8, 27)]);
                mesh.shell(m.bronze, [base(15.2, 27), base(15.2, 28.3)]);
                mesh.shell(m.marble, [base(15.24, 28.3), base(16.5, 34.9)]);
                mesh.shell(m.brass, [base(16.5, 34.9), base(16.5, 35.36)]);
                mesh.shell(m.marble, [
                    base(16.4, 35.36),
                    base(16.4, DECK + 0.04),
                ]);
                mesh.path(m.brass, base(14.2, DECK + 0.15), 0.47, 0.24, true);
            }
            const span = Math.sign(z) * 0.91 * scale;
            mesh.place(guardian, (u, y, v) => [
                s * x + u * span,
                DECK + y * scale,
                z + v * span,
            ]);
        }
    }
}

export function fortress(m) {
    const mesh = carving();
    podium(mesh, m);
    for (const side of signs) slab(mesh, m, side);
    shaft(mesh, m);
    rose(mesh, m);
    return mesh.pack();
}
