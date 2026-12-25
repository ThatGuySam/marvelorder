import * as T from "three";

// Render the globe in one instanced draw. UVs along a shared edge are
// computed from the same integer grid coordinates on both sides.
const columns = 28,
    rows = columns / 2,
    size = 32;
const total = columns * rows;
const centers = Array.from({ length: total }, (_, i) =>
    new T.Vector3().setFromSphericalCoords(
        0.916,
        Math.PI * (1 - (Math.floor(i / columns) + 0.5) / rows),
        2 * Math.PI * (((i % columns) + 0.5) / columns - 0.5)
    )
);

// Displaced radii are in [.79, 1.04]. The arc from center to corner is at
// most sqrt(2) * pi / columns. This sphere encloses both levels including
// intermediate triangles and any radial displacement within that range.
const bound = Math.hypot(0.128, (Math.SQRT2 * Math.PI) / columns);
const boundSphere = new T.Sphere(undefined, bound);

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
    const morph = { value: 1 };
    Object.assign(material.uniforms, {
        visibleTiles: { value: visible },
        morph,
    });
    body.onBeforeRender = (renderer, scene, camera) => {
        view.multiplyMatrices(camera.matrixWorldInverse, body.matrixWorld);
        projection.multiplyMatrices(camera.projectionMatrix, view);
        frustum.setFromProjectionMatrix(projection);
        facing.set(view.elements[2], view.elements[6], view.elements[10]);
        let count = 0;
        for (let i = 0; i < centers.length; i++) {
            const center = centers[i];
            // Even the tallest ridge of this patch is behind the inner sphere.
            if (center.dot(facing) < -0.79) continue;
            boundSphere.center.copy(center);
            if (frustum.intersectsSphere(boundSphere)) visible[count++] = i;
        }
        geo.instanceCount = count;
        const radius =
            camera.userData.pixelRadius ??
            renderer.getDrawingBufferSize(pixels).y *
                camera.projectionMatrix.elements[5] *
                0.5;
        morph.value = T.MathUtils.smoothstep(radius, 282, 442);
        if (morph.value === 0) geo.setDrawRange(0, coarse);
        else geo.setDrawRange(coarse, coarse * 4);
    };
    return body;
}

export const tileVertex = `
uniform vec4 visibleTiles[${total / 4}];
uniform float morph;
varying vec2 st;
varying vec3 normalV,worldP,localP,hillside;
vec3 direction(vec2 t){
    float a=(fract(t.x)-.5)*6.28318530718, b=(t.y-.5)*3.14159265359;
    if(t.y<=0. || t.y>=1.)return vec3(0.,sign(b),0.);
    return vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
}
vec3 ground(vec2 t,vec3 p){
    if(t.y<=0. || t.y>=1.) t.x=.5;
    return p*elevation(t,p);
}
// Sample the broad slope at the same physical scale even at maximum
// magnification. Computing it at shared vertices avoids a 2x2 screen pattern.
float altitude(vec2 uv,vec3 p){
    float mip=log2(float(textureSize(plates,0).x)/1024.);
    vec4 v=textureLod(plates,uv,mip);
    return .009*smoothstep(.429,.543,fault(v,p))+.0023*v.b+.0019*v.a;
}
vec3 slopeAt(vec2 uv,vec3 p){
    vec2 stepUV=vec2(1./1024.,1./512.);
    float c=max(.097,length(p.xz));
    vec3 east=vec3(p.z,0.,-p.x)/c;
    vec3 north=cross(p,east);
    float u=altitude(uv+vec2(stepUV.x,0.),p)-altitude(uv-vec2(stepUV.x,0.),p);
    float v=altitude(uv+vec2(0.,stepUV.y),p)-altitude(uv-vec2(0.,stepUV.y),p);
    return normalMatrix*(east*(u/c)+north*v)*(1024./12.566371)*(1.-smoothstep(.967,.991,abs(p.y)));
}
void main(){
    float tile=visibleTiles[gl_InstanceID/4][gl_InstanceID%4];
    vec2 offset=vec2(mod(tile,${columns}.),floor(tile/${columns}.));
    vec2 scale=vec2(${columns * size}.,${rows * size}.);
    st=(offset*${size}.+position.xy)/scale;
    worldP=direction(st);
    normalV=normalMatrix*worldP;
    hillside=slopeAt(st,worldP);
    localP=ground(st,worldP);
    // Newly added vertices start on their parent edges, then gain relief.
    if(morph>0. && morph<1.){
        vec2 delta=mod(position.xy,2.)*vec2(1.,-1.)/scale;
        if(delta.x!=0. || delta.y!=0.){
            vec2 a=st+delta,b=st-delta;
            vec3 pa=direction(a),pb=direction(b);
            vec3 parent=.5*(ground(a,pa)+ground(b,pb));
            localP=mix(parent,localP,morph);
            // Interpolate the slope as well, or the lighting jumps as soon
            // as the fine index buffer replaces the coarse one.
            hillside=mix(.5*(slopeAt(a,pa)+slopeAt(b,pb)),hillside,morph);
        }
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(localP,1.);
}`;
