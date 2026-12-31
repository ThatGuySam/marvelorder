import * as T from "three";
import { surface as mat } from "./plan.js";
import { hip, portal } from "./quarters.js";
import { dial } from "./market.js";
import { monument } from "./memorials.js";
import { standard } from "./avenue.js";
import { arena } from "./arena.js";
import { carving } from "./carve.js";

function surface(points, indices, uvs) {
    const mesh = new T.BufferGeometry();
    mesh.setAttribute("position", new T.BufferAttribute(points, 3));
    mesh.setAttribute("uv", new T.BufferAttribute(uvs, 2));
    mesh.setIndex(new T.BufferAttribute(indices, 1));
    mesh.computeVertexNormals();
    return mesh;
}

function arch() {
    const shape = new T.Shape();
    shape.moveTo(-0.5, -0.5);
    shape.lineTo(-0.396, -0.5);
    shape.lineTo(-0.396, 0.065);
    shape.bezierCurveTo(-0.396, 0.27, -0.14, 0.379, 0, 0.394);
    shape.bezierCurveTo(0.14, 0.379, 0.396, 0.27, 0.396, 0.065);
    shape.lineTo(0.396, -0.5);
    shape.lineTo(0.5, -0.5);
    shape.lineTo(0.5, 0.5);
    shape.lineTo(-0.5, 0.5);
    shape.closePath();
    return new T.ExtrudeGeometry(shape, {
        curveSegments: 6,
        bevelEnabled: false,
        depth: 1,
    }).translate(0, 0, -0.5);
}
function lozenge() {
    const shape = new T.Shape();
    shape.moveTo(-0.47, 0);
    shape.lineTo(0, -0.47);
    shape.lineTo(0.47, 0);
    shape.lineTo(0, 0.47);
    shape.closePath();
    return new T.ExtrudeGeometry(shape, {
        depth: 0.9,
        bevelSize: 0.026,
        bevelThickness: 0.05,
        bevelSegments: 1,
    }).translate(0, 0, -0.45);
}
function cap() {
    const g = new T.SphereGeometry(0.5, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    return g.scale(1, 2, 1).translate(0, -0.5, 0);
}

function gable(stepped) {
    const s = new T.Shape();
    s.moveTo(-0.5, -0.5);
    if (stepped) {
        s.bezierCurveTo(-0.48, -0.13, -0.31, -0.23, -0.31, -0.04);
        s.bezierCurveTo(-0.29, 0.21, -0.15, 0.03, -0.12, 0.33);
        s.bezierCurveTo(-0.09, 0.55, 0.09, 0.55, 0.12, 0.33);
        s.bezierCurveTo(0.15, 0.03, 0.29, 0.21, 0.31, -0.04);
        s.bezierCurveTo(0.31, -0.23, 0.48, -0.13, 0.5, -0.5);
    } else {
        s.lineTo(0, 0.5);
        s.lineTo(0.5, -0.5);
    }
    s.closePath();
    return new T.ExtrudeGeometry(s, {
        depth: 1,
        curveSegments: 5,
        bevelEnabled: false,
    }).translate(0, 0, -0.5);
}
function cupola() {
    const profile = [
        [0.48, -0.5],
        [0.5, -0.41],
        [0.42, -0.36],
        [0.46, -0.17],
        [0.397, 0.03],
        [0.32, 0.17],
        [0.12, 0.31],
        [0.04, 0.48],
        [0, 0.5],
    ];
    return new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        24
    );
}

// Smaller relatives of the tower's rose and the court's tall glass bays.
// The moldings stand proud of the wall and cast onto the pane below.
function relief({ positions, indices, finish }, scale) {
    const g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(indices, 1));
    g.setAttribute("position", new T.BufferAttribute(positions, 3));
    g.setAttribute("finish", new T.BufferAttribute(finish, 1));
    g.setAttribute(
        "uv",
        new T.BufferAttribute(new Float32Array(finish.length * 2), 2)
    );
    g.scale(...scale);
    g.computeVertexNormals();
    return g;
}
function rosette() {
    const m = carving();
    const circle = (n, r, z, angle = 0) =>
        Array.from({ length: n }, (_, i) => {
            const a = angle + (i * Math.PI * 2) / n;
            return [Math.cos(a) * r, Math.sin(a) * r, z];
        });
    m.bezel(
        mat.bronze,
        0,
        0,
        [
            [5, -1.12],
            [5, 0.23],
            [4.52, 0.64],
            [4.12, 0.64],
            [4.12, 0.04],
        ],
        32
    );
    m.bezel(
        mat.gold,
        0,
        0,
        [
            [4.73, 0.45],
            [4.57, 0.73],
            [4.49, 0.72],
            [4.41, 0.5],
        ],
        32
    );
    m.bezel(
        mat.brass,
        0,
        0,
        [
            [4.12, 0.07],
            [4.02, 0.42],
            [3.81, 0.4],
            [3.72, 0.0],
        ],
        32
    );
    m.face(mat.emerald, circle(32, 3.84, 0.12));
    m.path(mat.gold, circle(4, 3.87, 0.34), 0.24, 0.34, true);
    m.path(mat.brass, circle(4, 2.65, 0.36, Math.PI * 0.25), 0.21, 0.3, true);
    m.path(mat.gold, circle(4, 1.96, 0.51), 0.23, 0.35, true);
    m.bezel(
        mat.gold,
        0,
        0,
        [
            [1.02, 0.12],
            [0.95, 0.81],
            [0.63, 0.88],
            [0.52, 0.47],
        ],
        16
    );
    m.face(mat.seal, circle(16, 0.68, 0.76));
    return relief(m.pack(), [0.1, 0.1, 0.1]);
}
function lancet() {
    const m = carving();
    const silhouette = (w, h, z) => [
        [-w, -h * 0.6, z],
        [0, -h, z],
        [w, -h * 0.6, z],
        [w, h * 0.6, z],
        [0, h, z],
        [-w, h * 0.6, z],
    ];
    // Line the angular opening in the same order as the throne surround.
    const rim = (finish, start, end) => {
        const a = silhouette(...start),
            b = silhouette(...end);
        for (let i = 0; i < 6; i++) {
            const j = (i + 1) % 6;
            m.face(finish, [a[i], a[j], b[j], b[i]]);
        }
    };
    rim(mat.marble, [2, 10, -0.7], [2, 10, 0.33]);
    rim(mat.marble, [2, 10, 0.33], [1.61, 8.72, 0.61]);
    rim(mat.brass, [1.61, 8.72, 0.61], [1.38, 8.13, 0.52]);
    rim(mat.gold, [1.38, 8.13, 0.52], [1.26, 7.91, 0.02]);
    m.face(mat.emerald, silhouette(1.29, 8, 0.06));
    for (const s of [-1, 1]) {
        m.path(
            mat.brass,
            [
                [0, 7.97, 0.29],
                [s * 1.33, 4.81, 0.29],
                [0, 2.02, 0.29],
                [s * 1.36, 0, 0.29],
                [0, -2.02, 0.29],
                [s * 1.33, -4.81, 0.29],
                [0, -7.97, 0.29],
            ],
            0.113,
            0.21
        );
        m.rod(
            mat.gold,
            [s * 0.5, -6.8, 0.17],
            [s * 0.5, 6.8, 0.17],
            0.094,
            0.17
        );
    }
    m.rod(mat.seal, [0, -0.37, 0.33], [0, 0.37, 0.33], 0.54, 0.35, 6);
    return relief(m.pack(), [0.25, 0.05, 0.76]);
}

export const forms = {
    block: () => new T.BoxGeometry(),
    pillar: () => new T.CylinderGeometry(0.48, 0.5, 1, 10),
    drum: () => new T.CylinderGeometry(0.5, 0.5, 1, 64),
    arch,
    dome: cap,
    lozenge,
    jewel: () => new T.OctahedronGeometry(0.5, 0),
    pitch: () => gable(false),
    scroll: () => gable(true),
    cupola,
    hip: () => relief(hip(), [1, 1, 1]),
    portal: () => relief(portal(mat), [1, 1, 1]),
    bay: () => new T.CylinderGeometry(0.5, 0.5, 1, 8).rotateY(Math.PI / 8),
    dial: () => relief(dial(mat), [1, 1, 1]),
    rosette,
    lancet,
    orbitals: () => relief(monument(mat, true), [1, 1, 1]),
    halo: () => relief(monument(mat, false), [1, 1, 1]),
    standard: () => relief(standard(mat), [1, 1, 1]),
    arena: () => relief(arena(mat), [1, 1, 1]),
    trunk: ({ wood }) => surface(wood.positions, wood.indices, wood.uv),
};

// Two vec4 attributes per instance cover orientation, dimensions and finish.
export function instanced(form, rows) {
    const g = new T.InstancedBufferGeometry();
    g.setIndex(form.index);
    for (const [k, v] of Object.entries(form.attributes)) g.setAttribute(k, v);
    const data = new T.InstancedInterleavedBuffer(rows, 8, 1);
    g.setAttribute("origin", new T.InterleavedBufferAttribute(data, 4, 0));
    g.setAttribute("volume", new T.InterleavedBufferAttribute(data, 4, 4));
    g.instanceCount = rows.length / 8;
    return g;
}
