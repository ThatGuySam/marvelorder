import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { frames, referenceURL } from "./references.js";
import { realms, realm } from "./realms.js";
import { city } from "./cities.js";

test("unreviewed, ambiguous and map-only sites have no landing link", () => {
    for (const slug of [
        "doombase",
        "far-east",
        "earth-311",
        "twisted-plains",
        "constructor",
        "__proto__",
        "unknown",
    ])
        assert.equal(referenceURL(slug), null);
    for (const [slug, seconds] of Object.entries(frames)) {
        assert.ok(Number.isSafeInteger(seconds) && seconds > 0);
        assert.equal(
            referenceURL(slug),
            "https://youtu.be/4xv8Z0LrlPc?t=" + seconds
        );
    }
});

test("reviewed realms build finite instance batches", () => {
    for (const [slug] of realms) {
        if (!referenceURL(slug)) continue;
        const model = realm(T, slug);
        let count = 0;
        model.traverse((mesh) => {
            if (!mesh.isInstancedMesh) return;
            count += mesh.count;
            assert.ok(mesh.instanceMatrix.array.every(Number.isFinite), slug);
        });
        assert.ok(count > 0, slug);
    }
});

test("Bar Sinister has translucent, refracting crystal facets", () => {
    const model = city(T, "sinister");
    const shader = { ...T.ShaderLib.standard, uniforms: {} };
    const crystal = model.children.find(
        (mesh) =>
            mesh.material?.transparent && mesh.material.isMeshStandardMaterial
    );
    assert.ok(crystal);
    crystal.material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader, /refract\(-eye, normal/);
    assert.ok(shader.uniforms.gemTime);
});
