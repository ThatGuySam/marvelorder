import { illumination } from "./plasma.js";
import * as T from "three";
import { geology } from "./detail.js";
import { sampling } from "./refinement.js";
// Outlines in front-disc coordinates. Cross sections widen above the
// foundation so a side view exposes both the broken underside and the lip.
const outlines = [
    // projection, height, material, perimeter
    [
        1,
        0.039,
        1,
        [
            [-0.865, 0.19],
            [-0.795, 0.4],
            [-0.679, 0.55],
            [-0.72, 0.34],
            [-0.747, 0.18],
            [-0.672, 0.011],
            [-0.742, -0.135],
            [-0.789, -0.156],
            [-0.855, 0.046],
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
            [-0.291, 0.588],
            [-0.141, 0.682],
            [0.043, 0.812],
            [0.105, 0.726],
            [0.242, 0.654],
            [0.316, 0.521],
            [0.131, 0.43],
            [0.063, 0.465],
            [-0.05, 0.408],
            [-0.216, 0.518],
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
            [-0.032, 0.354],
            [-0.127, 0.39],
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
            [-0.523, 0.08],
            [-0.503, -0.109],
            [-0.563, -0.323],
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
            [-0.454, 0.431],
            [-0.407, 0.485],
            [-0.225, 0.534],
            [-0.02, 0.464],
            [0.109, 0.376],
            [0.174, 0.321],
            [-0.175, 0.294],
            [-0.405, 0.265],
        ],
    ],
    [
        -1,
        0.033,
        5,
        [
            [-0.4, 0.255],
            [0.166, 0.297],
            [0.185, 0.188],
            [0.4, 0.113],
            [0.546, -0.047],
            [-0.086, -0.013],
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
    // The lower steel step, the cut end of the upper lip and the narrow
    // transition into the copper shoulder break up the two large panels.
    [
        -1,
        0.039,
        5,
        [
            [-0.032, 0.006],
            [0.277, 0.048],
            [0.555, 0.097],
            [0.725, 0.049],
            [0.581, -0.087],
            [0.35, -0.152],
            [0.067, -0.143],
            [0.007, -0.124],
        ],
    ],
    [
        -1,
        0.051,
        5,
        [
            [-0.396, 0.249],
            [-0.191, 0.27],
            [-0.193, 0.198],
            [-0.254, 0.161],
            [-0.363, 0.186],
        ],
    ],
    [
        -1,
        0.044,
        6,
        [
            [0.181, 0.219],
            [0.274, 0.24],
            [0.501, 0.141],
            [0.574, 0.071],
            [0.373, 0.126],
            [0.235, 0.17],
        ],
    ],
    [
        1,
        0.029,
        4,
        [
            [-0.179, 0.428],
            [-0.124, 0.39],
            [-0.053, 0.361],
            [-0.084, 0.257],
            [-0.119, 0.267],
            [-0.172, 0.337],
        ],
    ],
    [
        1,
        0.033,
        4,
        [
            [-0.655, 0.512],
            [-0.51, 0.588],
            [-0.443, 0.591],
            [-0.465, 0.49],
            [-0.609, 0.432],
        ],
    ],
    [
        1,
        0.035,
        4,
        [
            [0.103, 0.811],
            [0.224, 0.758],
            [0.305, 0.705],
            [0.333, 0.633],
            [0.243, 0.663],
            [0.162, 0.698],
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
                        (face > 0 ? 0.046 : 0.012) *
                            (0.55 * Math.sin(i * 7.28) +
                                0.52 * Math.cos(i * 0.94) +
                                0.63 * Math.cos(i * 0.28)));
                const [x, y] = center.map(
                    (c, l) => c + (a[l] + t * (b[l] - a[l]) - c) * q
                );
                const radius =
                    1 +
                    lift +
                    depth -
                    (face > 0 ? 0.019 : 0.007) * s * s +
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
 varying vec3 part,N,P,localP;
 varying vec2 st;
 void main(){
    part=detail;
    P=normalize(position);
    // On reverse panels unwrap longitude BEFORE interpolation. Interpolating
    // from .999 to .001 would drag the entire atlas through a single triangle.
    st=vec2(.5+atan(P.x,P.z)/6.283185,.5+asin(P.y)/3.141593);
    if(P.z<0. && st.x<.5)st.x+=1.;
    float mip=log2(float(textureSize(plates,0).x)/1024.);
    vec4 f=textureLod(plates,st,mip);
    N=normalMatrix*P;
    localP=position+P*(f.a-.5)*(part.x<4.5?.015:.004);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(localP,1.);
 }`,
            fragmentShader: `
 uniform sampler2D plates;
 uniform float mode;
 ${illumination}
 ${geology}
 ${sampling}
 varying vec3 part,N,P,localP;
 varying vec2 st;
 void main(){
    vec3 radial=normalize(N);
    vec3 point=normalize(P);
    vec4 p=samplePlates(st);
    float span=footprint(localP);
    Mineral m=mineral(localP,span);
    float id=part.x;
    float alloy=smoothstep(4.5,5.,id);
    float bevel=smoothstep(.876,1.,part.z+.04*m.chips);
    float bump=.0014*p.a+.0015*p.b+.0005*part.y-.0014*bevel+m.relief;
    vec3 n=rockNormal(radial,bump*mix(.73,.087,alloy),span);
    vec3 key=normalize(vec3(-.55,.76,-.02));
    float sun=smoothstep(-.146,.235,dot(radial,key));
    float light=clamp(dot(n,key),0.,1.);
    float side=1.-part.y;
    if(mode<.5){
        vec3 ivory=porcelain(point,n,radial,p,m,side);
        gl_FragColor=vec4(spill(point,ivory*(1.-.039*bevel)),1.);
        return;
    }

    // Each overhang has a climate, an eroded snow line, and layers visible
    // only on its exposed wall. The metallic rear plates catch a broad key.
    float h=p.b+.16*m.mottling+.1*m.chips;
    float wear=p.a+.18*m.mottling+.21*m.chips;
    vec3 sweep=vec3(point.x,point.y-.27*point.x-.096*sin(8.*point.x),point.z);
    float stroke=field3(sweep*vec3(21.,154.,45.)+1.07*m.mottling);
    float snow=smoothstep(.321,.666,.47*wear+.25*h+.31*stroke+.176*point.y+.139*m.vein);
    vec3 ground=vec3(.73,.27,.218);
    if(id<1.5) {
        float coast=smoothstep(-.779,-.661,point.x);
        ground=mix(vec3(.008,.738,.824),vec3(.22,.43,.335),coast);
        float wind=sin(point.x*32.+point.y*14.+3.*h)+1.17*stroke;
        snow=smoothstep(.247,.723,.44*wear+.22*h+.29*stroke+.161*wind+.14*m.vein);
    }else if(id<2.5){
        ground=mix(vec3(.73,.51,.31),vec3(.351,.434,.155),smoothstep(.21,.67,h));
        snow=smoothstep(.066,.993,snow+.23*stroke+.186);
    }else if(id<3.5){
        ground=mix(vec3(.051,.105,.018),vec3(.253,.371,.067),smoothstep(.3,.62,h));
        snow=smoothstep(.38,.74,wear+.25*stroke+.127*m.vein);
    }else if(id<4.5){
        ground=mix(vec3(.451,.187,.227),vec3(.96,.409,.247),h);
        snow*=.42+.58*smoothstep(-.42,.074,point.y);
        snow+=.18*smoothstep(.13,.38,point.y);
    }
    vec3 top=mix(ground,vec3(1.,.96,.95),min(snow,1.));
    top*=.955+.138*wear+.092*stroke+.164*m.chips+.127*m.mottling;
    top*=.763+.417*light;
    vec3 R=reflect(vec3(0.,0.,-1.),n);
    float sparkle=pow(max(0.,dot(R,normalize(vec3(-.44,.72,.49)))),17.);
    top+=vec3(.394,.355,.346)*sparkle;
    // The copper shelves catch reflected light from the exposed floor.
    float reflected=smoothstep(.215,.51,-point.x);
    if(id>3.5 && id<4.5)reflected=max(reflected,.645*(1.-smoothstep(.072,.38,point.x)));
    float bounce=reflected*smoothstep(-.49,.02,dot(radial,key));
    top=mix(vec3(.077,.061,.064)*(.74+.46*h),top,max(sun,.78*bounce));
    float cut=1.-smoothstep(.18,.36,wear);
    top*=1.-.26*bevel-.19*cut;
    if(alloy>.5) {
        float softness=smoothstep(-.4,.92,dot(n,normalize(vec3(-.32,.66,.57))));
        float cap=smoothstep(.237,.361,localP.y+.047*localP.x);
        vec3 metal=mix(vec3(.368,.463,.548),vec3(.526,.477,.472),cap);
        if(id>5.5)metal=vec3(.647,.545,.469);
        float band=dot(R,normalize(vec3(.24,.91,.21)));
        float strip=exp(-31.*abs(band-.687));
        float brush=field3(localP*vec3(32.,653.,215.))*(1.-smoothstep(.00026,.001,span));
        top=metal*(.71+.259*softness+.107*h+.069*brush+.032*m.mottling+.045*m.chips);
        float window=pow(max(0.,dot(R,normalize(vec3(-.655,.716,.249)))),78.);
        top+=vec3(1.,.836,.54)*(.59*window+.089*strip+.088*bevel+.13*sparkle);
        top+=vec3(.082,.099,.026)*smoothstep(-.14,.436,-localP.x)*(1.-cap);
        top+=vec3(.012,.013,.023);
    }
    float stripe=.5+.5*sin(localP.y*626.+9.*wear+2.*m.chips);
    vec3 ledge=mix(vec3(.077,.052,.058),vec3(.155,.19,.224),alloy);
    ledge*=.67+stripe*.6+.31*m.chips+.39*wear;
    ledge+=vec3(.83,.7,.49)*smoothstep(.36,.66,part.y)*(.28+.36*alloy);
    vec3 finish=mix(ledge,top,part.y);
    gl_FragColor=vec4(spill(point,finish),1.);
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
