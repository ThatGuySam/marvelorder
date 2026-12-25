import { innerRadius, overhang, nearCut } from "./cavity.js";
import * as T from "three";

// Render the globe in one instanced draw. UVs along a shared edge are
// computed from the same integer grid coordinates on both sides.
const columns = 28,
    rows = columns / 2,
    size = 32;
const total = columns * rows;
// The grid contains the equator, poles and every 90-degree meridian.
// Each axis reaches its extrema at a corner. Bound both relief extremes
// and allow for the full cut only on patches touching the opening.
const bounds = Array.from({ length: total }, (_, i) => {
    const unit = new T.Box3(),
        box = new T.Box3(),
        p = new T.Vector3();
    for (const x of [0, 1])
        for (const y of [0, 1]) {
            p.setFromSphericalCoords(
                1,
                Math.PI * (1 - (Math.floor(i / columns) + y) / rows),
                2 * Math.PI * (((i % columns) + x) / columns - 0.5)
            );
            unit.expandByPoint(p);
            box.expandByPoint(p.clone().multiplyScalar(0.79));
            box.expandByPoint(p.multiplyScalar(1.04));
        }
    const cut = nearCut(unit);
    if (cut) {
        // Deep walls bend toward the axis and stop on the lining.
        box.expandByPoint(new T.Vector3());
        box.min.add(new T.Vector3(-overhang, -overhang, 0));
        box.max.add(new T.Vector3(overhang, overhang, 0));
    }
    box.expandByScalar(0.0001);
    const sphere = box.getBoundingSphere(new T.Sphere());
    // Only the wall opposite the aperture closes a sight line through
    // the world. A patch containing the opening can itself face inward.
    const margin = Math.max(0, innerRadius - 0.01 - sphere.radius);
    const horizon = cut
        ? -Infinity
        : -Math.sqrt(Math.max(0, sphere.center.lengthSq() - margin * margin));
    return { box, center: sphere.center, horizon };
});

export function terrain(material) {
    const geo = new T.InstancedBufferGeometry();
    const pos = [],
        indices = [];
    for (let y = 0; y <= size; y++)
        for (let x = 0; x <= size; x++) pos.push(x, y, 0);
    for (const step of [2, 1]) {
        for (let y = 0; y < size; y += step)
            for (let x = 0; x < size; x += step) {
                const a = y * (size + 1) + x,
                    b = a + step * (size + 1);
                indices.push(b + step, b, a + step, b, a, a + step);
            }
    }
    const coarse = indices.length / 5;
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(indices);
    const body = new T.Mesh(geo, material);
    // The position attribute holds tile coordinates, not model-space points.
    body.frustumCulled = false;
    geo.boundingSphere = new T.Sphere(new T.Vector3(), 1.05);
    const view = new T.Matrix4(),
        projection = new T.Matrix4();
    const frustum = new T.Frustum(),
        pixels = new T.Vector2();
    const facing = new T.Vector3();
    const visible = new Float32Array(total);
    const morph = { value: 1 },
        split = { value: false };
    Object.assign(material.uniforms, {
        visibleTiles: { value: visible },
        morph,
        split,
    });
    body.onBeforeRender = (renderer, scene, camera) => {
        view.multiplyMatrices(camera.matrixWorldInverse, body.matrixWorld);
        projection.multiplyMatrices(camera.projectionMatrix, view);
        frustum.setFromProjectionMatrix(projection);
        facing.set(view.elements[2], view.elements[6], view.elements[10]);
        let count = 0;
        for (let i = 0; i < bounds.length; i++) {
            const { box, center, horizon } = bounds[i];
            if (center.dot(facing) < horizon) continue;
            if (frustum.intersectsBox(box)) visible[count++] = i;
        }
        const radius =
            camera.userData.pixelRadius ??
            renderer.getDrawingBufferSize(pixels).y *
                camera.projectionMatrix.elements[5] *
                0.5;
        // Subdivide a second time once the surface covers most of the
        // frame. A large monitor showing the whole globe needs no more tiles.
        const matrix = camera.projectionMatrix.elements;
        const coverage = 0.5 * Math.sqrt(matrix[0] * matrix[5]);
        const fine = Math.min(
            T.MathUtils.smoothstep(radius, 1140, 1630),
            T.MathUtils.smoothstep(coverage, 1.472, 2.016)
        );
        split.value = fine > 0;
        geo.instanceCount = count * (split.value ? 4 : 1);
        morph.value = split.value
            ? fine
            : T.MathUtils.smoothstep(radius, 282, 442);
        if (morph.value === 0) geo.setDrawRange(0, coarse);
        else geo.setDrawRange(coarse, coarse * 4);
    };
    return body;
}

export const tileVertex = `
uniform vec4 visibleTiles[${total / 4}];
uniform float morph;
uniform bool split;
varying vec2 st;
varying float innerDepth;
varying vec3 normalV,worldP,localP,hillside;
vec3 direction(vec2 t){
    float a=(fract(t.x)-.5)*6.28318530718, b=(t.y-.5)*3.14159265359;
    if(t.y<=0. || t.y>=1.)return vec3(0.,sign(b),0.);
    return vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
}
vec4 ground(vec2 t,vec3 p){
    if(t.y<=0. || t.y>=1.) t.x=.5;
    return crust(t,p);
}
// Sample the broad slope at the same physical scale even at maximum
// magnification. Computing it at shared vertices avoids a 2x2 screen pattern.
float altitude(vec2 uv){
    float mip=log2(float(textureSize(plates,0).x)/1024.);
    vec4 v=textureLod(plates,uv,mip);
    return .009*smoothstep(.429,.543,v.g)+.0023*v.b+.0019*v.a;
}
vec3 slopeAt(vec2 uv,vec3 p){
    vec2 stepUV=vec2(1./1024.,1./512.);
    float c=max(.097,length(p.xz));
    vec3 east=vec3(p.z,0.,-p.x)/c;
    vec3 north=cross(p,east);
    float u=altitude(uv+vec2(stepUV.x,0.))-altitude(uv-vec2(stepUV.x,0.));
    float v=altitude(uv+vec2(0.,stepUV.y))-altitude(uv-vec2(0.,stepUV.y));
    return normalMatrix*(east*(u/c)+north*v)*(1024./12.566371)*(1.-smoothstep(.967,.991,abs(p.y)));
}
void main(){
    int parentId=split?gl_InstanceID/4:gl_InstanceID;
    float tile=visibleTiles[parentId/4][parentId%4];
    vec2 offset=vec2(mod(tile,${columns}.),floor(tile/${columns}.));
    vec2 scale=vec2(${columns * size}.,${rows * size}.);
    if(split){
        offset=offset*2.+vec2(gl_InstanceID%2,gl_InstanceID/2%2);
        scale*=2.;
    }
    st=(offset*${size}.+position.xy)/scale;
    worldP=direction(st);
    normalV=normalMatrix*worldP;
    hillside=slopeAt(st,worldP);
    vec4 rock=ground(st,worldP);
    // Newly added vertices start on their parent edges, then gain relief.
    if(morph>0. && morph<1.){
        vec2 delta=mod(position.xy,2.)*vec2(1.,-1.)/scale;
        if(delta.x!=0. || delta.y!=0.){
            vec2 a=st+delta,b=st-delta;
            vec3 pa=direction(a),pb=direction(b);
            vec4 parent=.5*(ground(a,pa)+ground(b,pb));
            rock=mix(parent,rock,morph);
            // Interpolate the slope as well, or the lighting jumps as soon
            // as the fine index buffer replaces the coarse one.
            hillside=mix(.5*(slopeAt(a,pa)+slopeAt(b,pb)),hillside,morph);
        }
    }
    localP=rock.xyz;
    innerDepth=rock.w;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(localP,1.);
}`;
