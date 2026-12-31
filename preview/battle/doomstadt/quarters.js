import { carving } from "./carve.js";

// The new houses use the same clipped lintel as the palace. One set of
// vertices serves all the doors so their recesses and steps stay visible
// from oblique angles without a draw call per doorway.
export function portal(m) {
    const { face, rod, pack } = carving();
    const outline = (w, h, shoulder, z) => [
        [-w, 0, z],
        [w, 0, z],
        [w, h - shoulder, z],
        [w * 0.42, h, z],
        [-w * 0.42, h, z],
        [-w, h - shoulder, z],
    ];
    const ladder = [
        [m.jamb, 0.5, 1, 0.14, -0.47],
        [m.stone, 0.5, 1, 0.14, 0.22],
        [m.marble, 0.413, 0.947, 0.133, 0.36],
        [m.brass, 0.387, 0.913, 0.129, 0.38],
        [m.jamb, 0.354, 0.889, 0.127, 0.054],
    ];
    let before;
    for (const [mat, ...args] of ladder) {
        const ring = outline(...args);
        if (before)
            for (let j = 1; j < ring.length; j++) {
                const k = (j + 1) % 6;
                face(mat, [before[j], before[k], ring[k], ring[j]]);
            }
        before = ring;
    }
    face(m.iron, before);
    // Transom, center rail, and an arrowhead inlaid over the double doors.
    rod(m.bronze, [-0.35, 0.72, 0.078], [0.35, 0.72, 0.078], 0.029, 0.045);
    rod(m.brass, [0, 0.08, 0.091], [0, 0.725, 0.091], 0.023, 0.035);
    face(m.lamp, [
        [0, 0.737, 0.097],
        [0.137, 0.806, 0.097],
        [0, 0.875, 0.097],
        [-0.137, 0.806, 0.097],
    ]);
    for (const side of [-1, 1]) {
        const leaf = [
            [side * 0.054, 0.084, 0.073],
            [side * 0.312, 0.084, 0.073],
            [side * 0.312, 0.678, 0.073],
            [side * 0.054, 0.678, 0.073],
        ];
        face(m.bronze, side > 0 ? leaf : leaf.reverse());
    }
    rod(m.stone, [-0.481, 0.049, 0.18], [0.481, 0.049, 0.18], 0.093, 0.617);
    const model = pack();
    for (let j = 1; j < model.positions.length; j += 3)
        model.positions[j] -= 0.5;
    return model;
}

// Build a hipped roof along the long axis. Separate faces give the four
// planes their own normals and keep the ridge sharp in raking light.
export function hip() {
    const { shell, pack } = carving();
    const corners = (w, d, y) => [
        [-w, y, d],
        [w, y, d],
        [w, y, -d],
        [-w, y, -d],
    ];
    shell(0, [corners(0.5, 0.5, -0.5), corners(0.335, 0.019, 0.5)]);
    return pack();
}
// Secondary building parts have their own random stream. An extra window
// must never rearrange the parcels, avenues or sight lines through the city.
export function ornament({ place, part, occlude, around }, m, draw) {
    const piece = (shape, mat, x, y, z, w, h, d, angle = 0) =>
        part(shape, mat, x, y, z, w, h, d, angle, draw());
    const brick = (mat, ...args) => piece("block", mat, ...args);

    function streetFront(x, z, w, d, ground, stories, style) {
        const side = d > w,
            length = Math.max(w, d),
            depth = Math.min(w, d);
        const turn =
            (side ? Math.PI * 0.5 : 0) + ((side ? x : z) < 0 ? Math.PI : 0);
        place(x, z, turn, () => {
            const count = length > 52 ? 3 : 1;
            for (let k = 0; k < count; k++) {
                const u = length * 0.316 * (k - (count - 1) * 0.5);
                const width = style < 0.36 ? 4.52 : 3.56;
                part(
                    "portal",
                    0,
                    u,
                    ground,
                    depth * 0.5 + 0.33,
                    width,
                    4.24,
                    1.44,
                    0,
                    0
                );
                if (stories < 2 || draw() < 0.45) continue;
                brick(
                    m.stone,
                    u,
                    ground + 4.29,
                    depth * 0.5 + 0.32,
                    width + 0.89,
                    0.47,
                    2.12
                );
                brick(
                    style > 0.35 ? m.jamb : m.copper,
                    u,
                    ground + 4.75,
                    depth * 0.5 + 1.19,
                    width + 0.61,
                    0.88,
                    0.21
                );
                brick(
                    m.brass,
                    u,
                    ground + 5.62,
                    depth * 0.5 + 1.19,
                    width + 0.66,
                    0.087,
                    0.29
                );
                for (const side of [-1, 1])
                    brick(
                        m.stone,
                        u + side * (width * 0.5 + 0.36),
                        ground + 4.7,
                        depth * 0.5 + 0.664,
                        0.24,
                        1.11,
                        1.49
                    );
            }
        });
    }

    function pitched(x, z, w, d, eave, style) {
        const span = Math.max(w, d),
            depth = Math.min(w, d);
        const rise = Math.min(depth * (0.2 + draw() * 0.22), 10.6);
        place(x, z, d > w ? Math.PI / 2 : 0, () => {
            const tile =
                style > 0.66 ? m.tile : style > 0.41 ? m.copper : m.shingle;
            piece("hip", tile, 0, eave, 0, span + 0.54, rise, depth + 0.54);
            brick(
                tile === m.copper ? m.brass : m.jamb,
                0,
                eave + rise - 0.22,
                0,
                span * 0.68,
                0.49,
                depth * 0.045 + 0.18
            );
            if (span > 16) {
                for (const s of [-1, 1]) {
                    const u = span * 0.29 * s,
                        v = depth * 0.11;
                    const h = eave + rise;
                    brick(
                        m.stone,
                        u,
                        h - rise * 0.39,
                        v,
                        1.96,
                        rise * 0.39 + 1.53,
                        1.62
                    );
                    brick(m.jamb, u, h + 1.49, v, 2.13, 0.47, 1.91);
                }
            }
            if (span > 28 && depth > 14) {
                const count = Math.min(5, Math.floor(span / 11));
                for (let k = 0; k < count; k++) {
                    const u = ((k - (count - 1) * 0.5) * span * 0.74) / count;
                    const base = eave + rise * 0.14,
                        v = depth * 0.423;
                    brick(m.stone, u, base - 0.39, v - 1.92, 3.19, 2.23, 3.94);
                    brick(m.glass, u, base + 0.12, v + 0.04, 2.61, 1.58, 0.19);
                    piece(
                        "pitch",
                        tile,
                        u,
                        base + 1.8,
                        v - 1.82,
                        3.72,
                        1.64,
                        4.24
                    );
                }
            }
        });
        occlude(x, z, w * 0.84, d * 0.84, eave + rise * 0.73);
    }

    // The four domes framing the castle have matching axial lanterns.
    // Further away smaller public halls have a patinated roof or high drum.
    function lantern(eave, r, tall, corner) {
        const scale = r / 26,
            span = 6.6 * scale;
        const oct = (mat, y, w, h) => piece("bay", mat, 0, y, 0, w, h, w);
        oct(m.marble, eave - 0.52, span, 1.17);
        oct(m.brass, eave + 0.57, span * 1.14, 0.38);
        if (tall) {
            oct(m.emerald, eave + 0.91, span * 0.77, span * 0.89);
            around(
                8,
                span * 0.37,
                () =>
                    brick(m.marble, 0, eave + 0.89, 0, 0.61, span * 0.88, 0.56),
                Math.PI * 0.125
            );
            oct(m.brass, eave + 0.82 + span * 0.87, span * 0.94, 0.6);
        }
        const base = eave + 0.94 + (tall ? span * 0.91 : 0);
        piece(
            "cupola",
            corner ? m.bronze : m.copper,
            0,
            base,
            0,
            span,
            span * 0.67,
            span
        );
        piece(
            "pillar",
            m.brass,
            0,
            base + span * 0.62,
            0,
            0.31,
            span * 0.65,
            0.31
        );
        piece("jewel", m.gold, 0, base + span * 1.18, 0, 0.87, 1.31, 0.87);
    }
    // Eight open walks mark the edge of the palace precinct. Keep the
    // portico silhouette low so the gardens can still be seen from the city.
    function cover(span, depth, bays, y) {
        const roof = depth + 1.07;
        const beam = (shape, mat, x, dy, z, w, h, d, seed = 0.52) =>
            part(shape, mat, x, y + dy, z, w, h, d, 0, seed);
        if (depth < 7) {
            beam("hip", m.shingle, 0, 0, 0, span + 0.8, 1.34, roof);
            return;
        }
        const width = span / bays;
        const cross = width * 1.18;
        const half = (span - cross) * 0.5;
        const outside = (span - half) * 0.5;
        for (const s of [-1, 1]) {
            beam(
                "hip",
                m.shingle,
                s * outside,
                0,
                0,
                half + 0.81,
                2.74,
                roof,
                0.76
            );
            beam(
                "block",
                m.marble,
                s * outside,
                2.62,
                0,
                half * 0.69,
                0.37,
                0.77
            );
            // Stone piers at both ends carry the daylight lamps.
            const end = s * span * 0.5;
            beam("block", m.jamb, end, -1.93, 0, 2.74, 3.02, roof + 0.57);
            beam("block", m.brass, end, 1.08, 0, 2.93, 0.32, roof + 0.86);
            beam("block", m.marble, end, 1.4, 0, 2.65, 0.64, roof + 0.65);
            for (const side of [-1, 1]) {
                const z = side * (depth * 0.5 - 0.53);
                beam("bay", m.bronze, end, 2.04, z, 1.86, 0.42, 1.86);
                beam("jewel", m.lamp, end, 2.21, z, 1.27, 2.44, 1.27);
                beam("bay", m.brass, end, 4.27, z, 1.2, 0.23, 1.2);
            }
            // A triangular return over the middle arch repeats the slit
            // and faceted diamond above the stairs at the throne.
            const z = s * (roof * 0.5 + 0.85);
            beam("pitch", m.marble, 0, 1.05, z, cross, 4.34, 0.33);
            beam(
                "pitch",
                m.copper,
                0,
                1.32,
                z + s * 0.19,
                cross - 2.19,
                3.21,
                0.17
            );
            beam("lozenge", m.gold, 0, 0.48, z + s * 0.43, 1.72, 3.43, 0.34);
            beam("lozenge", m.jamb, 0, 0.94, z + s * 0.66, 1.09, 2.26, 0.23);
        }
        beam("block", m.marble, 0, -1, 0, cross - 0.84, 1.83, roof + 1);
        beam("block", m.brass, 0, 0.78, 0, cross + 0.28, 0.37, roof + 2.33);
        beam("pitch", m.marble, 0, 1.13, 0, cross + 0.23, 4.59, roof + 1.6);
        beam("pitch", m.copper, 0, 1.43, 0, cross + 0.27, 4.82, roof + 1.47);
        beam("block", m.brass, 0, 6.1, 0, 0.42, 0.33, roof + 1.74);
    }
    function rotunda(w, r, e, h, tall, corner) {
        lantern(e + 13 + h, r, tall, corner);
        around(4, w * 0.496, () => {
            // A raised porch runs beyond the row of arches. Its gable
            // conceals part of the terrace edge when seen from below.
            const portico = w * 0.327;
            // Meet the inner wall behind the middle arch. Fix the values
            // here to preserve the existing city and roof variations.
            const wall = 0.004 * w - 2.5;
            const span = w * 0.103,
                rise = 0.73 * e;
            part("portal", 0, 0, 3, wall + 0.51, span, rise, 1.86, 0, 0);
            part(
                "block",
                m.marble,
                0,
                3 + rise,
                wall + 0.2,
                span * 1.17,
                0.71,
                1.47,
                0,
                0.62
            );
            part(
                "block",
                m.brass,
                0,
                3.61 + rise,
                wall + 0.32,
                span * 1.19,
                0.18,
                1.63,
                0,
                0.46
            );
            brick(m.stone, 0, 0.12, 2.38, portico + 2.61, 3, 6.51);
            for (let k = 0; k < 9; k++)
                brick(
                    m.stair,
                    0,
                    0.048,
                    5.87 + k * 0.46,
                    portico + 2.9 + k * 0.35,
                    3.02 - k * 0.33,
                    0.58
                );
            for (let k = 0; k < 4; k++) {
                const u = portico * 0.31 * (k - 1.5);
                brick(m.stone, u, 3.08, 4.36, 2.65, 1.23, 2.67);
                piece("pillar", m.marble, u, 4.29, 4.36, 1.94, e - 0.23, 1.94);
                brick(m.brass, u, e + 3.44, 4.36, 2.21, 0.41, 2.28);
                brick(m.stone, u, e + 3.82, 4.36, 2.57, 0.84, 2.62);
            }
            brick(m.marble, 0, e + 4.63, 2.24, portico + 3, 1.28, 7.45);
            brick(m.brass, 0, e + 5.88, 2.31, portico + 3.62, 0.43, 7.67);
            piece(
                "pitch",
                m.stone,
                0,
                e + 6.28,
                2.52,
                portico + 3.41,
                5.47,
                7.19
            );
            piece(
                "pitch",
                m.jamb,
                0,
                e + 6.76,
                6.16,
                portico - 0.41,
                3.94,
                0.43
            );
            piece("lozenge", m.gold, 0, e + 6.85, 6.47, 2.35, 3.74, 0.48);
            for (const s of [-1, 1]) {
                const u = s * (w * 0.43),
                    v = -w * 0.063;
                brick(m.marble, u, e + 7.34, v, 5.62, 1.61, 5.62);
                brick(m.brass, u, e + 8.94, v, 5.22, 0.34, 5.32);
                if (tall) {
                    piece("bay", m.jamb, u, e + 9.25, v, 3.81, 5.19, 3.81);
                    piece("cupola", m.copper, u, e + 14.4, v, 5.13, 4.53, 5.13);
                } else piece("hip", m.marble, u, e + 9.27, v, 5.28, 3, 5.32);
            }
        });
    }
    return { pitched, streetFront, rotunda, cover };
}
