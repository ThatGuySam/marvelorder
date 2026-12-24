import * as T from "three";
import { test } from "node:test";
import assert from "node:assert/strict";
import { terrain } from "./tiles.js";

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
    const { visibleTiles, morph } = mesh.material.uniforms;
    return {
        tiles: new Set(
            visibleTiles.value.slice(0, mesh.geometry.instanceCount)
        ),
        morph: morph.value,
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
