import * as T from "three";
import { BODY, HEIGHT, DECK, randomStream } from "./plan.js";

const half = BODY / 2,
    rise = HEIGHT - DECK;
const radiusAt = (y) => half + 42 * Math.exp(-y / 21) + 3 * Math.exp(-y / 82);
const section = (angle, y) => {
    const x = Math.sin(angle),
        z = Math.cos(angle);
    const r = radiusAt(y) / (Math.abs(x) ** 3 + Math.abs(z) ** 3) ** (1 / 3);
    return [x * r, z * r];
};
function surface(points, indices, uvs) {
    const mesh = new T.BufferGeometry();
    mesh.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    mesh.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    return mesh;
}

// Stack closed profiles, welding the seam so there is no line in the highlights.
function levels(sides, rows, vertex) {
    const points = [],
        indices = [],
        uvs = [];
    for (let j = 0; j <= rows; j++)
        for (let i = 0; i < sides; i++) {
            points.push(...vertex(i, j / rows));
            uvs.push(i / sides, j / rows);
            if (j === rows) continue;
            const a = j * sides + i,
                b = j * sides + ((i + 1) % sides);
            indices.push(a, b, b + sides, a, b + sides, a + sides);
        }
    return surface(points, indices, uvs);
}
function monolith() {
    const n = 128;
    const wall = levels(n, 64, (i, t) => {
        const y = rise * t * t;
        const [x, z] = section((i * 2 * Math.PI) / n, y);
        return [x / BODY, t * t - 0.5, z / BODY];
    });
    const index = wall.index.array;
    const cap = [];
    for (let i = 1; i < n - 1; i++)
        cap.push(64 * n, 64 * n + i, 64 * n + i + 1);
    wall.setIndex([...index, ...cap]);
    return wall;
}
function buttress() {
    return levels(12, 40, (i, t) => {
        const y = t * t * 162,
            w = Math.max(0.01, (1 - t) ** 1.44);
        const a = (i / 12) * 2 * Math.PI;
        const r = radiusAt(y);
        // Sink both ends into the terraces and the tower. The instance's
        // radial scale follows the angle of this rounded-square section.
        return [
            Math.sin(a) * 7 * w,
            y - 0.5,
            r - 4 + (3 + Math.cos(a) * 6.1) * w,
        ];
    });
}
function channel(offset) {
    return levels(4, 64, (i, t) => {
        const y = 14 + t * t * (rise - 14);
        return [
            i < 2 ? -0.5 : 0.5,
            y - 0.5,
            radiusAt(y) + offset + (i === 1 || i === 2 ? 1.42 : -1.65),
        ];
    });
}
function crown() {
    const lip = [
        [0, -0.5],
        [0.8, -0.42],
        [0.8, -0.26],
        [0.26, -0.22],
        [0.26, 0.22],
        [0.84, 0.26],
        [0.84, 0.46],
        [-0.6, 0.5],
    ];
    return levels(128, lip.length - 1, (i, t) => {
        const [d, y] = lip[Math.round(t * (lip.length - 1))];
        const [x, z] = section((i * Math.PI) / 64, rise);
        return [x * (1 + d / half), y, z * (1 + d / half)];
    });
}
function raySeal() {
    const star = new T.Shape();
    for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16;
        const radius = i % 2 ? 0.129 : i % 4 ? 0.24 : i % 8 ? 0.341 : 0.48;
        star[i === 0 ? "moveTo" : "lineTo"](
            Math.sin(a) * radius,
            Math.cos(a) * radius
        );
    }
    star.closePath();
    return new T.ExtrudeGeometry(star, {
        depth: 0.7,
        bevelSize: 0.008,
        bevelThickness: 0.14,
        bevelSegments: 2,
    }).translate(0, 0, -0.35);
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
    tower: monolith,
    root: buttress,
    inlay: () => channel(0.4),
    fillet: () => channel(1.8),
    dome: cap,
    lozenge,
    crown,
    raySeal,
    ring: () => new T.TorusGeometry(0.45, 0.043, 8, 48).scale(1, 1, 11.6),
    jewel: () => new T.OctahedronGeometry(0.5, 0),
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
