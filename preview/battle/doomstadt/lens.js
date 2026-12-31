import * as T from "three";

const vertexShader = `
varying vec2 st;
void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
}`;

const fragmentShader = `
uniform sampler2D frame;
uniform highp sampler2D zMap;
uniform vec2 pixel;
uniform vec2 range;
uniform float unit;
uniform float settled;
uniform float cameraScale;
uniform float sampleStep;
uniform vec3 source;
varying vec2 st;

float luma(vec3 c) {return dot(c,vec3(.2126,.7152,.0722));}
float noise(vec2 p) {return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
float depth(vec2 at){
    return range.x*range.y/mix(range.y,range.x,texture2D(zMap,at).r);
}
vec3 lightAt(vec2 at) {
    vec3 x=texture2D(frame,at).rgb;
    return x*x*7.;
}
// Look for concavities in opposed pairs to cancel the gradient across
// sloped ground. Ignore silhouettes many metres in front of our point.
float relief(vec2 dir,float eye,float scale,float offset){
    vec2 delta=dir*pixel*offset;
    vec2 rise=eye-vec2(depth(st+delta),depth(st-delta));
    vec2 slope=rise*inversesqrt(rise*rise+scale*scale*offset*offset);
    vec2 mask=1.-smoothstep(vec2(8.),vec2(24.),abs(rise));
    return max(0.,dot(mask,slope)-.105);
}
void main(){
    float eye=depth(st);
    float scale=max(.001,eye*unit);
    float grain=noise(gl_FragCoord.xy+vec2(sampleStep,0.));
    vec3 c=lightAt(st);
    float a=grain*6.283185;
    vec2 u=vec2(cos(a),sin(a));
    vec2 v=vec2(-u.y,u.x);
    float radius=clamp(cameraScale*3.8/scale,1.65,15.);
    if (eye<3530. && settled>.5) {
        float occ=relief(u,eye,scale,radius)+relief(v,eye,scale,radius);
        occ+=relief((u+v)*.707,eye,scale,radius*2.);
        occ+=relief((u-v)*.707,eye,scale,max(1.,radius*.46));
        c*=1.-.38*min(1.,occ*.33)*(1.-smoothstep(2860.,3530.,eye));
    }
    vec2 axis=st-source.xy;
    axis.x*=pixel.y/pixel.x;
    float r2=dot(axis,axis);
    // Diffusion on bright stone, gold and silver. Spiral samples break up
    // the cross pattern of a fixed horizontal/vertical blur.
    vec3 bloom=vec3(0.);
    vec3 average=vec3(0.);
    vec2 off=u;
    for(int i=0;i<8;i++) {
        float r=float(i)+grain;
        vec3 l=lightAt(st+off*pixel*(.74+.207*r*r));
        if (i<3) average+=l;
        bloom+=max(l-.46,vec3(0.));
        off=mat2(-.737,.676,-.676,-.737)*off;
    }
    float sheen=min(1.,luma(average));
    c=mix(c,average/3.,mix(.23,.095,settled)*(.7+.3*sheen));
    c+=bloom*.024;
    if(source.z>0. && r2<2.){
        float exposure=source.z*exp(-r2*3.6);
        float beam=0.;
        vec2 sampleAt=clamp(source.xy,vec2(-.2),vec2(1.2));
        for(int k=0;k<7;k++){
            vec2 p=mix(st,sampleAt,(float(k)+grain)*.14);
            // No edge streaks when the sun passes outside the viewport.
            float inside=step(0.,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));
            beam+=smoothstep(.52,1.8,luma(lightAt(p)))*inside;
        }
        c+=vec3(1.,.732,.415)*exposure*(beam*.024+exp(-r2*3.8)*.189);
    }
    // A restrained highlight shoulder and a small falloff near the corners.
    vec2 vignette=st*(1.-st);
    c*=.81+.19*pow(16.*vignette.x*vignette.y,.44);
    c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
    c=pow(clamp(c,0.,1.),vec3(.4545));
    gl_FragColor=vec4(c+(grain-.5)/255.,1.);
}`;

// Accumulate several subpixel views only when resting. The globe uses the
// same non-preserved drawing buffer, so do not rely on yesterday's canvas.
const samples = [
    [0.125, -0.375],
    [0.375, 0.125],
    [-0.125, 0.375],
    [-0.375, -0.125],
];
export function lens(renderer, camera, sun) {
    const stage = new T.Scene(),
        plane = new T.PlaneGeometry(2, 2);
    const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const buffer = new T.WebGLRenderTarget(1, 1, {
        depthTexture: new T.DepthTexture(1, 1),
    });
    const still = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const uniforms = {
        frame: { value: buffer.texture },
        zMap: { value: buffer.depthTexture },
        pixel: { value: new T.Vector2() },
        range: { value: new T.Vector2() },
        unit: { value: 1 },
        settled: { value: 0 },
        cameraScale: { value: 1 },
        sampleStep: { value: 0 },
        source: { value: new T.Vector3() },
    };
    const material = new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
    });
    const quad = new T.Mesh(plane, material);
    stage.add(quad);
    const copy = new T.ShaderMaterial({
        uniforms: { image: { value: still.texture } },
        vertexShader,
        fragmentShader: `
        uniform sampler2D image;
        varying vec2 st;
        void main(){gl_FragColor=vec4(texture2D(image,st).rgb,1.);}`,
        depthTest: false,
        depthWrite: false,
    });
    const dims = new T.Vector2();
    function draw(scene, index = -1, warm = false, inside = false) {
        const previous = renderer.getRenderTarget();
        const clearing = renderer.autoClear;
        const { x: w, y: h } = warm
            ? dims.set(96, 54)
            : renderer.getDrawingBufferSize(dims);
        const sample = samples[index];
        buffer.setSize(w, h);
        try {
            if (sample) camera.setViewOffset(w, h, sample[0], sample[1], w, h);
            renderer.setRenderTarget(buffer);
            renderer.render(scene, camera);
            uniforms.pixel.value.set(1 / w, 1 / h);
            uniforms.unit.value =
                (2 * Math.tan((camera.fov * Math.PI) / 360)) / h;
            uniforms.range.value.set(camera.near, camera.far);
            uniforms.settled.value = sample ? 1 : 0;
            uniforms.sampleStep.value = index * 18.741;
            uniforms.cameraScale.value = inside ? 0.053 : 1;
            const p = uniforms.source.value;
            p.copy(sun).transformDirection(camera.matrixWorldInverse);
            const visibility = T.MathUtils.smoothstep(-p.z, 0.71, 0.96);
            p.applyMatrix4(camera.projectionMatrix)
                .multiplyScalar(0.5)
                .addScalar(0.5);
            p.z = inside ? 0 : visibility;
            quad.material = material;
            material.blending = T.NoBlending;
            if (sample) {
                still.setSize(w, h);
                renderer.setRenderTarget(still);
                if (index > 0) {
                    renderer.autoClear = false;
                    material.blending = T.CustomBlending;
                    material.blendSrc = T.ConstantAlphaFactor;
                    material.blendDst = T.OneMinusConstantAlphaFactor;
                    material.blendAlpha = 1 / (index + 1);
                }
                renderer.render(stage, screen);
                renderer.autoClear = clearing;
                quad.material = copy;
            }
            renderer.setRenderTarget(previous);
            renderer.render(stage, screen);
        } finally {
            if (sample) camera.clearViewOffset();
            renderer.autoClear = clearing;
            renderer.setRenderTarget(previous);
        }
    }
    return {
        draw,
        async prepare(scene) {
            // WebGL compiles different programs for screen and offscreen color.
            // Keep the globe's target active outside each synchronous call.
            const saved = renderer.getRenderTarget();
            const work = [];
            try {
                renderer.setRenderTarget(buffer);
                work.push(renderer.compileAsync(scene, camera));
                renderer.setRenderTarget(still);
                work.push(renderer.compileAsync(stage, screen));
                renderer.setRenderTarget(null);
                work.push(renderer.compileAsync(stage, screen));
                quad.material = copy;
                work.push(renderer.compileAsync(stage, screen));
            } finally {
                quad.material = material;
                renderer.setRenderTarget(saved);
            }
            await Promise.all(work);
        },
        warm(scene) {
            const saved = renderer.getRenderTarget();
            const probe = new T.WebGLRenderTarget(96, 54, {
                depthBuffer: false,
            });
            try {
                renderer.setRenderTarget(probe);
                draw(scene, 0, true);
            } finally {
                renderer.setRenderTarget(saved);
                probe.dispose();
            }
        },
        release: () => {
            buffer.setSize(1, 1);
            still.setSize(1, 1);
        },
        dispose() {
            plane.dispose();
            buffer.dispose();
            still.dispose();
            material.dispose();
            copy.dispose();
        },
    };
}
