import { illumination } from "./plasma.js";
import * as T from "three";
// Outlines in front-disc coordinates. Cross sections widen above the
// foundation so a side view exposes both the broken underside and the lip.
const outlines = [
    // projection, height, material, perimeter
    [
        1,
        0.039,
        1,
        [
            [-0.865, 0.15],
            [-0.795, 0.4],
            [-0.679, 0.55],
            [-0.72, 0.34],
            [-0.747, 0.18],
            [-0.672, 0.011],
            [-0.742, -0.135],
            [-0.812, -0.01],
        ],
    ],
    [
        1,
        0.033,
        4,
        [
            [-0.535, -0.37],
            [-0.419, -0.234],
            [-0.411, -0.082],
            [-0.309, -0.179],
            [-0.336, -0.313],
            [-0.432, -0.386],
        ],
    ],
    [
        1,
        0.041,
        2,
        [
            [0.08, 0.726],
            [0.191, 0.81],
            [0.403, 0.674],
            [0.487, 0.518],
            [0.414, 0.446],
            [0.311, 0.542],
            [0.281, 0.67],
        ],
    ],
    [
        1,
        0.032,
        4,
        [
            [-0.016, 0.425],
            [0.135, 0.461],
            [0.292, 0.512],
            [0.245, 0.364],
            [0.272, 0.303],
            [0.177, 0.286],
            [0.076, 0.329],
        ],
    ],
    [
        1,
        0.05,
        1,
        [
            [-0.625, 0.248],
            [-0.59, 0.387],
            [-0.48, 0.47],
            [-0.43, 0.455],
            [-0.455, 0.32],
            [-0.438, 0.16],
            [-0.475, 0.045],
            [-0.519, 0.07],
            [-0.577, 0.209],
        ],
    ],
    [
        1,
        0.029,
        2,
        [
            [-0.27, 0.575],
            [-0.082, 0.644],
            [0.049, 0.719],
            [0.115, 0.659],
            [0.219, 0.598],
            [0.296, 0.502],
            [0.131, 0.43],
            [0.063, 0.465],
            [-0.05, 0.408],
            [-0.168, 0.474],
            [-0.165, 0.526],
        ],
    ],
    [
        1,
        0.045,
        3,
        [
            [-0.196, 0.51],
            [-0.082, 0.542],
            [0.006, 0.466],
            [-0.045, 0.35],
            [-0.141, 0.38],
            [-0.186, 0.417],
        ],
    ],
    [
        1,
        0.036,
        4,
        [
            [-0.102, 0.256],
            [-0.085, 0.354],
            [0.019, 0.375],
            [0.14, 0.289],
            [0.058, 0.268],
            [0.132, 0.242],
            [0.038, 0.193],
            [-0.085, 0.174],
        ],
    ],
    [
        1,
        0.048,
        1,
        [
            [-0.68, 0.038],
            [-0.608, -0.016],
            [-0.539, 0.048],
            [-0.503, -0.109],
            [-0.559, -0.316],
            [-0.631, -0.285],
            [-0.682, -0.15],
        ],
    ],
    [
        1,
        0.026,
        4,
        [
            [-0.81, -0.42],
            [-0.715, -0.462],
            [-0.601, -0.45],
            [-0.538, -0.5],
            [-0.615, -0.532],
            [-0.713, -0.502],
        ],
    ],
    [
        1,
        0.042,
        4,
        [
            [-0.61, -0.528],
            [-0.53, -0.49],
            [-0.42, -0.533],
            [-0.367, -0.615],
            [-0.497, -0.572],
        ],
    ],
    [
        1,
        0.03,
        3,
        [
            [0.142, -0.245],
            [0.213, -0.266],
            [0.092, -0.403],
            [0.066, -0.346],
        ],
    ],
    [
        -1,
        0.035,
        5,
        [
            [-0.47, 0.476],
            [-0.225, 0.534],
            [-0.02, 0.464],
            [0.109, 0.376],
            [-0.412, 0.302],
        ],
    ],
    [
        -1,
        0.033,
        5,
        [
            [-0.388, 0.277],
            [0.11, 0.346],
            [0.185, 0.188],
            [0.375, 0.133],
            [0.504, -0.055],
            [-0.014, -0.096],
            [-0.157, 0.119],
            [-0.239, 0.177],
        ],
    ],
    [
        -1,
        0.051,
        6,
        [
            [0.387, 0.484],
            [0.648, 0.521],
            [0.77, 0.339],
            [0.679, 0.153],
            [0.531, 0.188],
            [0.423, 0.321],
        ],
    ],
];
export function shards(plates, uniforms) {
    const pos = [],
        info = [],
        indices = [];
    for (const [face, lift, id, poly] of outlines) {
        const count = poly.length * 16,
            center = [0, 1].map(
                (k) => poly.reduce((a, p) => a + p[k], 0) / poly.length
            );
        const start = pos.length / 3;
        const rings = [
            [0.99, -0.137],
            [1.025, -0.076],
            [1.049, -0.032],
            [1, -0.009],
            [0.985, -0.002],
        ];
        for (let i = 0; i <= 20; i++) rings.push([0.946 * (1 - i / 20), 0]);
        rings.forEach(([s, depth], j) => {
            for (let i = 0; i < count; i++) {
                const k = Math.floor(i / 16),
                    a = poly[k],
                    b = poly[(k + 1) % poly.length],
                    t = (i % 16) / 16;
                const q =
                    s *
                    (1 +
                        0.017 * Math.sin(i * 7.28) +
                        0.023 * Math.cos(i * 0.94));
                const [x, y] = center.map(
                    (c, l) => c + (a[l] + t * (b[l] - a[l]) - c) * q
                );
                const radius =
                    1 +
                    lift +
                    depth -
                    0.028 * s * s +
                    (x - center[0]) * 0.092 +
                    (y - center[1]) * 0.048;
                const z = Math.sqrt(
                    Math.max(0.01, radius * radius - x * x - y * y)
                );
                // Offset lower rings to expose the strata even head-on.
                const slip = Math.max(0, -depth - 0.005);
                pos.push(face * (x + slip * 0.26), y - slip * 0.4, face * z);
                info.push(id, j < 4 ? j * 0.16 : 1, s);
                if (j) {
                    const m = start + j * count + i,
                        n = start + j * count + ((i + 1) % count);
                    indices.push(m, n, n - count, m, n - count, m - count);
                }
            }
        });
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("detail", new T.Float32BufferAttribute(info, 3));
    g.setIndex(indices);
    return new T.Mesh(
        g,
        new T.ShaderMaterial({
            side: T.DoubleSide,
            uniforms: { ...uniforms, plates: { value: plates } },
            vertexShader: `
 attribute vec3 detail;
 uniform sampler2D plates;
 varying vec3 part,N,P,viewP;
 varying vec2 st;
 void main(){
 part=detail;P=normalize(position);
 st=vec2(.5+atan(P.x,P.z)/6.283185,.5+asin(P.y)/3.141593);
 vec4 f=texture2D(plates,st);
 N=normalMatrix*P;
 viewP=(modelViewMatrix*vec4(position+P*(f.a-.5)*.027,1.)).xyz;
 gl_Position=projectionMatrix*vec4(viewP,1.);
 }`,
            fragmentShader: `
 uniform sampler2D plates;
 uniform float mode;
 ${illumination}
 varying vec3 part,N,P,viewP;
 varying vec2 st;
 void main(){

 vec3 n=normalize(cross(dFdx(viewP),dFdy(viewP)));
 float sun=dot(normalize(N),normalize(vec3(-.61,.73,.08)));
 vec4 p=texture2D(plates,st);
 vec4 wind=texture2D(plates,st*vec2(.88,3.2)+vec2(.03*P.y,.009*p.b));
 float v=wind.a*.6+p.a*.6-.14;
 float id=part.x;
 vec3 surface=id<1.5?vec3(.14,.43,.46):id<2.5?vec3(.71,.61,.47):id<3.5?vec3(.15,.26,.09):id<4.5?vec3(.65,.32,.26):id<5.5?vec3(.52,.59,.62):vec3(.73,.48,.34);
 float wisp=texture2D(plates,st*vec2(1.5,6.)+vec2(.02*p.b,.023*sin(P.x*12.+P.y*3.)+.013*v)).a;
 float snow=smoothstep(.285,.68,v+.12*sin(18.*P.y+5.*P.x)+.08*P.y+.28*(wisp-.48));
 if(id>2.5&&id<3.5)snow*=.32;
 if(id>4.5)snow*=.17;
 if(id>3.5&&id<4.5)snow=max(snow,.73*smoothstep(.19,.44,wisp+.14*p.b)*smoothstep(.08,.30,P.y));
 if(id<1.5)snow*=.72;
 snow*=.55+.45*smoothstep(.21,.62,wisp+.26*p.b);
 vec3 top=mix(surface,vec3(.97,.935,.922),snow);
 float grain=dot(n,normalize(vec3(-.6,.7,.35)));
 float lambert=.14+.86*smoothstep(-.44,.55,sun);
 vec3 side=vec3(.085,.069,.067)+.105*sin(P.y*625.+7.*p.a)+.13*v;
 vec3 ivory=mix(vec3(.51,.488,.45)+.19*v,vec3(.94,.925,.89),part.y);
 ivory*=.723+.174*sun+.082*grain+.117*v-.08*smoothstep(.87,1.,part.z);
 ivory*=.95+.12*p.a-.28*(1.-smoothstep(.13,.275,p.a));
 top*=.71+.40*wisp+.2*v;
 top=mix(top,vec3(.985,.95,.91),.28*smoothstep(.44,.73,wisp+.11*wind.a)*step(id,4.5));
 if(id>4.5)top+=vec3(.14,.145,.135);
 ivory=mix(ivory,vec3(.76,.75,.73)*(.84+.24*p.b),.42);

 float cut=1.-smoothstep(.453,.55,p.r+.04*(p.a-.5));
 ivory=mix(ivory,mix(vec3(.26,.21,.17),vec3(.92,.73,.39),smoothstep(.32,.49,p.r+.14*(v-.5))),cut*.86*smoothstep(-.32,-.14,P.x));
 // Ground the snow line in the broken edge and reflect the broad studio key.
 float bevel=smoothstep(.825,1.,part.z+.062*(wisp-.5));
 vec3 R=reflect(vec3(0.,0.,-1.),normalize(mix(normalize(N),n,.39)));
 float spec=pow(max(0.,dot(R,normalize(vec3(-.62,.65,.45)))),12.);
 float softbox=exp(-9.*abs(R.y-.55+.13*R.x))*(.49+.51*wisp);
 float alloy=smoothstep(4.5,5.,id);
 top*=1.-.40*bevel-.26*(1.-smoothstep(.19,.42,p.a));
 top+=vec3(1.,.92,.78)*(.32*spec+softbox*(.13+.54*alloy));
 side+=vec3(.35,.30,.23)*smoothstep(.29,.54,part.y)*(.26+v);
 vec3 finish=mix(side,top,part.y)*lambert*(.74+grain*.25+v*.41);
 finish+=alloy*(vec3(.115,.145,.18)+vec3(.52,.42,.25)*spec);
 gl_FragColor=vec4(spill(normalize(P),mix(ivory,finish,mode)),1.);
 }`,
        })
    );
}

// Project each plate onto its foundation. The tight footprint supplies contact
// shade, the broader offset one softens as the shell lifts away from the bed.
export function plateShadows() {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 2048, 1024);
    for (const [face, lift, , outline] of outlines) {
        const offset = face === 1 ? 512 : 1536;
        for (const [shift, blur, opacity] of [
            [lift, 17, 0.61],
            [0.005, 4, 0.57],
        ]) {
            ctx.filter = "blur(" + blur + "px)";
            ctx.fillStyle = "rgba(0,0,0," + opacity + ")";
            ctx.beginPath();
            for (const [x, y] of outline)
                ctx.lineTo(offset + (x + shift) * 512, 512 - (y - shift) * 512);
            ctx.closePath();
            ctx.fill();
        }
    }
    const map = new T.CanvasTexture(canvas);
    map.flipY = true;
    return map;
}
