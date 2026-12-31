import * as T from "three";
import { randomStream, surface as mat } from "./plan.js";
import { arena } from "./arena.js";
import { carving } from "./carve.js";

function surface(points, indices, uvs) {
    const mesh = new T.BufferGeometry();
    mesh.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    mesh.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    mesh.setIndex(indices);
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

// Smaller relatives of the tower's rose and the court's tall glass bays.
// The moldings stand proud of the wall and cast onto the pane below.
function relief(mesh, scale) {
    const { positions, indices, finish } = mesh.pack ? mesh.pack() : mesh;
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
    return relief(m, [0.1, 0.1, 0.1]);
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
    return relief(m, [0.25, 0.05, 0.76]);
}

// The World Tree only occupies one garden. Join its tapering branches and
// visible roots in a single draw instead of instancing cylinders per twig.
function worldTree() {
    const rng = randomStream(771),
        points = [],
        uv = [],
        indices = [];
    const unit = new T.Vector3(0, 1, 0);
    function limb(start, dir, r1, r2) {
        const q = new T.Quaternion().setFromUnitVectors(
            unit,
            dir.clone().normalize()
        );
        const base = points.length / 3;
        const count = 8;
        for (let row = 0; row < 2; row++)
            for (let i = 0; i < count; i++) {
                const a = (i * 2 * Math.PI) / count;
                const v = new T.Vector3(Math.sin(a), 0, Math.cos(a));
                v.multiplyScalar(row ? r2 : r1)
                    .applyQuaternion(q)
                    .add(start);
                if (row) v.add(dir);
                points.push(v.x, v.y - 0.5, v.z);
                uv.push(i / count, row);
                if (row) continue;
                const k = base + i,
                    n = base + ((i + 1) % count);
                indices.push(k, n, n + count, k, n + count, k + count);
            }
        return start.clone().add(dir);
    }
    const foot = new T.Vector3(0, -0.5, 0);
    const base = limb(foot, new T.Vector3(2, 17, 0), 8.2, 4.1);
    for (let i = 0; i < 16; i++) {
        const t = i * 2.4;
        const outward = (a) => new T.Vector3(Math.sin(a), 0, Math.cos(a));
        const root = limb(
            base,
            outward(t).multiplyScalar(10).setY(-14),
            3.6,
            2
        );
        limb(
            root,
            outward(t + 0.28)
                .multiplyScalar(14 + rng() * 8)
                .setY(-3.65),
            2,
            0.3
        );
        const elbow = limb(
            base,
            outward(t)
                .multiplyScalar(3 + rng() * 11)
                .setY(6 + rng() * 18),
            2.7,
            1.5
        );
        for (let k = 0; k < 4; k++) {
            const arm = outward(t + rng() - 0.5).multiplyScalar(9 + rng() * 10);
            arm.y = 20 - elbow.y * 0.4 + rng() * 7;
            const tip = limb(elbow, arm, 1.5, 0.74);
            limb(
                tip,
                outward(t + 0.7)
                    .multiplyScalar(3 + rng() * 5)
                    .setY(7),
                0.8,
                0.11
            );
        }
    }
    return surface(points, indices, uv);
}
export const forms = {
    block: () => new T.BoxGeometry(),
    pillar: () => new T.CylinderGeometry(0.48, 0.5, 1, 10),
    drum: () => new T.CylinderGeometry(0.5, 0.5, 1, 64),
    arch,
    dome: cap,
    lozenge,
    jewel: () => new T.OctahedronGeometry(0.5, 0),
    rosette,
    lancet,
    arena: () => relief(arena(mat), [1, 1, 1]),
    trunk: worldTree,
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
