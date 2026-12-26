import { sectionClip } from "./section.js";
import * as T from "three";
import { noise } from "./detail.js";

// Light suspended just below each break. The same volume texture as the
// rock gives the wisps depth. Quads bound the visible area only. Project
// the sight line back into the globe so the light rotates with its source.
export function halo(uniforms) {
    const centers = [],
        corners = [],
        lights = [],
        indices = [];
    function source(x, y, z, r, energy, lamp = 0) {
        const k = centers.length / 3;
        for (const [u, v] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
        ]) {
            centers.push(x, y, z);
            corners.push(u, v);
            lights.push(r, energy, lamp);
        }
        indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    source(-0.216, 0.365, 0.76, 0.181, 0.546);
    source(-0.257, 0.291, 0.637, 0.149, 0.492);
    source(-0.214, 0.145, 0.662, 0.121, 0.284);
    source(-0.109, 0.013, 0.581, 0.156, 0.268);
    source(-0.182, -0.089, 0.703, 0.192, 0.256);
    source(0.038, -0.149, 0.794, 0.149, 0.451);
    source(0.035, -0.285, 0.997, 0.096, 0.451);
    source(-0.645, -0.323, 0.753, 0.127, 0.361);
    source(-0.481, -0.457, 0.724, 0.112, 0.453);
    source(-0.886, 0.121, 0.44, 0.15, 0.258);
    source(0.306, 0.145, 0.96, 0.101, 0.39);
    source(0.6, 0.065, 0.803, 0.137, 0.284);
    source(0.376, -0.491, 0.8, 0.128, 0.191);
    // Narrow teal lights at different depths beyond the outer columns.
    for (const [x, y, z, size] of [
        [-0.326, 0.326, 0.72, 0.021],
        [-0.277, 0.293, 0.593, 0.038],
        [-0.257, 0.131, 0.608, 0.016],
        [-0.242, 0.015, 0.649, 0.046],
        [-0.204, -0.043, 0.643, 0.015],
        [-0.166, -0.126, 0.632, 0.036],
        [-0.133, -0.153, 0.593, 0.019],
        [-0.109, -0.15, 0.509, 0.041],
        [-0.088, -0.122, 0.619, 0.023],
        [-0.081, 0.026, 0.728, 0.036],
        [0.009, -0.118, 0.646, 0.023],
        [0.028, -0.08, 0.621, 0.013],
    ])
        source(x, y, z, size, 1, 1);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(centers, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(corners, 2));
    geometry.setAttribute("source", new T.Float32BufferAttribute(lights, 3));
    geometry.setIndex(indices);
    const mist = new T.Mesh(
        geometry,
        new T.ShaderMaterial({
            uniforms,
            depthWrite: false,
            transparent: true,
            blending: T.AdditiveBlending,
            // Keep the canvas transparent between the outer wisps.
            premultipliedAlpha: true,
            vertexShader: `
            attribute vec3 source;
            uniform float mode;
            varying vec3 light,localP,ray;
            varying vec2 pos;
            void main(){
                if(mode<.5 || (mode<1.5 && source.z>.5)){
                    gl_Position=vec4(2.,2.,2.,1.);
                    return;
                }
                vec4 center=modelViewMatrix*vec4(position,1.);
                vec2 delta=source.x*uv;
                mat3 inverseView=transpose(normalMatrix);
                localP=position+inverseView*vec3(delta,0.);
                ray=inverseView[2]*source.x;
                light=source;
                pos=uv;
                center.xy+=delta;
                gl_Position=projectionMatrix*center;
            }`,
            fragmentShader:
                sectionClip +
                noise +
                `
            uniform float mode;
            varying vec3 light,localP,ray;
            varying vec2 pos;
            void main(){
                float r=dot(pos,pos);
                if(r>=1. || removed(localP))discard;
                float metal=step(1.5,mode);
                float mask=1.-smoothstep(.48,1.,r);
                vec3 tint=mix(vec3(.287,.992,.13),vec3(.138,.883,.648),metal);
                if(light.z>.5){
                    float lens=exp(-10.*pos.x*pos.x-178.*pos.y*pos.y);
                    vec3 c=(vec3(.731,1.,.891)*lens*1.81+tint*exp(-5.*r)*.21)*mask;
                    gl_FragColor=vec4(c,c.g);
                    return;
                }
                float dust=0.;
                for(int i=-2;i<=2;i++){
                    float t=float(i)*.27;
                    vec3 p=localP+t*ray;
                    float drift=field3(p*vec3(36.,23.,27.));
                    float plume=field3(basis*p*79.+.613*drift);
                    float glow=smoothstep(-.28,.36,drift+.49*plume+.22*field3(p*184.+plume));
                    dust+=glow*exp(-4.*t*t);
                }
                float air=.229*exp(-3.43*r)+.376*dust*exp(-7.52*r);
                float spill=1.-smoothstep(.231,.427,length(localP.xy-vec2(-.16,-.032)));
                air+=metal*spill*(.524+.102*dust)*exp(-2.62*r);
                vec3 c=tint*light.y*air*mask;
                gl_FragColor=vec4(c,c.g);
            }`,
        })
    );
    mist.name = "Light below the fractures";
    mist.frustumCulled = false;
    mist.renderOrder = 1;
    return mist;
}
