import * as T from "three";
import { randomStream } from "./plan.js";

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
