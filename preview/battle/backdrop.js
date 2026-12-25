import { noise } from "./detail.js";
import { sitePicker } from "./sites.js";
import * as T from "three";
import { illumination } from "./plasma.js";

// RGBA8 and the depth texture take at most eight bytes per pixel.
// Keep a native 3840 × 2160 view in budget. Larger surfaces use the
// small depth pass for siting and draw the terrain directly.
const cachePixels = (64 * 1024 * 1024) / 8;

// At a stationary close-up only the strikes move. Keep the rocks and weather
// at full resolution, and reuse their depth for occlusion on each new frame.
export function backdrop(renderer, scene, camera, globe, effects, lights) {
    const size = new T.Vector2();
    const textureLimit = renderer.capabilities.maxTextureSize;
    const dark = lights.radiance.value.map(() => new T.Color(0));
    const still = lights.wave.value.map(() => new T.Vector4());
    const inverse = new T.Matrix4();
    const material = new T.ShaderMaterial({
        uniforms: {
            volume: lights.volume,
            flash: lights.flash,
            radiance: lights.radiance,
            wave: lights.wave,
            smokePass: lights.smokePass,
            smoke: { value: null },
            inverseView: { value: inverse },
            backdropColor: { value: null },
            backdropDepth: lights.rockDepth,
        },
        vertexShader: `
            varying vec2 tex;
            void main(){
                tex=uv;
                gl_Position=vec4(position.xy,0.,1.);
            }`,
        fragmentShader:
            noise +
            illumination +
            `
            uniform mat4 inverseView;
            uniform sampler2D smoke;
            uniform int smokePass;
            uniform sampler2D backdropColor;
            uniform highp sampler2D backdropDepth;
            varying vec2 tex;
            void main(){
                float z=texture2D(backdropDepth,tex).x;
                vec4 color=texture2D(backdropColor,tex);
                if(z<1.){
                    vec4 local=inverseView*vec4(vec3(tex,z)*2.-1.,1.);
                    color.rgb=spill(local.xyz,color.rgb);
                }
                if(smokePass==2){
                    vec4 cloud=texture2D(smoke,tex);
                    color=cloud+color*(1.-cloud.a);
                }
                gl_FragDepth=z;
                gl_FragColor=color;
            }`,
        depthFunc: T.AlwaysDepth,
    });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    quad.visible = false;
    scene.add(quad);
    let cached, sites, readSites, small, smoke;
    let current = false;
    function clear() {
        cached?.dispose();
        cached = undefined;
        smoke?.dispose();
        smoke = undefined;
        material.uniforms.smoke.value = null;
        sites = undefined;
        current = false;
        material.uniforms.backdropColor.value = null;
        material.uniforms.backdropDepth.value = null;
    }
    renderer.domElement.addEventListener("webglcontextrestored", clear);
    // Very large displays skip the full-resolution cache. A small depth
    // pass still gives strikes a surface to land on, once per settled pose.
    function capture(target) {
        const radiance = lights.radiance.value;
        const wave = lights.wave.value;
        lights.radiance.value = dark;
        lights.wave.value = still;
        effects.visible = false;
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        effects.visible = true;
        lights.radiance.value = radiance;
        lights.wave.value = wave;
    }
    function samples() {
        if (!sites) {
            readSites ??= sitePicker(renderer, camera);
            if (!current) {
                small ??= new T.WebGLRenderTarget(192, 192, {
                    depthTexture: new T.DepthTexture(192, 192),
                });
                capture(small);
            }
            sites = readSites((current ? cached : small).depthTexture);
        }
        return sites;
    }
    // A plume contains many overlapping volumes. Bound that work on
    // large displays while keeping the terrain, sparks and shock at 1:1.
    // Ray integration still stops at the native depth of the rock.
    function renderSmoke() {
        if (!smoke) {
            const scale = Math.sqrt(1048576 / (size.x * size.y));
            smoke = new T.WebGLRenderTarget(
                Math.max(1, Math.floor(size.x * scale)),
                Math.max(1, Math.floor(size.y * scale)),
                { depthBuffer: false }
            );
            lights.smokeTexel.value.set(1 / smoke.width, 1 / smoke.height);
            material.uniforms.smoke.value = smoke.texture;
        }
        const alpha = renderer.getClearAlpha();
        lights.smokePass.value = 1;
        renderer.setClearAlpha(0);
        renderer.setRenderTarget(smoke);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        renderer.setClearAlpha(alpha);
        lights.smokePass.value = 2;
    }
    return (active, moving, changed, update) => {
        if (changed || moving || !active) sites = undefined;
        renderer.getDrawingBufferSize(size);
        if (
            cached &&
            (!active || cached.width !== size.x || cached.height !== size.y)
        )
            clear();
        if (
            !active ||
            moving ||
            size.x * size.y > cachePixels ||
            size.x > textureLimit ||
            size.y > textureLimit
        ) {
            current = false;
            update?.(active && !moving ? samples : null);
            renderer.render(scene, camera);
            return;
        }
        if (!cached) {
            cached = new T.WebGLRenderTarget(size.x, size.y, {
                depthTexture: new T.DepthTexture(size.x, size.y),
                minFilter: T.NearestFilter,
                magFilter: T.NearestFilter,
            });
            material.uniforms.backdropColor.value = cached.texture;
            material.uniforms.backdropDepth.value = cached.depthTexture;
        }
        if (!current || changed) {
            sites = undefined;
            capture(cached);
            inverse
                .copy(globe.matrixWorld)
                .invert()
                .multiply(camera.matrixWorld)
                .multiply(camera.projectionMatrixInverse);
            current = true;
        }
        update?.(samples);
        globe.visible = false;
        lights.softParticles.value = true;
        if (
            size.x * size.y > 2600000 &&
            lights.wave.value.some((front) => front.x > 0)
        )
            renderSmoke();
        quad.visible = true;
        renderer.render(scene, camera);
        lights.smokePass.value = 0;
        lights.softParticles.value = false;
        globe.visible = true;
        quad.visible = false;
    };
}
