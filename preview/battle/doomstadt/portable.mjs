// Build only. No glTF importer, exporter or binary model in the live bundle.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { plan, surface, RADIUS } from "./plan.js";
import { forms } from "./forms.js";
import { fortress } from "./fortress.js";
import { hall, finish } from "./hall.js";
import { carving } from "./carve.js";
import { palette, embeddedMaps, mapName } from "./materials.mjs";
import { applyView, views } from "./camera.js";
import { size } from "./light.js";

const names = (ids) =>
    Object.fromEntries(Object.entries(ids).map(([name, id]) => [id, name]));
const outside = names(surface),
    inside = names(finish);
const up = new T.Vector3(0, 1, 0);

function carved({ positions, indices, finish }) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(positions, 3));
    g.setIndex(new T.BufferAttribute(indices, 1));
    g.setAttribute("finish", new T.BufferAttribute(finish, 1));
    g.computeVertexNormals();
    return g;
}

// The shader selects materials per face. Give each distinct finish an
// ordinary mesh so the carving is editable in other applications.
function surfaces(g, base = 0, room = false, bays = null) {
    const { position, normal, finish } = g.attributes;
    const materials = room ? inside : outside;
    const parts = new Map();
    const n = new T.Vector3();
    const count = g.index?.count ?? position.count;
    for (let i = 0; i < count; i++) {
        const j = g.index ? g.index.getX(i) : i;
        const key = materials[base + Math.floor(finish?.getX(j) ?? 0)];
        if (!key) throw Error("Unknown model finish");
        if (!parts.has(key))
            parts.set(key, {
                positions: [],
                normals: [],
                uv: [],
                indices: [],
                local: new Map(),
            });
        const { positions, normals, uv, indices, local } = parts.get(key);
        if (!local.has(j)) {
            local.set(j, positions.length / 3);
            const x = position.getX(j),
                y = position.getY(j),
                z = position.getZ(j);
            positions.push(x, y, z);
            n.fromBufferAttribute(normal, j);
            if (n.lengthSq() < 0.000001) n.copy(up);
            n.normalize();
            normals.push(n.x, n.y, n.z);
            const horizontal = Math.abs(n.y) > 0.7,
                across = Math.abs(n.z) >= Math.abs(n.x);
            const u = horizontal || across ? x : z,
                v = horizontal ? z : y;
            if (key === "house" && bays) {
                const [w, h, d] = bays;
                if (horizontal) uv.push(0.04, 0.017);
                else uv.push((u + 0.5) * (across ? w : d), (0.5 - v) * h);
            } else if (key === "clerestory" || key === "ribbed") {
                const glass = key === "clerestory";
                const param = g.attributes.uv;
                uv.push(
                    param.getX(j) * (glass ? 28 : 24),
                    (1 - param.getY(j)) * (glass ? 1 : 9)
                );
            } else {
                const scale =
                    key === "palace"
                        ? 133
                        : key === "amber" && !room
                          ? 14
                          : room
                            ? 4.4
                            : 21;
                uv.push(u / scale, -v / scale);
            }
        }
        indices.push(local.get(j));
    }
    return Array.from(parts, ([key, part]) => {
        const mesh = new T.BufferGeometry();
        mesh.setAttribute(
            "position",
            new T.Float32BufferAttribute(part.positions, 3)
        );
        mesh.setAttribute(
            "normal",
            new T.Float32BufferAttribute(part.normals, 3)
        );
        if (mapName(key))
            mesh.setAttribute("uv", new T.Float32BufferAttribute(part.uv, 2));
        mesh.setIndex(part.indices);
        return [mesh, key];
    });
}

function camera(scene, name) {
    const c = new T.PerspectiveCamera();
    applyView(c, views[name], 16 / 9, new Uint16Array(size * size));
    c.name = name;
    scene.add(c);
}
function mounted(scene, geo, material, name, matrices, compact) {
    if (!matrices.length) return;
    if (compact && matrices.length > 1) {
        const mesh = new T.InstancedMesh(geo, material, matrices.length);
        matrices.forEach((mat, i) => mesh.setMatrixAt(i, mat));
        mesh.name = name;
        scene.add(mesh);
    } else {
        for (const mat of matrices) {
            const mesh = new T.Mesh(geo, material);
            mesh.name = name;
            mesh.applyMatrix4(mat);
            scene.add(mesh);
        }
    }
}
function pieces(scene, form, materials, label, room = false) {
    for (const [geo, key] of surfaces(form, 0, room)) {
        const mesh = new T.Mesh(geo, materials[key]);
        mesh.name = label + " · " + key;
        scene.add(mesh);
    }
}
function architecture(scene, data, materials, compact) {
    for (const [shape, rows] of Object.entries(data.batches)) {
        const template = forms[shape](data);
        const groups = new Map();
        for (let i = 0; i < rows.length; i += 8) {
            const [x, y, z, a, w, h, d, kind] = rows.subarray(i, i + 8);
            // This file ends at the rampart. The 24 hillside lodges need
            // the web viewer's surrounding elevation model.
            if (x * x + z * z > 1000 * 1000) continue;
            const id = Math.floor(kind);
            const step = kind - id < 0.33 ? 3.36 : 4.6;
            const bays =
                id === surface.house
                    ? [w / step, h / 4.5, d / step].map((v) =>
                          Math.max(1, Math.round(v))
                      )
                    : null;
            const group = String(id) + (bays ? "." + bays.join(".") : "");
            if (!groups.has(group))
                groups.set(group, { id, bays, matrices: [] });
            const matrix = new T.Matrix4()
                .makeRotationY(a)
                .scale(new T.Vector3(w, h, d))
                .setPosition(x, y, z);
            groups.get(group).matrices.push(matrix);
        }
        for (const { id, bays, matrices } of groups.values()) {
            for (const [g, key] of surfaces(template, id, false, bays))
                mounted(
                    scene,
                    g,
                    materials[key],
                    shape + " · " + key,
                    matrices,
                    compact
                );
        }
    }
}

// No camera-facing foliage in the download. Use closed crown meshes
// at the same centres, varied by species and height.
function planting(scene, rows, materials, compact) {
    const clusters = { oak: [], ash: [], cypress: [], bloom: [] };
    const trunks = [];
    for (let i = 0; i < rows.length; i += 8) {
        const [x, y, z, h, w, kind, t] = rows.subarray(i, i + 7);
        const narrow = kind === 2,
            branch = kind >= 4;
        const r = narrow ? h * 0.1 : Math.min(h, w) * 0.43;
        const lift = branch ? 0.5 : narrow ? 0.53 : 0.625;
        const height = branch ? h * 0.52 : narrow ? h * 0.49 : h * 0.38;
        const key = narrow
            ? "cypress"
            : kind === 5
              ? "bloom"
              : t > 0.6
                ? "ash"
                : "oak";
        clusters[key].push(
            new T.Matrix4()
                .makeRotationY(t * 6.28)
                .scale(new T.Vector3(r, height, r * 0.92))
                .setPosition(x, y + lift * h, z)
        );
        if (!branch)
            trunks.push(
                new T.Matrix4()
                    .makeScale(h * 0.05, h * 0.56, h * 0.05)
                    .setPosition(x, y + h * 0.28, z)
            );
    }
    const foliage = new T.DodecahedronGeometry(1, 0);
    for (const [name, matrices] of Object.entries(clusters))
        mounted(scene, foliage, materials[name], name, matrices, compact);
    mounted(
        scene,
        new T.CylinderGeometry(0.36, 0.58, 1, 6),
        materials.bark,
        "Trunks",
        trunks,
        compact
    );
}

export function exterior(towerOnly = false) {
    const scene = new T.Scene();
    const mats = palette();
    const data = plan({ towerOnly });
    scene.name = towerOnly ? "Tower and four approaches" : "Doomstadt";
    if (!towerOnly) {
        // Support the projecting gate jambs outside the curtain wall.
        const disk = new T.Mesh(
            new T.CylinderGeometry(RADIUS + 32, RADIUS + 36, 6, 160),
            mats.walk
        );
        disk.position.y = -3.1;
        disk.name = "City platform";
        scene.add(disk);
    }
    pieces(scene, carved(fortress(surface)), mats, "Citadel");
    architecture(scene, data, mats, !towerOnly);
    planting(scene, data.trees, mats, !towerOnly);
    for (const name of towerOnly
        ? ["gate", "crown"]
        : ["skyline", "gate", "crown", "garden", "arena", "market", "map"])
        camera(scene, name);
    return scene;
}
// Translate the inlaid pavement from the court shader into physical strips
// raised just above the slab. The points are in metres down the aisle.
function inlay() {
    const mesh = carving();
    const line = (x1, z1, x2, z2, width, mat = finish.gold) => {
        const d = Math.hypot(x2 - x1, z2 - z1),
            u = ((z2 - z1) * width) / d,
            v = ((x1 - x2) * width) / d;
        mesh.face(mat, [
            [x1 - u, 0.002, z1 - v],
            [x1 + u, 0.002, z1 + v],
            [x2 + u, 0.002, z2 + v],
            [x2 - u, 0.002, z2 - v],
        ]);
    };
    for (const s of [-1, 1])
        for (const [x, w] of [
            [4.55, 0.062],
            [4.77, 0.03],
            [8.79, 0.113],
        ])
            line(s * x, -3.5, s * x, 26.5, w);
    for (const side of [-1, 1]) {
        for (const [offset, width] of [
            [0.168, 0.046],
            [0.101, 0.012],
        ]) {
            const z = 14.55 + side * offset;
            line(-10.86, z, 10.86, z, width);
        }
    }
    for (let i = -40; i <= 40; i++)
        line(0.271 * i, 14.472, 0.271 * i, 14.628, 0.0266, finish.reveal);
    for (let i = -1; i < 2; i++) {
        const center = 7.2 + 4.9 * i;
        for (const s of [-1, 1]) {
            line(0, center + 0.67 * s, 0, center + 2.45 * s, 0.047);
            line(0.67 * s, center, 2.53 * s, center, 0.04);
            for (const [x, r, w] of [
                [0, 2.35, 0.063],
                [0, 1.83, 0.033],
                [0, 0.672, 0.076],
                [0, 0.394, 0.031],
                [3.57, 1.86, 0.039],
                [3.57, 1.57, 0.065],
                [7.16, 1.28, 0.042],
                [7.16, 1.52, 0.061],
            ]) {
                for (const side of [-1, 1]) {
                    const length = x === 3.57 && side === 1 ? 4.55 - x : r;
                    for (const direction of [-1, 1]) {
                        if (x === 0 && s < 0) continue;
                        line(
                            s * x,
                            center + direction * r,
                            s * (x + side * length),
                            center + direction * (r - length),
                            w
                        );
                    }
                }
            }
        }
    }
    return carved(mesh.pack());
}
export function interior() {
    const scene = new T.Scene();
    scene.name = "Throne room";
    const mats = palette();
    pieces(scene, carved(hall()), mats, "Throne room", true);
    pieces(scene, inlay(), mats, "Pavement", true);
    const floor = new T.PlaneGeometry(22, 30)
        .rotateX(-Math.PI / 2)
        .translate(0, 0, 11.5);
    const g = floor.attributes.uv;
    for (let i = 0; i < g.count; i++) g.setXY(i, g.getX(i) * 5, g.getY(i) * 7);
    const slab = new T.Mesh(floor, mats.floor);
    slab.name = "Marble floor";
    scene.add(slab);
    camera(scene, "court");
    return scene;
}

// Three's binary writer only needs this subset of FileReader in Node.
class BlobReader {
    async readAsArrayBuffer(blob) {
        this.result = await blob.arrayBuffer();
        this.onloadend();
    }
}
export async function encode(scene) {
    const shim = !globalThis.FileReader;
    if (shim) globalThis.FileReader = BlobReader;
    try {
        const exporter = new GLTFExporter();
        exporter.register(embeddedMaps);
        const bytes = await exporter.parseAsync(scene, { binary: true });
        return Buffer.from(bytes);
    } finally {
        if (shim) delete globalThis.FileReader;
    }
}
export async function models(directory) {
    for (const [file, make] of [
        ["doomstadt", exterior],
        ["doomstadt-tower", () => exterior(true)],
        ["throne-room", interior],
    ]) {
        const bytes = await encode(make());
        if (bytes.length > 24 * 1024 * 1024)
            throw Error("Large Battleworld asset " + file);
        await writeFile(join(directory, file + ".glb"), bytes);
        console.log(file, bytes.byteLength, "bytes");
    }
}
