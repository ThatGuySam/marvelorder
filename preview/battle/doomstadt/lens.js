import * as T from "three";

const vertexShader = `
varying vec2 st;
void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
}`;

// A quarter-resolution image of just the highlights. Average the energy
// before taking wide samples so tiny lamps cast a soft glow without dots.
const highlights = `
uniform sampler2D frame;
uniform vec2 pixel;
varying vec2 st;
vec3 bright(vec2 delta) {
    vec3 v=texture2D(frame,st+delta*pixel).rgb;
    return max(v*v*7.-.42,vec3(0.));
}
void main(){
    vec3 energy=bright(vec2(-1.,-1.))+bright(vec2(1.,-1.))+
                bright(vec2(-1.,1.))+bright(vec2(1.,1.));
    gl_FragColor=vec4(energy/28.,1.);
}`;
const fragmentShader = `
uniform sampler2D glow;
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
vec3 soft(vec2 offset,float level){
    return textureLod(glow,st+offset*pixel,level).rgb;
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
    // At native resolution use three close samples for the lens.
    // Two more octaves spread energy without crossing a dark edge twice.
    vec3 average=lightAt(st+u*pixel*.78)+lightAt(st+v*pixel*1.14)+lightAt(st-u*pixel*1.63);
    float sheen=min(1.,luma(average));
    c=mix(c,average/3.,mix(.23,.095,settled)*(.7+.3*sheen));
    vec3 bloom=soft(vec2(0.),.0)*.22;
    vec2 da=vec2(4.1,2.3),db=vec2(-2.3,4.1);
    bloom+=.12*(soft(da,0.)+soft(db,0.)+soft(-da,0.)+soft(-db,0.));
    bloom+=.075*(soft(da*2.25,1.42)+soft(db*2.25,1.42)+soft(-da*2.25,1.42)+soft(-db*2.25,1.42));
    c+=bloom*(.198*7.);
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
    [-0.125, -0.375],
    [0.375, -0.125],
    [0.125, 0.375],
    [-0.375, 0.125],
];
export function lens(renderer, camera, sun) {
    const stage = new T.Scene(),
        plane = new T.PlaneGeometry(2, 2);
    const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const buffer = new T.WebGLRenderTarget(1, 1, {
        depthTexture: new T.DepthTexture(1, 1),
    });
    const still = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const glow = new T.WebGLRenderTarget(1, 1, {
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
    });
    const uniforms = {
        glow: { value: glow.texture },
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
    const extract = new T.ShaderMaterial({
        uniforms: { frame: uniforms.frame, pixel: uniforms.pixel },
        vertexShader,
        fragmentShader: highlights,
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
    function draw(
        scene,
        index = -1,
        warm = false,
        inside = false,
        dusk = false
    ) {
        const previous = renderer.getRenderTarget();
        const clearing = renderer.autoClear;
        const { x: w, y: h } = warm
            ? dims.set(96, 54)
            : renderer.getDrawingBufferSize(dims);
        const sample = samples[index];
        // Photo comparisons use a shifted lens. Offset the whole frustum
        // by a subpixel and restore the photographer's crop after the draw.
        const crop = sample && camera.view?.enabled ? { ...camera.view } : null;
        buffer.setSize(w, h);
        try {
            if (crop)
                camera.setViewOffset(
                    crop.fullWidth,
                    crop.fullHeight,
                    crop.offsetX + (sample[0] * crop.width) / w,
                    crop.offsetY + (sample[1] * crop.height) / h,
                    crop.width,
                    crop.height
                );
            else if (sample)
                camera.setViewOffset(w, h, sample[0], sample[1], w, h);
            renderer.setRenderTarget(buffer);
            renderer.render(scene, camera);
            uniforms.pixel.value.set(1 / w, 1 / h);
            glow.setSize(
                Math.max(1, Math.ceil(w / 4)),
                Math.max(1, Math.ceil(h / 4))
            );
            quad.material = extract;
            renderer.setRenderTarget(glow);
            renderer.render(stage, screen);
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
            p.z = inside ? 0 : visibility * (1 - dusk);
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
            if (crop)
                camera.setViewOffset(
                    crop.fullWidth,
                    crop.fullHeight,
                    crop.offsetX,
                    crop.offsetY,
                    crop.width,
                    crop.height
                );
            else if (sample) camera.clearViewOffset();
            renderer.autoClear = clearing;
            renderer.setRenderTarget(previous);
        }
    }
    return {
        draw,
        present() {
            quad.material = copy;
            renderer.render(stage, screen);
        },
        async prepare(scene) {
            // WebGL compiles different programs for screen and offscreen color.
            // Keep the globe's target active outside each synchronous call.
            const saved = renderer.getRenderTarget();
            const work = [];
            try {
                renderer.setRenderTarget(buffer);
                work.push(renderer.compileAsync(scene, camera));
                renderer.setRenderTarget(glow);
                quad.material = extract;
                work.push(renderer.compileAsync(stage, screen));
                quad.material = material;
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
            glow.setSize(1, 1);
            still.setSize(1, 1);
        },
        dispose() {
            plane.dispose();
            buffer.dispose();
            glow.dispose();
            extract.dispose();
            still.dispose();
            material.dispose();
            copy.dispose();
        },
    };
}
