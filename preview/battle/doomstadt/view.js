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

export function generate(small) {
    const source = new URL("doomstadt-worker.js", document.baseURI);
    const fallback = () =>
        import(source.href).then((module) => module.buildCity(small));
    if (typeof Worker === "undefined") return fallback();
    return new Promise((resolve, reject) => {
        let worker;
        function retry() {
            worker?.terminate();
            fallback().then(resolve, reject);
        }
        try {
            worker = new Worker(source, { type: "module" });
            worker.onmessage = (e) => {
                worker.terminate();
                resolve(e.data);
            };
            worker.onerror = (e) => {
                e.preventDefault();
                retry();
            };
            worker.postMessage({ small });
        } catch {
            retry();
        }
    });
}

export function prepareTextures(small) {
    const loader = new T.TextureLoader();
    const photo = (path) =>
        loader
            .loadAsync(path)
            .then((t) => {
                t.colorSpace = T.NoColorSpace;
                t.wrapS = T.RepeatWrapping;
                t.anisotropy = 4;
                return t;
            })
            .catch(() => null);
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
    const bearing = SUN_BEARING;
    const key = new T.Vector3(
        Math.sin(bearing),
        SUN_SLOPE,
        -Math.cos(bearing)
    ).normalize();
    const sun = new T.Vector3(
        Math.sin(bearing),
        0.072,
        -Math.cos(bearing)
    ).normalize();
    const optical = lens(renderer, camera, sun);
    const sunCamera = new T.OrthographicCamera(
        -1030,
        1030,
        830,
        -830,
        40,
        3040
    );
    sunCamera.position.copy(key).multiplyScalar(1540);
    sunCamera.lookAt(0, 0, 0);
    sunCamera.updateMatrixWorld();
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
        key: { value: key },
        sunMap: { value: depth },
        sunMatrix: {
            value: new T.Matrix4().multiplyMatrices(
                sunCamera.projectionMatrix,
                sunCamera.matrixWorldInverse
            ),
        },
        texel: { value: 1 / dim },
        tops: { value: field(data.light.tops) },
        reach: { value: field(data.light.reach) },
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
    for (const [key, rows] of Object.entries(data.batches))
        add(instanced(forms[key](data), rows), stone);
    const palace = geometry(data.palace);
    palace.setAttribute("finish", new T.BufferAttribute(data.palace.finish, 1));
    add(instanced(palace, new Float32Array([0, 0, 0, 0, 1, 1, 1, 0])), stone);
    const ground = add(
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
    const hills = add(geometry(data.land), terrain, 2);
    const cityTrees = add(
        instanced(new T.PlaneGeometry(), data.trees),
        canopy,
        3
    );
    const outerTrees = add(
        instanced(new T.PlaneGeometry(), data.land.trees),
        canopy,
        4
    );
    const skyBox = add(new T.BoxGeometry(), sky, 5);
    let shadowsDirty = true,
        disposed = false;
    const resources = new Set([
        uniforms.tops.value,
        uniforms.reach.value,
        empty,
    ]);
    const ready = Promise.all(
        Object.entries(textures).map(async ([name, request]) => {
            const tex = await request;
            if (!tex) return;
            if (disposed) {
                tex.dispose();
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
            invalidate();
        })
    );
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
    const pools = reflectingPools(
        renderer,
        camera,
        uniforms,
        data.batches.block,
        small
    );
    let interior;
    function court() {
        interior ??= createCourt(renderer, camera, uniforms, small);
        return interior;
    }
    function render(sample, inside = false) {
        if (inside) {
            const hall = court();
            hall.illuminate();
            optical.draw(hall.space, sample, false, true);
            return;
        }
        if (shadowsDirty) bakeSun();
        uniforms.disc.value =
            0.00465 *
            Math.max(
                1,
                Math.tan((camera.fov * Math.PI) / 360) /
                    Math.tan((8.4 * Math.PI) / 180)
            );
        pools.reflect(scene, sample);
        optical.draw(scene, sample);
    }
    return {
        camera,
        ready,
        render,
        interiorFocus(u, v) {
            const ray = new T.Raycaster();
            ray.setFromCamera({ x: u * 2 - 1, y: 1 - v * 2 }, camera);
            return ray.intersectObjects(court().space.children)[0]?.point;
        },
        release() {
            pools.release();
            optical.release();
            interior?.release();
        },
        prepare: async () => {
            await optical.prepare(scene);
            if (!disposed) {
                camera.position.set(-1180, 380, 1900);
                camera.lookAt(0, 109, 0);
                camera.aspect = 16 / 9;
                camera.updateProjectionMatrix();
                bakeSun();
                optical.warm(scene);
            }
        },
        restore: () => {
            pools.release();
            interior?.restore();
            shadowsDirty = true;
        },
        dispose() {
            disposed = true;
            interior?.dispose();
            pools.dispose();
            shadow.dispose();
            optical.dispose();
            for (const map of resources) map.dispose();
            for (const mesh of scene.children) mesh.geometry.dispose();
            for (const m of [stone, terrain, sky, canopy, sunSolid, sunTree])
                m.dispose();
        },
    };
}
