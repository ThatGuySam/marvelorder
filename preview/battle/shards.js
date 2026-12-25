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
            [-0.579, -0.416],
            [-0.495, -0.245],
            [-0.426, -0.18],
            [-0.442, -0.036],
            [-0.367, -0.141],
            [-0.335, -0.172],
            [-0.357, -0.189],
            [-0.377, -0.278],
            [-0.445, -0.368],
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
            [-0.019, 0.42],
            [0.026, 0.491],
            [0.121, 0.494],
            [0.234, 0.496],
            [0.282, 0.51],
            [0.237, 0.445],
            [0.286, 0.38],
            [0.239, 0.304],
            [0.146, 0.323],
            [0.069, 0.336],
            [-0.008, 0.366],
        ],
    ],
    [
        1,
        0.05,
        1,
        [
            [-0.624, 0.342],
            [-0.586, 0.413],
            [-0.527, 0.474],
            [-0.467, 0.469],
            [-0.428, 0.433],
            [-0.45, 0.343],
            [-0.469, 0.249],
            [-0.463, 0.134],
            [-0.479, 0.089],
            [-0.525, 0.106],
            [-0.574, 0.193],
            [-0.582, 0.267],
        ],
    ],
    [
        1,
        0.029,
        2,
        [
            [-0.295, 0.582],
            [-0.141, 0.682],
            [0.056, 0.806],
            [0.133, 0.693],
            [0.246, 0.622],
            [0.306, 0.493],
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
            [-0.191, 0.535],
            [-0.094, 0.544],
            [-0.039, 0.526],
            [-0.016, 0.501],
            [-0.008, 0.386],
            [-0.026, 0.354],
            [-0.143, 0.399],
            [-0.192, 0.457],
        ],
    ],
    [
        1,
        0.036,
        4,
        [
            [-0.106, 0.224],
            [-0.057, 0.294],
            [-0.011, 0.352],
            [0.027, 0.333],
            [0.055, 0.291],
            [0.119, 0.255],
            [0.156, 0.267],
            [0.133, 0.229],
            [0.049, 0.203],
            [0.006, 0.181],
            [-0.054, 0.162],
            [-0.106, 0.17],
        ],
    ],
    [
        1,
        0.048,
        1,
        [
            [-0.724, 0.119],
            [-0.633, 0.013],
            [-0.568, 0.046],
            [-0.506, -0.061],
            [-0.534, -0.157],
            [-0.574, -0.348],
            [-0.636, -0.316],
            [-0.704, -0.179],
            [-0.739, -0.054],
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
            [-0.743, -0.447],
            [-0.619, -0.464],
            [-0.535, -0.449],
            [-0.455, -0.509],
            [-0.401, -0.519],
            [-0.37, -0.583],
            [-0.367, -0.631],
            [-0.489, -0.567],
            [-0.597, -0.57],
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
            [-0.492, 0.372],
            [-0.421, 0.489],
            [-0.302, 0.512],
            [-0.219, 0.481],
            [-0.061, 0.468],
            [0.109, 0.376],
            [0.129, 0.353],
            [0.178, 0.297],
            [-0.166, 0.288],
            [-0.393, 0.263],
            [-0.453, 0.288],
        ],
    ],
    [
        -1,
        0.033,
        5,
        [
            [-0.216, 0.254],
            [0.165, 0.282],
            [0.24, 0.199],
            [0.4, 0.113],
            [0.546, -0.047],
            [-0.181, 0.015],
            [-0.21, 0.126],
            [-0.192, 0.202],
        ],
    ],
    [
        -1,
        0.051,
        6,
        [
            [0.348, 0.492],
            [0.648, 0.521],
            [0.784, 0.566],
            [0.861, 0.399],
            [0.749, 0.274],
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
            [-0.817, 0.041],
            [-0.739, -0.034],
            [-0.684, 0.006],
            [-0.605, -0.044],
            [-0.573, -0.272],
            [-0.545, -0.401],
            [-0.634, -0.34],
            [-0.688, -0.181],
            [-0.772, -0.124],
        ],
    ],
    [
        1,
        0.038,
        2,
        [
            [-0.988, 0.191],
            [-0.929, 0.248],
            [-0.867, 0.181],
            [-0.851, 0.142],
            [-0.891, 0.112],
            [-0.928, 0.055],
            [-0.966, 0.126],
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
                        (face > 0 ? 0.034 : 0.015) *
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
    float bump=.0012*p.a+.0013*p.b+.0005*part.y-.0014*smoothstep(.876,1.,part.z);
    vec3 n=rockNormal(radial,bump*mix(.73,.087,alloy),span,m.gradient*mix(.73,.087,alloy));
    vec3 key=normalize(vec3(-.705,.76,-.144));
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
    float trace=.0;
    vec3 ground=vec3(.73,.27,.218);
    if(id<1.5) {
        float coast=smoothstep(-.779,-.661,point.x);
        float shore=field3(localP*vec3(51.,17.,71.)+.638*m.mottling);
        ground=mix(vec3(.008,.738,.824),vec3(.22,.43,.335),coast);
        float wind=sin(point.x*32.+point.y*14.+3.*h)+1.17*stroke;
        float polar=field3(localP*vec3(127.,14.,27.)+.623*m.mottling);
        snow=smoothstep(.248,.697,.342*wear+.244*h+.297*polar+.12*wind+.039*m.vein+mix(.247,.123,coast)+.322*shore);
        ground+=vec3(.104,.047,.085)*coast;
        float oxide=smoothstep(-.574,-.513,point.x)*smoothstep(.312,.521,wear-1.99*localP.y+.147);
        oxide*=smoothstep(-.215,.098,point.y);
        float cliff=point.x+.453-.445*(point.y-.134)*(point.y-.134)+.021*m.mottling;
        ground+=vec3(.317,.181,.043)*exp(-97.*abs(cliff))*(.811+.554*stroke);
        ground=mix(ground,vec3(.763,.433,.238),oxide);
        snow*=1.-.549*oxide;
        float shadow=1.-smoothstep(.012,.052,abs(localP.x+.742-.197*localP.y+.024*m.mottling));
        shadow*=smoothstep(.038,.195,localP.y)*(1.-smoothstep(.417,.609,localP.y));
        float cape=smoothstep(.19,.43,point.y)*(1.-smoothstep(-.55,-.433,point.x));
        float seam=abs(point.x+.591-.34*(point.y-.31)+.009*m.mottling);
        ground=mix(ground,vec3(.392,.571,.558),cape);
        ground+=vec3(.327,.248,.124)*cape*exp(-82.*seam);
        snow=mix(snow,smoothstep(.24,.549,trace+.411*stroke+.571*wear),.72*cape);
        ground*=1.-.783*shadow;
        snow*=1.-.94*shadow;
    }else if(id<2.5){
        ground=mix(vec3(.726,.509,.293),vec3(.366,.451,.184),smoothstep(.21,.67,h));
        float melt=field3(sweep*vec3(9.,52.,37.)+m.mottling*.64);
        // Fine ice follows the curve of the ridge. Kill wind scours before
        // they get narrower than a pixel to avoid sparkling during a pan.
        float cut=point.y+.497*point.x*point.x-.016*melt+.012*m.mottling;
        vec3 flow=vec3(13.*point.x,89.*cut,19.*point.z);
        float fan=field3(flow)+.33*melt;
        float lines=field3(flow*3.072+.39*fan);
        trace=lines*(1.-smoothstep(.00075,.00286,span));
        trace+=.511*field3(flow*7.83+.61*lines)*(1.-smoothstep(.00029,.00121,span));
        float shelf=smoothstep(.056,.29,point.y)*(1.-smoothstep(.645,.843,point.y+.062*melt));
        snow=smoothstep(.148,.781,.439*snow+.143*wear+.087*h+.117*stroke+.163*melt+.407*fan+.289*trace+.193*shelf);
        ground+=vec3(.198,.187,.132)*shelf;
        ground=mix(ground,vec3(.107,.511,.611),smoothstep(.659,.806,point.y));
        ground*=.941+.36*fan+.374*trace;
        if(point.x<-.702){
            ground=vec3(.037,.507,.092);
            snow=smoothstep(.489,.918,wear+.69*stroke);
        }
    }else if(id<3.5){
        ground=mix(vec3(.051,.105,.018),vec3(.253,.371,.067),smoothstep(.3,.62,h));
        snow=smoothstep(.419,.793,wear+.276*stroke+.113*m.vein);
        ground*=vec3(.931,1.028,.85);
        float grove=field3(localP*vec3(52.,111.,34.)+.44*m.mottling);
        snow*=.82+.53*grove;
        snow+=.192*smoothstep(.085,.153,-point.x);
        ground+=vec3(.067,.149,.014)*grove;
    }else if(id<4.5){
        ground=mix(vec3(.451,.187,.227),vec3(.96,.409,.247),h);
        snow*=.6+.4*smoothstep(-.42,.074,point.y);
        snow+=.18*smoothstep(.13,.38,point.y);
        if(localP.y<-.04)snow+=.422*smoothstep(-.418,-.27,localP.y)*smoothstep(.277,.56,wear+.31*stroke);
        snow+=.31*(1.-smoothstep(.249,.341,localP.y))*smoothstep(.063,.158,localP.y);
        snow+=.25*smoothstep(-.29,.035,point.x)*smoothstep(.103,.228,point.y);
        ground=mix(ground,vec3(.643,.328,.402),smoothstep(.19,.34,point.y));
        float arrow=smoothstep(-.008,.087,point.x)*(1.-smoothstep(.257,.319,point.y));
        ground=mix(ground,vec3(.991,.194,.066),arrow);
        snow*=1.-.808*arrow;
        float tide=smoothstep(-.36,-.188,point.x)*smoothstep(.288,.434,point.y);
        snow=mix(snow,smoothstep(.094,.593,wear+.449*grain+.42*stroke),.76*tide);
        ground+=vec3(.073,.039,.093)*tide;
    }
    vec3 top=mix(ground,vec3(1.,.96,.95),min(snow,1.));
    top*=.906+.136*wear+.133*stroke+.139*m.chips+.093*m.mottling;
    top*=.75+.417*light;
    vec3 R=reflect(vec3(0.,0.,-1.),n);
    float sparkle=pow(max(0.,dot(R,normalize(vec3(-.44,.72,.49)))),17.);
    top+=vec3(.321,.295,.267)*sparkle;
    // The copper shelves catch reflected light from the exposed floor.
    float reflected=smoothstep(.196,.47,-point.x);
    if(id>3.5 && id<4.5)reflected=max(reflected,1.-smoothstep(.063,.338,point.x));
    float bounce=reflected*smoothstep(-.518,.026,dot(radial,key));
    bounce=max(bounce,reflected*.195);
    top=mix(vec3(.077,.061,.064)*(.74+.46*h),top,max(sun,bounce));
    float cut=1.-smoothstep(.18,.36,wear);
    top*=1.-.218*bevel-.155*cut;
    float lightWash=smoothstep(.094,.218,point.y)*smoothstep(-.318,-.077,point.x);
    float fall=smoothstep(.044,.294,-point.x+.282*point.y+.051*stroke);
    top+=vec3(.273,.259,.266)*lightWash*(.38+.62*fall)*(.611+min(1.,snow)*.54+.39*stroke);
    if(id>3.5 && id<4.5){
        // Copper bounce at the red tip just above the throat.
        float tip=1.-smoothstep(.021,.131,length((localP.xy-vec2(.097,.222))*vec2(.91,1.62)));
        float edge=smoothstep(.67,.934,part.z+.21*stroke);
        top+=tip*vec3(.371,.208,.161)*(.387+.899*edge+.82*stroke);
    }
    if(id>1.5 && id<2.5 && point.x>-.55){
        float center=1.-smoothstep(.104,.42,length((localP.xy-vec2(.04,.603))*vec2(.91,1.48)));
        top+=vec3(.192,.174,.178)*center*(.783+.499*stroke);
    }
    if(id>3.5 && id<4.5){
        float shade=smoothstep(.252,.337,point.y)*(1.-smoothstep(.387,.445,point.y));
        shade*=smoothstep(.02,.138,-point.x);
        top=mix(top,vec3(.375,.232,.294)*(.979+.91*stroke+.82*m.chips),shade);
        float scarp=1.-smoothstep(.16,.308,length((localP.xy-vec2(-.51,-.571))*vec2(.85,1.61)));
        float bands=field3(vec3(localP.x*138.-localP.y*97.,localP.y*48.,45.)+.691*m.mottling);
        top*=1.+scarp*(.883*bands+.384*stroke);
        top+=vec3(.138,.128,.137)*scarp*smoothstep(.039,.209,bands+.33*m.chips);
    }
    top*=1.+.278*trace;
    top*=1.+.119*stroke+.091*m.chips;
    top+=vec3(.51,.457,.354)*gleam*lip*max(.18,sun);
    float glow=(1.-smoothstep(.146,.298,abs(point.x+.491)))*(1.-smoothstep(-.285,-.099,point.y));
    top+=glow*vec3(.123,.119,.118)*(.73+.549*m.mottling+.639*stroke);
    // Compress the lightest snow without losing the carved texture.
    vec3 shoulder=max(top-.736,0.);
    top-=shoulder*shoulder/(.303+shoulder);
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
        float joint=abs(xy.x-.531+.32*xy.y+.002*m.mottling);
        float low=1.-smoothstep(-.077,.012,xy.y);
        top*=1.-low*(.436*exp(-122.*joint)+.148*smoothstep(.472,.715,xy.x));
        top+=vec3(.267,.242,.225)*low*exp(-252.*abs(joint-.013));
        float window=pow(max(0.,dot(R,normalize(vec3(-.661,.576,.449)))),64.);
        float bevelReflect=pow(gleam,3.)*lip;
        float glint=exp(-89.*abs(R.x+.205+.23*R.y))*.129*cap;
        float lamp=pow(max(0.,dot(R,normalize(vec3(.481,.265,.862)))),37.);
        float satin=exp(-19.*abs(R.x+.387+.312*R.y))*.122;
        top+=vec3(.881,.863,.682)*satin*(.44+.635*m.mottling);
        top+=vec3(1.,.836,.54)*(.534*window+.089*strip+.043*bevel+.106*sparkle+glint);
        float lowerStep=smoothstep(.379,.636,xy.x)*(1.-smoothstep(.014,.112,xy.y));
        float nick=exp(-131.*abs(xy.y-.363*xy.x+.333+.004*m.chips));
        top+=vec3(.819,.941,.719)*(.092*lamp+.297*nick*lowerStep);
        top+=vec3(.995,.92,.774)*(.616*bevelReflect+.158*lip);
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
        if(xy.x<-.491) {
            top=vec3(.385,.433,.447)*(.89+.516*stroke+.63*m.chips);
            top+=vec3(.376,.372,.164)*lip*(.62+.619*m.mottling);
            top+=vec3(.192,.166,.091)*smoothstep(-.194,.013,xy.y);
        }
        float chamfer=exp(-148.*abs(xy.x-.472+.32*xy.y-.002*m.chips));
        top*=1.-.298*chamfer*low;
        top+=vec3(.012,.013,.023);
        top+=vec3(.044,.061,.026)*cap*step(id,5.5);
        top*=1.-.057*smoothstep(.429,.783,xy.x);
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
