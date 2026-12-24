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
            [-0.858, 0.227],
            [-0.795, 0.4],
            [-0.679, 0.55],
            [-0.72, 0.34],
            [-0.747, 0.18],
            [-0.672, 0.011],
            [-0.683, -0.157],
            [-0.759, -0.115],
            [-0.855, 0.046],
        ],
    ],
    [
        1,
        0.033,
        4,
        [
            [-0.604, -0.397],
            [-0.495, -0.245],
            [-0.426, -0.18],
            [-0.442, -0.036],
            [-0.36, -0.103],
            [-0.335, -0.172],
            [-0.373, -0.223],
            [-0.411, -0.318],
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
            [-0.022, 0.417],
            [0.135, 0.461],
            [0.292, 0.512],
            [0.2, 0.379],
            [0.246, 0.281],
            [0.129, 0.327],
            [0.076, 0.329],
        ],
    ],
    [
        1,
        0.05,
        1,
        [
            [-0.625, 0.248],
            [-0.553, 0.413],
            [-0.48, 0.47],
            [-0.43, 0.455],
            [-0.455, 0.32],
            [-0.438, 0.16],
            [-0.481, 0.091],
            [-0.522, 0.11],
            [-0.573, 0.21],
            [-0.577, 0.209],
        ],
    ],
    [
        1,
        0.029,
        2,
        [
            [-0.295, 0.582],
            [-0.141, 0.682],
            [0.049, 0.82],
            [0.121, 0.693],
            [0.228, 0.646],
            [0.321, 0.5],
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
            [-0.112, 0.243],
            [-0.051, 0.325],
            [0.003, 0.41],
            [0.062, 0.312],
            [0.065, 0.284],
            [0.135, 0.242],
            [0.054, 0.233],
            [-0.021, 0.176],
            [-0.108, 0.163],
        ],
    ],
    [
        1,
        0.048,
        1,
        [
            [-0.716, 0.084],
            [-0.608, -0.016],
            [-0.55, 0.041],
            [-0.484, -0.11],
            [-0.555, -0.349],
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
            [-0.688, -0.491],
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
            [-0.464, 0.409],
            [-0.407, 0.485],
            [-0.225, 0.534],
            [-0.02, 0.464],
            [0.109, 0.376],
            [0.168, 0.324],
            [-0.175, 0.294],
            [-0.398, 0.265],
            [-0.447, 0.288],
        ],
    ],
    [
        -1,
        0.033,
        5,
        [
            [-0.207, 0.256],
            [0.166, 0.297],
            [0.185, 0.188],
            [0.4, 0.113],
            [0.546, -0.047],
            [-0.118, 0.016],
            [-0.157, 0.119],
            [-0.192, 0.202],
        ],
    ],
    [
        -1,
        0.051,
        6,
        [
            [0.373, 0.482],
            [0.648, 0.521],
            [0.794, 0.544],
            [0.874, 0.394],
            [0.753, 0.281],
            [0.697, 0.164],
            [0.517, 0.226],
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
            [0.763, 0.002],
            [0.674, -0.063],
            [0.567, -0.143],
            [0.359, -0.167],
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
    // A sliver of oxidized rock below the basin and the cut metal sill.
    [
        1,
        0.028,
        3,
        [
            [0.021, -0.218],
            [0.093, -0.153],
            [0.174, -0.217],
            [0.079, -0.384],
            [-0.026, -0.468],
            [-0.008, -0.314],
        ],
    ],
    [
        -1,
        0.028,
        5,
        [
            [-0.469, 0.448],
            [-0.328, 0.509],
            [-0.261, 0.447],
            [-0.301, 0.322],
            [-0.398, 0.282],
            [-0.443, 0.329],
        ],
    ],
    [
        -1,
        0.054,
        5,
        [
            [0.581, -0.086],
            [0.733, -0.048],
            [0.883, -0.012],
            [0.805, -0.091],
            [0.738, -0.149],
            [0.558, -0.183],
        ],
    ],
    [
        -1,
        0.047,
        5,
        [
            [-0.045, 0.006],
            [0.139, -0.014],
            [0.119, -0.133],
            [0.044, -0.142],
            [-0.073, -0.108],
        ],
    ],
    [
        -1,
        0.037,
        6,
        [
            [-0.719, 0.053],
            [-0.642, 0.008],
            [-0.604, -0.176],
            [-0.54, -0.303],
            [-0.625, -0.26],
            [-0.697, -0.142],
        ],
    ],
    [
        1,
        0.038,
        2,
        [
            [-0.948, 0.218],
            [-0.895, 0.279],
            [-0.845, 0.212],
            [-0.879, 0.172],
            [-0.921, 0.127],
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
                    (x - center[0]) * (face > 0 ? 0.092 : 0.03) +
                    (y - center[1]) * (face > 0 ? 0.048 : 0.023);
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
    vec2 slope=vec2(dFdx(part.z),dFdy(part.z));
    float gleam=max(0.,dot(slope,vec2(-.37,.929))/max(length(slope),.00001));
    float lip=exp(-abs(part.z-.969+.015*m.chips)*73.);
    float bump=.0014*p.a+.0015*p.b+.0005*part.y-.0014*bevel+m.relief;
    vec3 n=rockNormal(radial,bump*mix(.73,.087,alloy),span);
    vec3 key=normalize(vec3(-.645,.76,-.094));
    float sun=smoothstep(-.146,.30,dot(radial,key));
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
    float streaks=field3(sweep*vec3(11.,103.,25.)+.73*m.mottling);
    float grain=field3(sweep*vec3(37.,419.,103.)+1.15*streaks);
    float stroke=streaks+.51*grain*(1.-smoothstep(.0007,.0024,span));
    float snow=smoothstep(.321,.666,.47*wear+.25*h+.31*stroke+.176*point.y+.059*m.vein);
    vec3 ground=vec3(.73,.27,.218);
    if(id<1.5) {
        float coast=smoothstep(-.779,-.661,point.x);
        float shore=field3(localP*vec3(51.,17.,71.)+.638*m.mottling);
        ground=mix(vec3(.008,.738,.824),vec3(.22,.43,.335),coast);
        float wind=sin(point.x*32.+point.y*14.+3.*h)+1.17*stroke;
        float polar=field3(localP*vec3(117.,19.,62.)+.75*m.mottling);
        snow=smoothstep(.248,.697,.342*wear+.244*h+.297*polar+.12*wind+.039*m.vein+.147+.226*shore);
        ground+=vec3(.137,.078,.112)*coast;
        float oxide=smoothstep(-.608,-.541,point.x)*smoothstep(.21,.434,wear-1.72*localP.y+.148);
        ground=mix(ground,vec3(.763,.433,.238),oxide);
        snow*=1.-.477*oxide;
    }else if(id<2.5){
        ground=mix(vec3(.73,.51,.31),vec3(.351,.434,.155),smoothstep(.21,.67,h));
        float melt=field3(sweep*vec3(9.,52.,37.)+m.mottling*.64);
        float fan=field3(vec3(14.*point.x,(point.y+.377*point.x*point.x)*156.,28.*point.z)+.73*m.mottling);
        float shelf=smoothstep(.056,.29,point.y)*(1.-smoothstep(.645,.843,point.y+.062*melt));
        snow=smoothstep(.084,.689,snow+.193*stroke+.161*melt+.36*fan+.193*shelf);
        ground+=vec3(.235,.171,.124)*shelf;
        ground=mix(ground,vec3(.103,.554,.65),smoothstep(.696,.852,point.y));
        if(point.x<-.702){
            ground=vec3(.051,.36,.062);
            snow=smoothstep(.396,.817,wear+.69*stroke);
        }
    }else if(id<3.5){
        ground=mix(vec3(.051,.105,.018),vec3(.253,.371,.067),smoothstep(.3,.62,h));
        snow=smoothstep(.38,.74,wear+.25*stroke+.127*m.vein);
    }else if(id<4.5){
        ground=mix(vec3(.451,.187,.227),vec3(.96,.409,.247),h);
        snow*=.6+.4*smoothstep(-.42,.074,point.y);
        snow+=.18*smoothstep(.13,.38,point.y);
        if(localP.y<-.04)snow+=.422*smoothstep(-.418,-.27,localP.y)*smoothstep(.277,.56,wear+.31*stroke);
        snow+=.31*(1.-smoothstep(.249,.341,localP.y))*smoothstep(.063,.158,localP.y);
        snow+=.25*smoothstep(-.29,.035,point.x)*smoothstep(.103,.228,point.y);
        ground=mix(ground,vec3(.655,.367,.409),smoothstep(.19,.34,point.y));
        float arrow=smoothstep(.012,.13,point.x)*(1.-smoothstep(.257,.319,point.y));
        ground=mix(ground,vec3(.991,.194,.066),arrow);
        snow*=1.-.768*arrow;
    }
    vec3 top=mix(ground,vec3(1.,.96,.95),min(snow,1.));
    top*=.906+.136*wear+.133*stroke+.139*m.chips+.093*m.mottling;
    top*=.78+.417*light;
    vec3 R=reflect(vec3(0.,0.,-1.),n);
    float sparkle=pow(max(0.,dot(R,normalize(vec3(-.44,.72,.49)))),17.);
    top+=vec3(.321,.295,.267)*sparkle;
    // The copper shelves catch reflected light from the exposed floor.
    float reflected=smoothstep(.196,.47,-point.x);
    if(id>3.5 && id<4.5)reflected=max(reflected,.97*(1.-smoothstep(.063,.45,point.x)));
    float bounce=reflected*smoothstep(-.518,.026,dot(radial,key));
    bounce=max(bounce,reflected*.195);
    top=mix(vec3(.077,.061,.064)*(.74+.46*h),top,max(sun,bounce));
    float cut=1.-smoothstep(.18,.36,wear);
    top*=1.-.218*bevel-.155*cut;
    float lightWash=smoothstep(.094,.218,point.y)*smoothstep(-.318,-.077,point.x);
    float fall=smoothstep(.044,.294,-point.x+.282*point.y+.051*stroke);
    top+=vec3(.307,.275,.291)*lightWash*(.472+.528*fall)*(.611+snow*.54+.39*stroke);
    top*=1.+.119*stroke+.091*m.chips;
    top+=vec3(.51,.457,.354)*gleam*lip*max(.18,sun);
    if(id>2.5 && id<3.5 && point.y<-.105) {
        float shine=exp(-22.*abs(point.x-.068-.396*(point.y+.25)));
        top=mix(top,vec3(.213,.267,.162)*(.88+.263*stroke+.249*m.mottling),shine);
    }
    if(alloy>.5) {
        float softness=smoothstep(-.4,.92,dot(n,normalize(vec3(-.32,.66,.57))));
        float cap=smoothstep(.237,.361,localP.y+.047*localP.x);
        vec3 metal=mix(vec3(.368,.463,.548),vec3(.526,.477,.472),cap);
        if(id>5.5)metal=mix(vec3(.39,.516,.512),vec3(.608,.503,.45),smoothstep(.11,.3,point.y));
        float band=dot(R,normalize(vec3(.24,.91,.21)));
        float strip=exp(-31.*abs(band-.687));
        float brush=field3(localP*vec3(32.,653.,215.))*(1.-smoothstep(.00026,.001,span));
        top=metal*(.702+.242*softness+.152*h+.069*brush+.027*m.mottling+.031*m.chips);
        vec2 xy=vec2(-localP.x,localP.y);
        float joint=abs(xy.x-.531-.25*xy.y);
        float low=1.-smoothstep(-.077,.012,xy.y);
        top*=1.-low*(.436*exp(-122.*joint)+.148*smoothstep(.472,.715,xy.x));
        top+=vec3(.397,.394,.36)*low*exp(-252.*abs(joint-.013));
        float window=pow(max(0.,dot(R,normalize(vec3(-.661,.576,.449)))),64.);
        float bevelReflect=pow(gleam,3.)*lip;
        float glint=exp(-89.*abs(R.x+.205+.23*R.y))*.129*cap;
        float lamp=pow(max(0.,dot(R,normalize(vec3(.481,.265,.862)))),37.);
        top+=vec3(1.,.836,.54)*(.79*window+.089*strip+.043*bevel+.106*sparkle+glint);
        float lowerStep=smoothstep(.379,.636,xy.x)*(1.-smoothstep(.014,.112,xy.y));
        float nick=exp(-131.*abs(xy.y-.363*xy.x+.333+.004*m.chips));
        top+=vec3(.819,.941,.719)*(.119*lamp+.297*nick*lowerStep);
        top+=vec3(.995,.92,.774)*(.789*bevelReflect+.137*lip);
        top*=1.-.243*bevel*(1.-gleam);
        // Brushed surfaces have longer scratches and pits revealed at close range.
        float scoring=field3(localP*vec3(42.,1023.,261.)+.25*grain);
        float gouge=smoothstep(.251,.409,abs(scoring))*(1.-smoothstep(.00032,.00105,span));
        top*=1.-gouge*.25-.051*cut;
        float corner=length((localP.xy-vec2(.181,.394))*vec2(1.45,.722));
        float join=abs(corner-.101+.002*m.chips);
        top+=vec3(.34,.32,.251)*cap*exp(-217.*join)*(1.-smoothstep(.03,.18,corner));
        float cool=smoothstep(-.14,.436,-localP.x)*(1.-cap);
        top+=vec3(.078,.112,.037)*cool;
        if(xy.x<-.491)top+=vec3(.241,.264,.217)*(.71+.49*stroke+.77*m.chips);
        top+=vec3(.012,.013,.023);
    }
    float stripe=.5+.5*sin(localP.y*626.+9.*wear+2.*m.chips);
    vec3 ledge=mix(vec3(.077,.052,.058),vec3(.155,.19,.224),alloy);
    ledge*=.67+stripe*.6+.31*m.chips+.39*wear;
    ledge+=vec3(.83,.7,.49)*smoothstep(.36,.66,part.y)*(.28+.49*alloy);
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
