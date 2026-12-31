import { noise } from "./detail.js";
import { sitePicker } from "./sites.js";
import * as T from "three";
import { illumination } from "./plasma.js";

// RGBA8 and the depth texture take at most eight bytes per pixel.
// Keep a native 3840 × 2160 view in budget. Larger surfaces use the
// small depth pass for siting and draw the terrain directly.
const cachePixels = (64 * 1024 * 1024) / 8;

// Only the strikes and green light move at rest. Keep the rocks and weather
// at full resolution, and reuse their depth for occlusion on each new frame.
export function backdrop(
    renderer,
    scene,
    camera,
    globe,
    effects,
    lights,
    channels
) {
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
            firelight: lights.firelight,
            surge: { value: 0 },
            channels: { value: channels ?? null },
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
            uniform float surge;
            uniform sampler2D channels;
            // Energy follows the same channels as the steady green glow.
            // Reconstruct each point on the shell from depth so the light
            // stays on the edges under a drag and runs behind the columns.
            vec3 kindle(vec3 p,vec3 color){
                float radius=length(p);
                vec3 n=p/max(.001,radius);
                vec2 uv=vec2(.5+atan(n.x,n.z+.000001)/6.283185,
                             .5+asin(clamp(n.y,-1.,1.))/3.141593);
                float line=textureLod(channels,uv,0.).r;
                float lining=1.-smoothstep(.465,.568,radius);
                float path=mix(line,1.,lining);
                if(path<.052)return color;

                float veil=field3(basis*p*18.1+vec3(.0,surge*2.4,0.));
                float dust=field3(p*47.+.74*veil);
                float burn=path+.157*veil+.084*dust;
                float hot=smoothstep(.439,.928,burn);
                float arc=smoothstep(.746,1.064,burn);
                // A brief surge spills from the high western lip, follows
                // the ribs south and forks into the fissures on the night side.
                float course=.59*p.x-.77*p.y+.17*abs(p.x)+.09*veil+.036*dust;
                float delta=course-(2.7*surge-1.18);
                float crest=exp(-51.*delta*delta);
                float tail=exp(-8.*(delta+.28)*(delta+.28));
                float fade=smoothstep(.0,.14,surge)*(1.-smoothstep(.78,1.,surge));
                float raised=smoothstep(1.,1.037,radius);
                float light=(crest+.5*tail)*fade*(1.-.641*raised);
                vec3 glow=vec3(.068,.623,.114)*(.223*path+.441*hot);
                glow+=vec3(.388,.911,.128)*arc*(.281+.468*veil+.33*dust);
                return color+glow*light*(.39+.61*(1.-lining))*(1.-.89*color);
            }
            void main(){
                float z=texture2D(backdropDepth,tex).x;
                vec4 color=texture2D(backdropColor,tex);
                if(z<1.){
                    vec4 local=inverseView*vec4(vec3(tex,z)*2.-1.,1.);
                    if(surge>0.)color.rgb=kindle(local.xyz,color.rgb);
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
        firstRow = undefined;
        material.uniforms.backdropColor.value = null;
        material.uniforms.backdropDepth.value = null;
    }
    // Drop render targets while their context is still the current one.
    renderer.domElement.addEventListener("webglcontextlost", () => {
        clear();
        small?.dispose();
        small = undefined;
    });
    renderer.domElement.addEventListener("webglcontextrestored", clear);
    // Very large displays skip the full-resolution cache. A small depth
    // pass still gives strikes a surface to land on, once per settled pose.
    function capture(target) {
        const radiance = lights.radiance.value;
        const wave = lights.wave.value;
        const glow = lights.firelight.value.w;
        lights.firelight.value.w = 0;
        lights.radiance.value = dark;
        lights.wave.value = still;
        effects.visible = false;
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        effects.visible = true;
        lights.radiance.value = radiance;
        lights.wave.value = wave;
        lights.firelight.value.w = glow;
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
    function fits() {
        return (
            size.x * size.y <= cachePixels &&
            size.x <= textureLimit &&
            size.y <= textureLimit
        );
    }
    function allocate() {
        if (!cached) {
            cached = new T.WebGLRenderTarget(size.x, size.y, {
                depthTexture: new T.DepthTexture(size.x, size.y),
                minFilter: T.NearestFilter,
                magFilter: T.NearestFilter,
            });
            material.uniforms.backdropColor.value = cached.texture;
            material.uniforms.backdropDepth.value = cached.depthTexture;
        }
    }
    // When only the finer map arrives, reuse the existing color and depth
    // outside a soft strip. The map affects surface shading, never the mesh.
    // A new camera, finish or buffer interrupts the strip with a full draw.
    let firstRow;
    function sharpen() {
        const amount = lights.refinement.value;
        if (amount === 0) {
            if (firstRow !== 0) renderer.initTexture(lights.fine.value);
            firstRow = 0;
            return;
        }
        if (firstRow === undefined) {
            capture(cached);
            return;
        }
        const height = Math.ceil(size.y / 14);
        const next = Math.floor((size.y + height) * amount);
        const to = Math.min(size.y, next);
        if (to <= firstRow) return;
        cached.scissor.set(0, firstRow, size.x, to - firstRow);
        cached.scissorTest = true;
        lights.detailBand.value.set(next, height);
        try {
            capture(cached);
        } finally {
            lights.detailBand.value.set(0, 0);
            cached.scissorTest = false;
        }
        // Keep the neighboring fragments used for screen derivatives
        // together. Splitting a 2 x 2 group can leave a one-pixel seam.
        firstRow =
            amount < 1
                ? Math.max(0, Math.floor((next - height) / 2) * 2)
                : undefined;
    }
    function draw(active, moving, changed, update, surge = 0, detail = false) {
        material.uniforms.surge.value = surge;
        const composite = active || surge > 0;
        if (changed || moving || !active) sites = undefined;
        renderer.getDrawingBufferSize(size);
        if (
            cached &&
            (!composite || cached.width !== size.x || cached.height !== size.y)
        )
            clear();
        if (!composite || (moving && !surge) || !fits()) {
            current = false;
            update?.(active && !moving ? samples : null);
            renderer.render(scene, camera);
            return false;
        }
        allocate();
        if (!current || changed || moving) {
            sites = undefined;
            firstRow = undefined;
            capture(cached);
            inverse
                .copy(globe.matrixWorld)
                .invert()
                .multiply(camera.matrixWorld)
                .multiply(camera.projectionMatrixInverse);
            current = true;
        } else if (detail) sharpen();
        update?.(moving ? null : samples);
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
        return true;
    }
    // Compile both color spaces during the opening shot's terrain load.
    draw.prepare = async () => {
        renderer.getDrawingBufferSize(size);
        const ready = [renderer.compileAsync(effects, camera, scene)];
        if (fits()) {
            allocate();
            ready.push(renderer.compileAsync(quad, camera, scene));
            try {
                renderer.setRenderTarget(cached);
                ready.push(renderer.compileAsync(globe, camera, scene));
                if (size.x * size.y > 2600000)
                    ready.push(renderer.compileAsync(effects, camera, scene));
            } finally {
                renderer.setRenderTarget(null);
            }
        } else ready.push(renderer.compileAsync(globe, camera, scene));
        await Promise.all(ready);
    };
    draw.release = clear;
    return draw;
}
