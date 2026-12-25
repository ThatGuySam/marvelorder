import * as T from "three";
import { illumination } from "./plasma.js";

// At a stationary close-up only the strikes move. Keep the rocks and weather
// at full resolution, and reuse their depth for occlusion on each new frame.
export function backdrop(renderer, scene, camera, globe, effects, lights) {
    const size = new T.Vector2();
    const dark = [new T.Color(0), new T.Color(0)];
    const inverse = new T.Matrix4();
    const material = new T.ShaderMaterial({
        uniforms: {
            flash: lights.flash,
            radiance: lights.radiance,
            inverseView: { value: inverse },
            backdropColor: { value: null },
            backdropDepth: { value: null },
        },
        vertexShader: `
            varying vec2 tex;
            void main(){
                tex=uv;
                gl_Position=vec4(position.xy,0.,1.);
            }`,
        fragmentShader:
            illumination +
            `
            uniform mat4 inverseView;
            uniform sampler2D backdropColor;
            uniform highp sampler2D backdropDepth;
            varying vec2 tex;
            void main(){
                float z=texture2D(backdropDepth,tex).x;
                vec4 color=texture2D(backdropColor,tex);
                if(z<1.){
                    vec4 local=inverseView*vec4(vec3(tex,z)*2.-1.,1.);
                    color.rgb=spill(normalize(local.xyz),color.rgb);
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
    let cached;
    let current = false;
    function clear() {
        cached?.dispose();
        cached = undefined;
        current = false;
        material.uniforms.backdropColor.value = null;
        material.uniforms.backdropDepth.value = null;
    }
    renderer.domElement.addEventListener("webglcontextrestored", clear);
    return (active, moving, changed) => {
        renderer.getDrawingBufferSize(size);
        if (
            cached &&
            (!active || cached.width !== size.x || cached.height !== size.y)
        )
            clear();
        if (!active || moving || size.x * size.y > 4000000) {
            current = false;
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
            const radiance = lights.radiance.value;
            lights.radiance.value = dark;
            effects.visible = false;
            renderer.setRenderTarget(cached);
            renderer.render(scene, camera);
            renderer.setRenderTarget(null);
            effects.visible = true;
            lights.radiance.value = radiance;
            inverse
                .copy(globe.matrixWorld)
                .invert()
                .multiply(camera.matrixWorld)
                .multiply(camera.projectionMatrixInverse);
            current = true;
        }
        quad.visible = true;
        globe.visible = false;
        renderer.render(scene, camera);
        globe.visible = true;
        quad.visible = false;
    };
}
