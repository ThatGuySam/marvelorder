import * as T from "three";
import { surface } from "./plan.js";

// Refresh a single planar reflection as the camera settles. The large
// garden basins set the waterline. Narrow channels reuse it a little lower.
export function reflectingPools(renderer, camera, uniforms, blocks, small) {
    const waterline = 1.52;
    const pools = [];
    for (let k = 0; k < blocks.length; k += 8) {
        if (Math.floor(blocks[k + 7]) !== surface.water) continue;
        const w = blocks[k + 4],
            d = blocks[k + 6];
        const center = new T.Vector3(blocks[k], waterline, blocks[k + 2]);
        pools.push({
            bounds: new T.Sphere(center, Math.hypot(w, d) * 0.5),
            area: w * d,
        });
    }
    const mirror = new T.PerspectiveCamera();
    const buffer = new T.WebGLRenderTarget(1, 1);
    const matrix = new T.Matrix4(),
        frustum = new T.Frustum();
    const plane = new T.Plane(),
        clip = new T.Vector4(),
        far = new T.Vector4(),
        dims = new T.Vector2();
    const eye = new T.Vector3(),
        direction = new T.Quaternion();
    let captured = false;
    function worthwhile() {
        if (camera.position.y > 680) return false;
        matrix.multiplyMatrices(
            camera.projectionMatrix,
            camera.matrixWorldInverse
        );
        frustum.setFromProjectionMatrix(matrix);
        const scale = 0.5 * camera.projectionMatrix.elements[5];
        for (const { area, bounds } of pools) {
            if (!frustum.intersectsSphere(bounds)) continue;
            const d2 = camera.position.distanceToSquared(bounds.center);
            // Skip distant water whose reflection will resolve to a few pixels.
            if (d2 < area * scale * scale * 363) return true;
        }
        return false;
    }
    let reflectedDusk;
    function reflect(scene, sample, dusk) {
        if (reflectedDusk !== dusk) captured = false;
        reflectedDusk = dusk;
        if (sample < 0) {
            const factor = captured
                ? 1 -
                  T.MathUtils.smoothstep(
                      eye.distanceTo(camera.position) +
                          direction.angleTo(camera.quaternion) * 180,
                      3,
                      35
                  )
                : 0;
            uniforms.poolMix.value = factor;
            return;
        }
        if (sample !== 0) return;
        if (!worthwhile()) {
            uniforms.poolMix.value = 0;
            captured = false;
            return;
        }
        mirror.copy(camera);
        mirror.position.y = waterline * 2 - camera.position.y;
        mirror.quaternion.x *= -1;
        mirror.quaternion.z *= -1;
        mirror.updateMatrixWorld();
        // Use the water surface as the oblique near plane. Without this,
        // buried foundations block the reflected camera below the plaza.
        plane.normal.set(0, 1, 0);
        plane.constant = -waterline - 0.19;
        plane.applyMatrix4(mirror.matrixWorldInverse);
        clip.set(
            plane.normal.x,
            plane.normal.y,
            plane.normal.z,
            plane.constant
        );
        far.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(
            mirror.projectionMatrixInverse
        );
        clip.multiplyScalar(2 / clip.dot(far));
        const p = mirror.projectionMatrix.elements;
        p[2] = clip.x;
        p[6] = clip.y;
        p[10] = clip.z + 1;
        p[14] = clip.w;
        mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
        uniforms.poolMatrix.value.multiplyMatrices(
            mirror.projectionMatrix,
            mirror.matrixWorldInverse
        );
        const saved = renderer.getRenderTarget();
        renderer.getDrawingBufferSize(dims);
        const scale = Math.min(
            0.627,
            (small ? 615 : 1024) / Math.max(dims.x, dims.y)
        );
        buffer.setSize(
            Math.max(1, Math.floor(dims.x * scale)),
            Math.max(1, Math.floor(dims.y * scale))
        );
        uniforms.poolMap.value = null;
        uniforms.poolMix.value = 0;
        try {
            renderer.setRenderTarget(buffer);
            renderer.render(scene, mirror);
            eye.copy(camera.position);
            direction.copy(camera.quaternion);
            captured = true;
        } finally {
            renderer.setRenderTarget(saved);
            uniforms.poolMap.value = buffer.texture;
            uniforms.poolMix.value = 1;
        }
    }
    function release() {
        buffer.setSize(1, 1);
        captured = false;
        uniforms.poolMix.value = 0;
    }
    return { reflect, release, dispose: () => buffer.dispose() };
}
