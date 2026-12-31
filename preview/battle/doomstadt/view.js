import * as T from "three";
import { reflectingPools } from "./water.js";
import { SUN_BEARING, SUN_SLOPE } from "./dimensions.js";
import { lens } from "./lens.js";
import { createCourt } from "./court.js";
import * as shaders from "./shaders.js";
import { forms, instanced } from "./forms.js";
import { size } from "./light.js";
import { RADIUS, surface } from "./plan.js";

function geometry(data) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(data.positions, 3));
    g.setIndex(new T.BufferAttribute(data.indices, 1));
    g.computeVertexNormals();
    return g;
}
function field(bytes) {
    const t = new T.DataTexture(bytes, size, size);
    t.magFilter = t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
}
function placeholder() {
    const t = new T.DataTexture(new Uint8Array([110, 124, 147, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
}

export { generate } from "./generate.js";

export function prepareTextures(small) {
    // Upload decoded pixels. A "loaded" HTML image may still require an
    // expensive decode on the first frame, even after a shader probe.
    const bitmaps =
        globalThis.createImageBitmap &&
        new T.ImageBitmapLoader().setOptions({
            imageOrientation: "flipY",
            premultiplyAlpha: "none",
        });
    const images = new T.TextureLoader();
    async function photo(path) {
        try {
            const bitmap =
                bitmaps && (await bitmaps.loadAsync(path).catch(() => null));
            const texture = bitmap
                ? new T.Texture(bitmap)
                : await images.loadAsync(path);
            if (bitmap) {
                texture.flipY = false;
                texture.needsUpdate = true;
            } else await texture.image.decode?.();
            texture.colorSpace = T.NoColorSpace;
            texture.wrapS = T.RepeatWrapping;
            texture.anisotropy = 4;
            return texture;
        } catch {
            return null;
        }
    }
    const band = small ? "sky-band-4k.webp" : "sky-band-8k.webp";
    return {
        panorama: photo("sky-full-2k.webp"),
        clouds: photo("clouds.webp"),
        band: photo(band),
        forest: photo("canopy.webp"),
        profiles: photo("trees.webp"),
        ash: photo("ash.webp"),
        marble: photo("calacatta.webp"),
    };
}

export function makeCity(renderer, data, textures, small, invalidate) {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(27, 1, 0.8, 18000);
    const key = new T.Vector3();
    const sun = new T.Vector3();
    const optical = lens(renderer, camera, sun);
    const sunCamera = new T.OrthographicCamera(
        -1030,
        1030,
        830,
        -830,
        40,
        3040
    );
    const dim = Math.min(
        small ? 2048 : 4096,
        renderer.capabilities.maxTextureSize
    );
    const depth = new T.DepthTexture(dim, dim, T.UnsignedShortType);
    const shadow = new T.WebGLRenderTarget(dim, dim, {
        depthTexture: depth,
        format: T.RedFormat,
    });
    const empty = placeholder();
    const uniforms = {
        sun: { value: sun },
        dusk: { value: 0 },
        key: { value: key },
        sunMap: { value: depth },
        sunMatrix: { value: new T.Matrix4() },
        texel: { value: 1 / dim },
        tops: { value: empty },
        reach: { value: empty },
        clouds: { value: empty },
        coverMix: { value: 0 },
        disc: { value: 0.008 },
        panorama: { value: empty },
        band: { value: empty },
        bandMix: { value: 0 },
        bandWidth: { value: 4096 },
        forest: { value: empty },
        profiles: { value: empty },
        ash: { value: empty },
        ashLoaded: { value: 0 },
        treesLoaded: { value: 0 },
        forestLoaded: { value: 0 },
        marble: { value: empty },
        marbleMix: { value: 0 },
        poolMix: { value: 0 },
        poolMatrix: { value: new T.Matrix4() },
        poolMap: { value: null },
    };
    const material = (vertexShader, fragmentShader, options = {}) =>
        new T.ShaderMaterial({
            uniforms,
            vertexShader,
            fragmentShader,
            ...options,
        });
    const stone = material(shaders.solidVertex, shaders.solidFragment);
    stone.defaultAttributeValues.finish = [0];
    const terrain = material(shaders.valleyVertex, shaders.valleyFragment);
    const canopy = material(shaders.treeVertex, shaders.treeFragment);
    const sky = material(shaders.skyVertex, shaders.skyFragment, {
        side: T.BackSide,
        depthWrite: false,
    });
    const sunSolid = material(
        shaders.shadowVertex,
        "void main(){gl_FragColor=vec4(1.);}",
        { side: T.DoubleSide }
    );
    const sunTree = material(shaders.treeVertex, shaders.treeShadow, {
        side: T.DoubleSide,
    });
    function add(geo, mat, order = 0) {
        const mesh = new T.Mesh(geo, mat);
        mesh.frustumCulled = false;
        mesh.renderOrder = order;
        scene.add(mesh);
        return mesh;
    }
    const materials = [stone, terrain, sky, canopy, sunSolid, sunTree];
    const resources = new Set([empty]);
    let ground, hills, cityTrees, outerTrees, skyBox, pools;
    let shadowsDirty = true,
        warmed = false,
        disposed = false;
    // Return a time slice to the browser during construction. Long tasks
    // here would stall the pin fly-to even when no city frame is showing.
    const yieldToInput = () =>
        globalThis.scheduler?.yield?.() ??
        new Promise((resolve) => setTimeout(resolve, 0));
    async function assemble(data) {
        if (disposed) return;
        for (const name of ["tops", "reach"]) {
            const texture = field(data.light[name]);
            resources.add(texture);
            uniforms[name].value = texture;
        }
        let start = performance.now();
        for (const [key, rows] of Object.entries(data.batches)) {
            add(instanced(forms[key](data), rows), stone);
            if (performance.now() - start > 12) {
                await yieldToInput();
                if (disposed) return;
                start = performance.now();
            }
        }
        const palace = geometry(data.palace);
        palace.setAttribute(
            "finish",
            new T.BufferAttribute(data.palace.finish, 1)
        );
        add(
            instanced(palace, new Float32Array([0, 0, 0, 0, 1, 1, 1, 0])),
            stone
        );
        ground = add(
            instanced(
                new T.CylinderGeometry(0.5, 0.5, 1, 160),
                new Float32Array([
                    0,
                    -3.1,
                    0,
                    0,
                    RADIUS * 2,
                    6,
                    RADIUS * 2,
                    surface.walk + 0.28,
                ])
            ),
            stone,
            1
        );
        await yieldToInput();
        if (disposed) return;
        hills = add(geometry(data.land), terrain, 2);
        cityTrees = add(
            instanced(new T.PlaneGeometry(), data.trees),
            canopy,
            3
        );
        outerTrees = add(
            instanced(new T.PlaneGeometry(), data.land.trees),
            canopy,
            4
        );
        skyBox = add(new T.BoxGeometry(), sky, 5);
        pools = reflectingPools(
            renderer,
            camera,
            uniforms,
            data.batches.block,
            small
        );
        performance.mark("doomstadt-assembled");
    }
    async function compile() {
        // These are all regular meshes with custom vertex attributes.
        // Program keys are independent of the number of instances. Link
        // the six real materials while the worker is building their meshes.
        const probe = new T.Scene();
        const plane = new T.PlaneGeometry();
        for (const m of materials) probe.add(new T.Mesh(plane, m));
        try {
            await optical.prepare(probe);
            performance.mark("doomstadt-linked");
        } finally {
            plane.dispose();
        }
    }
    const ready = Promise.all(
        Object.entries(textures).map(async ([name, request]) => {
            const tex = await request;
            if (!tex) return;
            if (disposed) {
                tex.dispose();
                tex.image?.close?.();
                return;
            }
            resources.add(tex);
            uniforms[name].value = tex;
            if (name === "clouds") uniforms.coverMix.value = 1;
            if (name === "ash") {
                tex.wrapS = T.ClampToEdgeWrapping;
                uniforms.ashLoaded.value = 1;
                shadowsDirty = true;
            }
            if (name === "profiles") {
                uniforms.treesLoaded.value = 1;
                shadowsDirty = true;
            }
            if (name === "forest") {
                tex.wrapT = T.RepeatWrapping;
                uniforms.forestLoaded.value = 1;
            }
            if (name === "marble") {
                tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping;
                uniforms.marbleMix.value = 1;
            }
            if (name === "band") {
                uniforms.bandWidth.value = tex.image.width;
                uniforms.bandMix.value = 1;
            }
            // Pick up stragglers after the main upload pass.
            if (warmed) renderer.initTexture(tex);
            invalidate();
        })
    );
    // Keep the daylight composition. At dusk the last warm light comes
    // from just above the western horizon, behind the mountain ridges.
    // The sky, lens, reflections and shadow camera share these vectors.
    function aimSun(dusk) {
        const bearing = dusk ? -1.37 : SUN_BEARING;
        const x = Math.sin(bearing), z = -Math.cos(bearing);
        sun.set(x, dusk ? 0.028 : 0.072, z).normalize();
        if (dusk) key.copy(sun);
        else key.set(x, SUN_SLOPE, z).normalize();
        sunCamera.position.copy(key).multiplyScalar(1540);
        sunCamera.lookAt(0, 0, 0);
        sunCamera.updateMatrixWorld();
        uniforms.sunMatrix.value.multiplyMatrices(
            sunCamera.projectionMatrix,
            sunCamera.matrixWorldInverse
        );
        uniforms.dusk.value = Number(dusk);
        shadowsDirty = true;
    }
    aimSun(false);
    function bakeSun() {
        // Do not bind the shadow sampler while its depth texture is attached.
        // Switch materials for the single static bake, leaving the globe intact.
        hills.visible =
            skyBox.visible =
            ground.visible =
            outerTrees.visible =
                false;
        for (const mesh of scene.children)
            if (mesh.material === stone) mesh.material = sunSolid;
        cityTrees.material = sunTree;
        const target = renderer.getRenderTarget();
        try {
            renderer.setRenderTarget(shadow);
            renderer.render(scene, sunCamera);
            shadowsDirty = false;
        } finally {
            renderer.setRenderTarget(target);
            for (const mesh of scene.children)
                if (mesh.material === sunSolid) mesh.material = stone;
            cityTrees.material = canopy;
            hills.visible =
                skyBox.visible =
                ground.visible =
                outerTrees.visible =
                    true;
        }
    }
    let interior;
    function court() {
        interior ??= createCourt(renderer, camera, uniforms, small);
        return interior;
    }
    function render(sample, inside = false, dusk = false) {
        if (inside) {
            const hall = court();
            hall.illuminate();
            optical.draw(hall.space, sample, false, true);
            return;
        }
        if (uniforms.dusk.value !== Number(dusk)) aimSun(dusk);
        if (shadowsDirty) bakeSun();
        uniforms.disc.value =
            0.00465 *
            Math.max(
                1,
                Math.tan((camera.fov * Math.PI) / 360) /
                    Math.tan((8.4 * Math.PI) / 180)
            );
        pools.reflect(scene, sample);
        optical.draw(scene, sample, false, false, dusk);
    }
    // Each WebGL upload registers cleanup against the context that owns
    // the handle. Detach those listeners before Three creates a new context.
    // Keep the CPU geometry and decoded images for the next draw.
    function freeGPU() {
        interior?.dispose();
        pools?.dispose();
        shadow.dispose();
        optical.dispose();
        for (const map of resources) map.dispose();
        for (const mesh of scene.children) mesh.geometry.dispose();
        for (const m of materials) m.dispose();
    }
    renderer.domElement.addEventListener("webglcontextlost", freeGPU);
    return {
        camera,
        ready,
        render,
        present: optical.present,
        interiorFocus(u, v) {
            const ray = new T.Raycaster();
            ray.setFromCamera({ x: u * 2 - 1, y: 1 - v * 2 }, camera);
            return ray.intersectObjects(court().space.children)[0]?.point;
        },
        release() {
            pools?.release();
            optical.release();
            interior?.release();
        },
        prepare: async () => {
            await Promise.all([
                compile(),
                Promise.resolve(data).then(assemble),
            ]);
            // Upload after linking. Earlier uploads can force a synchronous
            // shader compile. Yield between batches of large textures.
            let start = performance.now();
            for (const texture of resources) {
                if (disposed) return;
                renderer.initTexture(texture);
                if (performance.now() - start > 10) {
                    await yieldToInput();
                    start = performance.now();
                }
            }
            if (!disposed) {
                camera.position.set(-1180, 380, 1900);
                camera.lookAt(0, 109, 0);
                camera.aspect = 16 / 9;
                camera.updateProjectionMatrix();
                bakeSun();
                optical.warm(scene);
                warmed = true;
                performance.mark("doomstadt-warmed");
            }
        },
        restore: () => {
            pools?.release();
            interior?.restore();
            shadowsDirty = true;
        },
        dispose() {
            disposed = true;
            renderer.domElement.removeEventListener("webglcontextlost", freeGPU);
            freeGPU();
            for (const map of resources) map.image?.close?.();
        },
    };
}
