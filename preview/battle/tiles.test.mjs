import * as T from "three";
import { test } from "node:test";
import assert from "node:assert/strict";
import { outlines } from "./shards.js";
import { gallery } from "./gallery.js";
import { terrain } from "./tiles.js";
import { cutWindow, innerRadius, overhang } from "./cavity.js";

const renderer = { getDrawingBufferSize: (v) => v.set(720, 540) };
function camera(x, y, r) {
    const cam = new T.OrthographicCamera(
        x - 360 / r,
        x + 360 / r,
        y + 270 / r,
        y - 270 / r,
        0.01,
        12
    );
    cam.position.z = 4;
    cam.updateMatrixWorld();
    return cam;
}
function draw(mesh, cam) {
    mesh.updateMatrixWorld();
    mesh.onBeforeRender(renderer, null, cam);
    const { visibleTiles, morph, split } = mesh.material.uniforms;
    return {
        tiles: new Set(
            visibleTiles.value.slice(
                0,
                mesh.geometry.instanceCount / (split.value ? 4 : 1)
            )
        ),
        morph: morph.value,
        split: split.value,
    };
}
test("terrain adds vertices between scales and discards off-camera patches", () => {
    const mesh = terrain(new T.ShaderMaterial());
    const low = draw(mesh, camera(0, 0, 210));
    assert.equal(low.morph, 0);
    const geo = mesh.geometry;
    assert.ok(
        geo.index.array.byteLength + geo.attributes.position.array.byteLength <
            65536
    );
    const count = geo.drawRange.count;
    const middle = draw(mesh, camera(0, 0, 362));
    assert.ok(middle.morph > 0 && middle.morph < 1);
    assert.equal(geo.drawRange.count, count * 4);
    const high = draw(mesh, camera(0.7, -0.02, 4200));
    assert.equal(high.morph, 1);
    assert.ok(high.tiles.size > 0 && high.tiles.size < low.tiles.size / 3);
    assert.deepEqual(draw(mesh, camera(0, 0, 210)), low);
});

test("the visible set covers the rim, wrap and both poles under displacement", () => {
    const mesh = terrain(new T.ShaderMaterial());
    const p = new T.Vector3();
    for (const [yaw, pitch, x, y, r] of [
        [0, 0, 0, 0, 215],
        [0, 0, 0.829, -0.16, 1260],
        [0, 0, -0.245, 0.15, 3180],
        [Math.PI, 0, 0, 0, 4400],
        [0.8, Math.PI / 2, 0.044, 0, 3380],
        [-1.05, -Math.PI / 2, -0.012, 0.105, 4700],
        [1.457, 0.422, -0.561, 0.621, 3900],
    ]) {
        mesh.rotation.set(pitch, yaw, 0);
        const cam = camera(x, y, r);
        const { tiles } = draw(mesh, cam);
        let tested = 0;
        for (let j = 0; j < 14; j++)
            for (let i = 0; i < 28; i++) {
                for (const radius of [0.79, 0.99, 1.04])
                    for (const u of [0, 0.5, 1])
                        for (const v of [0, 0.5, 1]) {
                            p.setFromSphericalCoords(
                                radius,
                                Math.PI * (1 - (j + v) / 14),
                                Math.PI * 2 * ((i + u) / 28 - 0.5)
                            ).applyQuaternion(mesh.quaternion);
                            if (p.z < 0 && Math.hypot(p.x, p.y) < 0.78)
                                continue;
                            if (
                                p.x < cam.left ||
                                p.x > cam.right ||
                                p.y < cam.bottom ||
                                p.y > cam.top
                            )
                                continue;
                            tested++;
                            assert.ok(
                                tiles.has(j * 28 + i),
                                "visible patch missing at " +
                                    [yaw, pitch, x, y, r, i, j]
                            );
                        }
            }
        assert.ok(tested > 0);
    }
});

test("only a cropped close view splits visible tiles into four", () => {
    const mesh = terrain(new T.ShaderMaterial());
    const wide = camera(0, 0, 225);
    wide.userData.pixelRadius = 2500;
    assert.equal(draw(mesh, wide).split, false);
    const at = (r) => draw(mesh, camera(-0.25, 0.16, r));
    const middle = at(1140);
    assert.equal(middle.split, false);
    assert.equal(middle.morph, 1);
    const closer = at(1350);
    assert.ok(closer.split && closer.morph > 0 && closer.morph < 1);
    const near = at(4850);
    assert.equal(near.morph, 1);
    assert.ok(near.split && near.tiles.size > 0);
    assert.equal(mesh.geometry.instanceCount, near.tiles.size * 4);
    assert.deepEqual(at(1140), middle);
});

test("the inner lining and undercut stay in the visible set during an oblique close pass", () => {
    const mesh = terrain(new T.ShaderMaterial());
    const p = new T.Vector3(),
        q = new T.Vector3();
    const offsets = [new T.Vector3()];
    for (const z of [0, 0.5, 1])
        for (const x of [-overhang, overhang])
            for (const y of [-overhang, overhang])
                offsets.push(new T.Vector3(x, y, z));
    for (const [yaw, pitch, x, y] of [
        [-0.65, 0.06, -0.37, 0.13],
        [0.47, -0.19, -0.096, 0.049],
        [0.07, 0.52, 0.027, -0.19],
        [-0.19, -0.53, -0.25, 0.42],
    ]) {
        mesh.rotation.set(pitch, yaw, 0);
        const focus = q.set(x, y, 0.64).applyQuaternion(mesh.quaternion);
        const cam = camera(focus.x, focus.y, 4450);
        const { tiles } = draw(mesh, cam);
        let tested = 0;
        for (let j = 0; j < 14; j++)
            for (let i = 0; i < 28; i++)
                for (let v = 0; v <= 1; v += 0.125)
                    for (let u = 0; u <= 1; u += 0.125) {
                        p.setFromSphericalCoords(
                            1,
                            Math.PI * (1 - (j + v) / 14),
                            2 * Math.PI * ((i + u) / 28 - 0.5)
                        );
                        // The vertex shader never excavates outside this window.
                        if (
                            p.z < cutWindow.back ||
                            p.x < cutWindow.west ||
                            p.x > cutWindow.east ||
                            p.y < cutWindow.south ||
                            p.y > cutWindow.north
                        )
                            continue;
                        for (const r of [0.79, 1.04])
                            for (const offset of offsets) {
                                q.copy(p).multiplyScalar(r);
                                const shrink = Math.min(
                                    1,
                                    0.42 / Math.max(0.001, Math.hypot(q.x, q.y))
                                );
                                const foot = new T.Vector3(
                                    q.x * shrink,
                                    q.y * shrink,
                                    0
                                );
                                foot.z = Math.sqrt(
                                    innerRadius ** 2 - foot.lengthSq()
                                );
                                q.lerp(foot, offset.z);
                                q.x += offset.x;
                                q.y += offset.y;
                                q.applyQuaternion(mesh.quaternion);
                                if (
                                    q.x < cam.left ||
                                    q.x > cam.right ||
                                    q.y < cam.bottom ||
                                    q.y > cam.top
                                )
                                    continue;
                                tested++;
                                assert.ok(
                                    tiles.has(j * 28 + i),
                                    "Missing chamber tile at " +
                                        [i, j, yaw, pitch]
                                );
                            }
                    }
        assert.ok(tested > 0);
    }
});

// Ledges can overhang a neighbor, but a second trace of the same piece
// would cover most of one footprint. Sample the authored outlines before
// the smaller irregular bevels and side walls are extruded.
test("no raised piece is mostly a duplicate of another outline", () => {
    const samples = outlines.map(([, , ring]) => {
        const contour = ring.map(([x, y]) => new T.Vector2(x, y));
        const triangles = T.ShapeUtils.triangulateShape(contour, []);
        const covered = new Set();
        const p = new T.Vector3();
        for (const indices of triangles) {
            const triangle = new T.Triangle(
                ...indices.map(
                    (i) => new T.Vector3(contour[i].x, contour[i].y, 0)
                )
            );
            const { min, max } = new T.Box3().setFromPoints([
                triangle.a,
                triangle.b,
                triangle.c,
            ]);
            for (let x = Math.ceil(min.x * 400); x <= max.x * 400; x++)
                for (let y = Math.ceil(min.y * 400); y <= max.y * 400; y++)
                    if (triangle.containsPoint(p.set(x / 400, y / 400, 0)))
                        covered.add(1024 * x + y);
        }
        assert.ok(covered.size > 0);
        return covered;
    });
    for (let i = 0; i < samples.length; i++)
        for (let j = 0; j < i; j++) {
            let count = 0;
            const a = samples[i],
                b = samples[j];
            for (const k of a) if (b.has(k)) count++;
            assert.ok(
                count < 0.5 * Math.min(a.size, b.size),
                "Check overlapping plates " + i + " and " + j
            );
        }
});

test("the rings of every projecting plate expand without folding back across their center", () => {
    for (const [, , plate] of outlines) {
        const ring = plate.map(([x, y]) => new T.Vector2(x, y));
        const center = new T.Vector2();
        for (const v of ring) center.add(v);
        center.divideScalar(ring.length);
        for (let i = 0; i < ring.length; i++) {
            const a = ring[i].clone().sub(center);
            const b = ring[(i + 1) % ring.length].clone().sub(center);
            // Rings in shards.js sample the perimeter clockwise from
            // the mean of the authored vertices. A reversed wedge
            // would show the underside through the top of the plate.
            assert.ok(a.cross(b) < 0);
        }
    }
});

test("broken pillars and ledges stay outside the hollow", () => {
    const { index, attributes } = gallery({}).geometry;
    const corners = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
    const axis = new T.Vector3();
    assert.ok(index.count > 0);
    // A plane tangent to the cavity must separate each whole triangle
    // from the center, including the spaces between its vertices.
    for (let i = 0; i < index.count; i += 3) {
        axis.set(0, 0, 0);
        for (let j = 0; j < 3; j++)
            axis.add(
                corners[j].fromBufferAttribute(
                    attributes.position,
                    index.getX(i + j)
                )
            );
        axis.normalize();
        for (const p of corners)
            assert.ok(
                p.dot(axis) >= innerRadius,
                "ledge enters the hollow at triangle " + i / 3
            );
    }
});
