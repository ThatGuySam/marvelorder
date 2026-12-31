import { carving, terrace } from "./carve.js";

// An independent, human-scale interior. Centre of the seat at x=z=0,
// +Z down the aisle. Keep the interior out of the exterior shadow bake.
export const finish = {
    marble: 0,
    gold: 1,
    brass: 2,
    alabaster: 3,
    amber: 4,
    velvet: 5,
    linen: 6,
    mosaic: 7,
    reveal: 8,
    screen: 9,
    stone: 10,
    light: 11,
    floor: 12,
};
const m = finish;
const { PI, sin, cos, pow } = Math;
const both = [-1, 1],
    rise = 0.173,
    dais = rise * 7;
const closed = (frame, i) => frame[i % frame.length];
function furniture(mesh) {
    const { rod, shell, path, face } = mesh;
    function box(mat, x, y, z, w, h, d, bevel = 0.008) {
        const corner = Math.min(bevel, w * 0.39, d * 0.39);
        const edge = (a, b) =>
            terrace(w * 0.5 - a, corner, b, d * 0.5 - a).map(([u, v, t]) => [
                u + x,
                v,
                z + t,
            ]);
        const cap = Math.min(corner * 0.66, h * 0.38);
        shell(mat, [edge(0, y), edge(0, y + h - cap), edge(cap, y + h)]);
    }
    function stepPolygon(w, y, z, back) {
        return [
            [-w * 0.62, y, z - 0.2],
            [0, y, z],
            [w * 0.62, y, z - 0.2],
            [w, y, z - 0.78],
            [w, y, -1.7],
            [w - 0.45, y, back],
            [-w + 0.45, y, back],
            [-w, y, -1.7],
            [-w, y, z - 0.78],
        ];
    }
    for (let i = 0; i < 7; i++) {
        const a = i * rise;
        const top = (t, h) =>
            stepPolygon(4.19 - 0.23 * i + t, a + h, 4.4 - i * 0.418 + t, -2.21);
        shell(m.marble, [top(0, 0), top(0, rise * 0.56)]);
        shell(m.brass, [
            top(0.006, rise * 0.56),
            top(0.026, rise * 0.61),
            top(0.026, rise * 0.88),
        ]);
        shell(m.gold, [
            top(0.027, rise * 0.88),
            top(0.028, rise * 0.953),
            top(0.022, rise - 0.004),
        ]);
        shell(m.marble, [top(0.019, rise - 0.006), top(0.012, rise)]);
    }
    for (const side of both) {
        for (let i = 0; i < 7; i++) {
            const x = side * (4.268 - 0.23 * i),
                z = 3.45 - i * 0.418;
            box(m.marble, x, i * rise, z, 0.24, 0.398, 0.54, 0.024);
            box(m.gold, x, i * rise + 0.393, z, 0.246, 0.014, 0.546);
        }
    }
    // A folded bronze base, fluted apron, white upholstered seat and
    // inlaid high back. The low triangular wings reach beyond the arms.
    box(m.brass, 0, dais, 0, 1.36, 0.078, 1.34, 0.05);
    box(m.reveal, 0, dais + 0.072, 0, 1.19, 0.22, 1.13);
    for (let i = -15; i <= 15; i++)
        box(m.brass, i * 0.035, dais + 0.08, 0.57, 0.016, 0.221, 0.023);
    box(m.gold, 0, dais + 0.298, 0.021, 1.26, 0.061, 1.24);
    box(m.velvet, 0, dais + 0.359, 0.035, 1.078, 0.213, 1.12, 0.091);
    box(m.brass, 0, dais + 0.565, 0.035, 1.039, 0.014, 1.054, 0.076);
    box(m.velvet, 0, dais + 0.578, 0.035, 1.012, 0.023, 1.03, 0.078);
    const back = (y, w, d, z) => [
        [-w, y, z],
        [w, y, z],
        [w, y, z - d],
        [-w, y, z - d],
    ];
    const crown = dais + 2.59;
    shell(m.gold, [
        back(dais + 0.16, 0.598, 0.188, -0.375),
        back(crown, 0.48, 0.154, -0.53),
    ]);
    shell(m.brass, [
        back(dais + 0.46, 0.52, 0.052, -0.353),
        back(crown - 0.058, 0.425, 0.057, -0.49),
    ]);
    const depth = (y) => -0.29 - (y - dais) * 0.063;
    for (const s of both) {
        const veneer = [
            [s * 0.262, dais + 0.58, depth(dais + 0.58)],
            [s * 0.466, dais + 0.58, depth(dais + 0.58)],
            [s * 0.39, crown - 0.105, depth(crown - 0.105)],
            [s * 0.245, crown - 0.105, depth(crown - 0.105)],
        ];
        face(m.marble, s === 1 ? veneer : veneer.reverse());
        path(m.gold, veneer, 0.029, 0.041, true);
        const wing = (z) => [
            [s * 0.53, dais, z],
            [s * 0.735, dais, z],
            [s * 0.748, dais + 0.242, z],
            [s * 0.815, dais + 0.34, z],
            [s * 1.612, dais + 0.618, z],
            [s * 1.671, dais + 0.674, z],
            [s * 0.53, dais + 0.674, z],
        ];
        const rear = wing(-0.655),
            front = wing(0.606);
        for (let i = 0; i < front.length; i++) {
            const q = [
                front[i],
                closed(front, i + 1),
                closed(rear, i + 1),
                rear[i],
            ];
            face(m.brass, s === 1 ? q : q.reverse());
        }
        // Fan from the inner upper corner, inside the hollow of each arm.
        for (let i = 0; i < front.length - 2; i++) {
            const q = [front.at(-1), front[i], front[i + 1]];
            face(m.gold, s === 1 ? q : q.reverse());
        }
        path(m.gold, front, 0.023, 0.033, true);
        box(m.brass, s * 1.09, dais + 0.675, -0.023, 1.181, 0.03, 1.36);
        box(m.gold, s * 0.702, dais + 0.68, 0, 0.32, 0.102, 1.285, 0.021);
        box(m.velvet, s * 0.696, dais + 0.768, 0, 0.249, 0.04, 1.174, 0.026);
        box(m.brass, s * 0.666, dais, 0.548, 0.167, 0.782, 0.163, 0.025);
    }
    // Faceted lattice, with the same central lozenge as the tower.
    const rhomb = (x, y, u, v, z) => [
        [x, y - v, z],
        [x + u, y, z],
        [x, y + v, z],
        [x - u, y, z],
    ];
    const line = (x, y, u, v, w) =>
        path(
            m.gold,
            rhomb(x, y, u, v, 0).map(([a, b]) => [a, b, depth(b) + 0.026]),
            w,
            0.054,
            true
        );
    for (let i = 0; i < 8; i++) {
        const y = dais + 0.736 + i * 0.225;
        line(0, y, 0.206, 0.126, 0.023);
        line(0, y, 0.106, 0.065, 0.012);
    }
    const y = crown - 0.486;
    face(m.brass, rhomb(0, y, 0.428, 0.313, -0.312));
    for (const k of [1, 0.865, 0.627, 0.389])
        path(
            m.gold,
            rhomb(0, y, 0.415 * k, 0.298 * k, -0.28),
            0.028,
            0.065,
            true
        );
    for (const s of both)
        rod(
            m.gold,
            [s * 0.245, dais + 0.573, -0.304],
            [s * 0.238, crown, -0.42],
            0.026,
            0.05
        );
}

function surround(mesh) {
    const { ribbon, path, rod, face } = mesh;
    for (const s of both) {
        // Inner opening, outer blade, front depth. The bronze inner cheeks
        // step back to reveal the bright glass through the narrow centre.
        const levels = [
            [1.1, 0.54, 1.33, -0.93],
            [2.46, 0.73, 1.58, -0.978],
            [4.15, 1.237, 1.96, -0.812],
            [5.78, 0.46, 1.54, -0.94],
            [6.64, 0.46, 1.406, -0.947],
            [7.26, 0.92, 1.231, -0.818],
            [7.82, 0.382, 0.942, -0.934],
            [10.24, 0.012, 0.032, -1.22],
        ];
        const rows = levels.map(([y, a, b, z]) => [
            [s * Math.min(0.272, a * 0.9), y, -1.84],
            [s * a, y, z - 0.08],
            [s * (a + 0.046), y, z + 0.023],
            [s * Math.max(b - 0.162, a + 0.05), y, z - 0.145],
            [s * b, y, z - 0.395],
            [s * Math.max(b - 0.265, 0.01), y, -1.974],
        ]);
        for (let i = 0; i < rows.length - 1; i++) {
            for (let j = 0; j < 5; j++) {
                const color = [
                    m.brass,
                    m.gold,
                    m.marble,
                    m.alabaster,
                    m.marble,
                ][j];
                const strip = rows
                    .slice(i, i + 2)
                    .map((row) => row.slice(j, j + 2));
                ribbon(
                    color,
                    s === 1 ? strip : strip.map((pair) => pair.reverse())
                );
            }
        }
        path(
            m.gold,
            rows.map((row) => row[2]),
            0.029,
            0.026
        );
        path(
            m.gold,
            rows.slice(3).map((row) => row[1]),
            0.113,
            0.142
        );
        rod(
            m.gold,
            [0.273 * s, 1.15, -1.77],
            [0.273 * s, 7.58, -1.77],
            0.052,
            0.091
        );
        const cap = [
            [s * 1.18, 1.206, -0.96],
            [s * 1.73, 1.206, -0.972],
            [s * 2.02, 4.17, -0.68],
            [s * 1.74, 3.77, -0.49],
        ];
        face(m.marble, s === 1 ? cap : cap.slice().reverse());
        path(m.gold, cap.slice(1), 0.044, 0.067);
    }
}
// A curtain is a pleated sheet with a draw cord. The bottom fans back
// out under its own weight. Each crease has its own front and shadow.
function curtain(mesh, at, s, bias = 0) {
    const rows = [
        0, 0.16, 0.66, 1.31, 2.06, 2.22, 2.29, 2.39, 2.75, 3.95, 5.69, 8.1,
        10.78, 12.1,
    ];
    const count = 72;
    function point(i, y) {
        const t = i / count;
        const u = (y - 2.28) / 9.81;
        const width = 0.213 + (u > 0 ? 2.17 * pow(u, 0.81) : 1.19 * -u);
        const r = Math.min(1, 0.21 + Math.abs(u) * 3.42);
        const a =
            t * 2 * PI * (7 + bias) + u * 0.83 + 0.38 * sin(t * 14.2 + bias);
        const wave =
            (0.089 * sin(a) + 0.033 * sin(2 * a - 1.34) + 0.039 * sin(t * 17)) *
            r;
        const x = s * (-0.12 + width * t - 0.041 * sin(a * 0.36) * r);
        return at(
            x,
            y + 0.019 * sin(a) * (y === 0 ? 1 : 0),
            0.05 + wave + 0.23 * t * (1 - t) - 0.064 * cos(u * 4.4)
        );
    }
    for (let i = 0; i < count; i++) {
        const p = rows.map((y) =>
            s === 1
                ? [point(i, y), point(i + 1, y)]
                : [point(i + 1, y), point(i, y)]
        );
        mesh.ribbon(m.linen, p);
    }
    const band = (y) =>
        Array.from({ length: 20 }, (_, i) => {
            const a = (i * PI) / 10;
            return at(0.174 * sin(a), y, 0.13 * cos(a));
        });
    mesh.shell(m.gold, [band(2.228), band(2.307)]);
}
function gallery(mesh) {
    const { rod, face, path } = mesh;
    function windowWall(at, side) {
        // A gold-strip window, its recess and a pair of faceted piers.
        const plank = (mat, x0, x1, y0, y1, z) =>
            face(mat, [
                at(x0, y0, z),
                at(x1, y0, z),
                at(x1, y1, z),
                at(x0, y1, z),
            ]);
        const post = (mat, x, w, z, d, y = 0, h = 12.4) =>
            rod(mat, at(x, y, z), at(x, y + h, z), side ? d : w, side ? w : d);
        plank(m.screen, -0.245, 0.245, 0.16, 12.4, 0.01);
        for (const s of both) {
            post(m.brass, s * 0.26, 0.058, 0.026, 0.23);
            post(m.gold, s * 0.309, 0.037, 0.152, 0.047);
            post(m.alabaster, s * 0.429, 0.193, 0.032, 0.29);
            post(m.brass, s * 0.518, 0.029, 0.175, 0.116);
            for (let i = 0; i < 9; i++)
                post(m.stone, s * (0.599 + i * 0.049), 0.033, 0.122, 0.184);
            const shape = [
                [0.64, 0.03, 0],
                [1.36, 0.04, 0.06],
                [1.36, 2.52, 0.053],
                [1.98, 3.36, 0.284],
                [1.512, 8.35, 0.204],
                [1.26, 12.38, 0.167],
                [0.637, 12.38, 0.037],
            ];
            const base = shape.map(([x, y, z]) => at(s * x, y, z));
            const back = shape.map(([x, y]) => at(s * x, y, -0.68));
            for (let i = 1; i < base.length - 1; i++) {
                const q = [base[0], base[i], base[i + 1]];
                face(m.marble, s === 1 ? q : q.reverse());
            }
            for (let i = 0; i < base.length - 1; i++) {
                const q = [base[i], back[i], back[i + 1], base[i + 1]];
                face(i > 0 ? m.brass : m.alabaster, s === 1 ? q : q.reverse());
            }
            path(m.gold, base.slice(1, -1), 0.036, 0.027);
            post(m.marble, s * 0.982, 0.694, 0.03, 0.71, 0, 0.23);
            post(m.gold, s * 0.982, 0.703, 0.05, 0.76, 0.23, 0.047);
            post(m.marble, s * 0.982, 0.681, 0.05, 0.672, 0.277, 0.28);
        }
        post(m.marble, 0, 0.969, 0.08, 0.286, 0, 0.426);
        post(m.gold, 0, 0.993, 0.113, 0.41, 0.426, 0.052);
        if (!side) {
            for (const s of both)
                curtain(
                    mesh,
                    (x, y, z) => at(s * 0.616 + x, y, z + 0.48),
                    s,
                    s === 1 ? 0 : 1
                );
        } else {
            curtain(mesh, (x, y, z) => at(-0.59 + x, y, z + 0.48), -1);
        }
    }
    // End wall, central glass and the openings glimpsed through the drapes.
    face(m.amber, [
        [-10.9, 0, -3.19],
        [10.9, 0, -3.19],
        [10.9, 12.5, -3.19],
        [-10.9, 12.5, -3.19],
    ]);
    face(m.mosaic, [
        [-3.62, 0, -2.76],
        [3.62, 0, -2.76],
        [3.62, 9.46, -2.76],
        [-3.62, 9.46, -2.76],
    ]);
    face(m.marble, [
        [-3.62, 7.31, -2.71],
        [3.62, 7.31, -2.71],
        [3.62, 12.5, -2.71],
        [-3.62, 12.5, -2.71],
    ]);
    rod(m.brass, [-3.57, 7.37, -2.647], [3.57, 7.37, -2.647], 0.091, 0.13);
    for (const s of both) {
        for (const x of [3.98, 8.22])
            windowWall((u, y, v) => [x * s + u, y, -2.21 + v], false);
        for (const x of [0.35, 1.14, 2.02, 2.92, 5.85, 6.37, 10.02]) {
            rod(
                m.gold,
                [x * s, 0.04, -2.714],
                [x * s, 7.33, -2.714],
                0.041,
                0.071
            );
        }
        // Multi-storey side lights face the open aisle.
        face(m.amber, [
            [s * 10.86, 0, -3.2],
            [s * 10.86, 0, 26.15],
            [s * 10.86, 12.71, 26.15],
            [s * 10.86, 12.71, -3.2],
        ]);
        for (let j = 0; j < 6; j++) {
            const k = 0.36 + 4.669 * j;
            windowWall((u, y, v) => [s * (10.08 - v), y, k + s * u], true);
            rod(m.gold, [s * 9.449, 0, k], [s * 9.449, 12.5, k], 0.12, 0.14);
        }
        rod(m.marble, [s * 10, 0, -3.2], [s * 10, 0, 26.2], 0.61, 1.101);
        rod(
            m.gold,
            [s * 9.92, 0.316, -3.2],
            [s * 9.92, 0.316, 26.2],
            0.035,
            0.717
        );
    }
    face(m.marble, [
        [-11, 0, 26.13],
        [11, 0, 26.13],
        [11, 12.55, 26.13],
        [-11, 12.55, 26.13],
    ]);
    face(m.light, [
        [-10.91, 12.41, -3.2],
        [10.91, 12.41, -3.2],
        [10.91, 12.41, 26.2],
        [-10.91, 12.41, 26.2],
    ]);
    for (let i = 0; i <= 6; i++) {
        const z = -1.79 + 4.47 * i;
        rod(m.marble, [-10.2, 12.13, z], [10.2, 12.13, z], 0.44, 0.77);
        for (const s of both) {
            rod(
                m.gold,
                [-10.2, 11.87, z + 0.275 * s],
                [10.2, 11.87, z + 0.275 * s],
                0.044,
                0.073
            );
            if (i < 6)
                path(
                    m.brass,
                    [
                        [0, 12.21, z],
                        [3.78 * s, 12.21, z + 2.19],
                        [0, 12.21, z + 4.46],
                    ],
                    0.134,
                    0.16
                );
            if (i > 0) {
                const bay = 0.36 + 4.669 * (i - 1);
                rod(
                    m.marble,
                    [10.36 * s, 6.31, bay],
                    [6.71 * s, 12.11, z],
                    0.38,
                    0.61
                );
            }
        }
    }
}
export function hall() {
    const geometry = carving();
    furniture(geometry);
    surround(geometry);
    gallery(geometry);
    return geometry.pack();
}
