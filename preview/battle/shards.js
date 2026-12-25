import { illumination } from "./plasma.js";
import * as T from "three";
import { geology, sunDirection } from "./detail.js";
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
            [-0.841, 0.271],
            [-0.767, 0.442],
            [-0.633, 0.588],
            [-0.685, 0.379],
            [-0.719, 0.22],
            [-0.64, 0.049],
            [-0.657, -0.119],
            [-0.741, -0.074],
            [-0.843, 0.089],
        ],
    ],
    [
        1,
        0.033,
        4,
        [
            [-0.601, -0.401],
            [-0.511, -0.204],
            [-0.441, -0.131],
            [-0.448, 0.038],
            [-0.382, -0.088],
            [-0.353, -0.126],
            [-0.375, -0.145],
            [-0.399, -0.248],
            [-0.469, -0.351],
        ],
    ],
    [
        1,
        0.041,
        2,
        [
            [0.093, 0.728],
            [0.193, 0.803],
            [0.386, 0.682],
            [0.462, 0.542],
            [0.396, 0.478],
            [0.302, 0.564],
            [0.275, 0.678],
        ],
    ],
    [
        1,
        0.032,
        4,
        [
            [-0.055, 0.442],
            [-0.013, 0.517],
            [0.082, 0.525],
            [0.194, 0.533],
            [0.242, 0.549],
            [0.2, 0.48],
            [0.252, 0.416],
            [0.209, 0.335],
            [0.115, 0.35],
            [0.038, 0.36],
            [-0.041, 0.387],
        ],
    ],
    [
        1,
        0.05,
        1,
        [
            [-0.658, 0.328],
            [-0.62, 0.401],
            [-0.559, 0.465],
            [-0.493, 0.463],
            [-0.449, 0.429],
            [-0.468, 0.338],
            [-0.485, 0.243],
            [-0.473, 0.129],
            [-0.488, 0.083],
            [-0.539, 0.098],
            [-0.597, 0.182],
            [-0.609, 0.256],
        ],
    ],
    [
        1,
        0.029,
        2,
        [
            [-0.26, 0.584],
            [-0.128, 0.694],
            [0.041, 0.831],
            [0.12, 0.723],
            [0.227, 0.66],
            [0.291, 0.535],
            [0.137, 0.461],
            [0.073, 0.491],
            [-0.025, 0.427],
            [-0.184, 0.525],
            [-0.138, 0.537],
        ],
    ],
    [
        1,
        0.045,
        3,
        [
            [-0.18, 0.542],
            [-0.075, 0.554],
            [-0.014, 0.539],
            [0.012, 0.517],
            [0.023, 0.413],
            [0.005, 0.383],
            [-0.124, 0.42],
            [-0.179, 0.471],
        ],
    ],
    [
        1,
        0.036,
        4,
        [
            [-0.11, 0.238],
            [-0.059, 0.313],
            [-0.01, 0.375],
            [0.029, 0.354],
            [0.057, 0.308],
            [0.122, 0.267],
            [0.161, 0.28],
            [0.136, 0.239],
            [0.049, 0.212],
            [0.004, 0.189],
            [-0.058, 0.169],
            [-0.111, 0.179],
        ],
    ],
    [
        1,
        0.048,
        1,
        [
            [-0.758, 0.129],
            [-0.656, 0.029],
            [-0.583, 0.06],
            [-0.513, -0.041],
            [-0.545, -0.132],
            [-0.59, -0.313],
            [-0.659, -0.282],
            [-0.736, -0.153],
            [-0.775, -0.035],
        ],
    ],
    [
        1,
        0.026,
        4,
        [
            [-0.846, -0.434],
            [-0.75, -0.476],
            [-0.636, -0.464],
            [-0.574, -0.514],
            [-0.65, -0.546],
            [-0.748, -0.516],
        ],
    ],
    [
        1,
        0.042,
        4,
        [
            [-0.756, -0.46],
            [-0.632, -0.474],
            [-0.548, -0.461],
            [-0.468, -0.512],
            [-0.414, -0.52],
            [-0.383, -0.574],
            [-0.38, -0.614],
            [-0.502, -0.561],
            [-0.61, -0.563],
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
            [-0.44, 0.387],
            [-0.369, 0.507],
            [-0.256, 0.527],
            [-0.179, 0.493],
            [-0.03, 0.476],
            [0.127, 0.376],
            [0.146, 0.352],
            [0.19, 0.293],
            [-0.134, 0.292],
            [-0.349, 0.272],
            [-0.405, 0.3],
        ],
    ],
    [
        -1,
        0.033,
        5,
        [
            [-0.223, 0.264],
            [0.215, 0.294],
            [0.301, 0.204],
            [0.485, 0.11],
            [0.652, -0.064],
            [-0.183, 0.004],
            [-0.216, 0.124],
            [-0.195, 0.207],
        ],
    ],
    [
        -1,
        0.051,
        6,
        [
            [0.378, 0.465],
            [0.656, 0.527],
            [0.779, 0.59],
            [0.87, 0.411],
            [0.78, 0.261],
            [0.743, 0.133],
            [0.567, 0.185],
            [0.468, 0.282],
        ],
    ],
    // The lower steel step, the cut end of the upper lip and the narrow
    // transition into the copper shoulder break up the two large panels.
    [
        -1,
        0.039,
        5,
        [
            [0.012, -0.016],
            [0.293, 0.026],
            [0.545, 0.075],
            [0.734, -0.02],
            [0.653, -0.085],
            [0.556, -0.165],
            [0.367, -0.189],
            [0.102, -0.165],
            [0.047, -0.146],
        ],
    ],
    [
        -1,
        0.051,
        5,
        [
            [-0.435, 0.271],
            [-0.2, 0.292],
            [-0.202, 0.22],
            [-0.272, 0.183],
            [-0.397, 0.208],
        ],
    ],
    [
        -1,
        0.044,
        6,
        [
            [0.216, 0.237],
            [0.302, 0.259],
            [0.513, 0.158],
            [0.58, 0.086],
            [0.394, 0.143],
            [0.266, 0.187],
        ],
    ],
    [
        1,
        0.029,
        4,
        [
            [-0.192, 0.488],
            [-0.149, 0.44],
            [-0.091, 0.401],
            [-0.127, 0.281],
            [-0.156, 0.295],
            [-0.195, 0.381],
        ],
    ],
    [
        1,
        0.033,
        4,
        [
            [-0.636, 0.507],
            [-0.507, 0.6],
            [-0.446, 0.605],
            [-0.463, 0.486],
            [-0.591, 0.414],
        ],
    ],
    [
        1,
        0.035,
        4,
        [
            [0.111, 0.802],
            [0.232, 0.754],
            [0.313, 0.706],
            [0.341, 0.64],
            [0.251, 0.667],
            [0.17, 0.699],
        ],
    ],
    // A sliver of oxidized rock below the basin and the cut metal sill.
    [
        1,
        0.028,
        3,
        [
            [0.022, -0.233],
            [0.11, -0.171],
            [0.197, -0.245],
            [0.075, -0.413],
            [-0.052, -0.492],
            [-0.019, -0.332],
        ],
    ],
    [
        -1,
        0.028,
        5,
        [
            [-0.482, 0.441],
            [-0.323, 0.495],
            [-0.248, 0.44],
            [-0.293, 0.33],
            [-0.402, 0.295],
            [-0.453, 0.336],
        ],
    ],
    [
        -1,
        0.054,
        5,
        [
            [0.561, -0.084],
            [0.735, -0.04],
            [0.908, 0.002],
            [0.818, -0.09],
            [0.741, -0.158],
            [0.535, -0.198],
        ],
    ],
    [
        -1,
        0.047,
        5,
        [
            [-0.051, 0.003],
            [0.134, -0.001],
            [0.123, -0.115],
            [0.049, -0.129],
            [-0.071, -0.106],
        ],
    ],
    [
        -1,
        0.037,
        6,
        [
            [-0.821, 0.042],
            [-0.729, -0.035],
            [-0.664, 0.006],
            [-0.571, -0.045],
            [-0.533, -0.281],
            [-0.5, -0.414],
            [-0.605, -0.351],
            [-0.669, -0.187],
            [-0.768, -0.128],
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
    g.computeVertexNormals();
    return new T.Mesh(
        g,
        new T.ShaderMaterial({
            side: T.DoubleSide,
            uniforms: { ...uniforms, plates: { value: plates } },
            vertexShader: `
 attribute vec3 detail;
 uniform sampler2D plates;
 varying vec3 part,N,P,localP,faceN;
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
    faceN=normalMatrix*normal;
    localP=position+P*(f.a-.5)*(part.x<4.5?.015:.004);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(localP,1.);
 }`,
            fragmentShader: `
 uniform sampler2D plates;
 uniform float mode;
 ${geology}
 ${illumination}
 ${sampling}
 varying vec3 part,N,P,localP,faceN;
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
    // Use the physical normals where the plate turns under its lip.
    // The outer floor still follows the curvature of the planet.
    vec3 cutNormal=faceN*(gl_FrontFacing?1.:-1.);
    vec3 actual=normalize(mix(radial,cutNormal,.734*(1.-part.y)+.164*bevel));
    vec3 n=rockNormal(actual,bump*mix(.73,.087,alloy),span,m.gradient*mix(.73,.087,alloy));
    vec3 key=${sunDirection};
    float sun=smoothstep(-.146,.30,dot(radial,key));
    float light=clamp(dot(n,key),0.,1.);
    float side=1.-part.y;
    if(mode<.5){
        vec3 ivory=porcelain(point,n,radial,p,m,side);
        gl_FragColor=vec4(spill(localP,ivory*(1.-.039*bevel)),1.);
        return;
    }

    // Each overhang has a climate, an eroded snow line, and layers visible
    // only on its exposed wall. The metallic rear plates catch a broad key.
    float h=p.b+.16*m.mottling+.1*m.chips;
    float wear=p.a+.18*m.mottling+.21*m.chips;
    // The wind curves around the western sea and crosses the northern
    // plate. On the copper shoulder, streaks run down the face instead.
    vec3 sweep=vec3(point.x,point.y-.27*point.x-.096*sin(8.*point.x),point.z);
    // The small green cape at the far limb sits outside the polar pack.
    bool greenCape=id>1.5 && id<2.5 && point.x<-.55;
    float iceLine=point.x+.754-1.101*(point.y-.303)*(point.y-.303);
    if(id<1.5){
        float surf=point.x+.712-1.17*(point.y-.31)*(point.y-.31);
        sweep.xy=vec2(point.y,surf+.009*m.mottling);
    }else if(id<2.5 && !greenCape){
        sweep.y=point.y+.227*point.x+.434*point.x*point.x+.006*m.mottling;
    }else if(id>3.5 && id<4.5 && point.x>-.25){
        sweep.xy=vec2(point.y,point.x+.687*point.y+.007*m.mottling);
    }
    float streaks=field3(sweep*vec3(11.,103.,25.)+.73*m.mottling);
    float grain=field3(sweep*vec3(37.,419.,103.)+1.15*streaks);
    float stroke=streaks+.51*grain*(1.-smoothstep(.0007,.0024,span));
    float snow=smoothstep(.321,.666,.47*wear+.25*h+.31*stroke+.191*point.y+.059*m.vein);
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
        float cape=smoothstep(.19,.43,point.y)*(1.-smoothstep(-.55,-.433,point.x));
        float seam=abs(point.x+.591-.34*(point.y-.31)+.009*m.mottling);
        ground=mix(ground,vec3(.392,.571,.558),cape);
        ground+=vec3(.327,.248,.124)*cape*exp(-82.*seam);
        snow=mix(snow,smoothstep(.24,.549,.411*stroke+.571*wear),.72*cape);
        // The western ice pack turns around a dark channel. At the
        // southern bend the current combs its broken edge into long wisps.
        float eddy=field3(localP*vec3(13.,9.,17.)+3.576);
        float flow=iceLine+.034*eddy+.008*m.mottling+.008*shore;
        vec3 stream=vec3(137.*flow,17.*point.y,9.*point.z);
        float band=field3(stream);
        float glint=field3(3.09*stream+.46*band)*(1.-smoothstep(.00086,.00243,span));
        float lace=field3(8.71*stream+.77*glint+.53*band)*(1.-smoothstep(.00024,.00087,span));
        float floe=band+.71*glint+.478*lace+.417*shore+.331*m.chips;
        float apron=1.-smoothstep(.043,.17,abs(iceLine+.036));
        float blue=smoothstep(-.135,.112,point.y)*(1.-smoothstep(.284,.467,point.y));
        float scud=smoothstep(-.069,.159,floe+.507*eddy+.241-.227*blue);
        float ice=smoothstep(-.052,.014,flow);
        vec3 sea=mix(vec3(.029,.748,.879),vec3(.084,.474,.541),ice);
        sea*=1.+.431*eddy+.358*floe;
        snow=mix(snow,scud,.937*apron);
        ground=mix(ground,sea,.955*apron);
        trace=glint*.747+lace*.512;
        float shadow=(1.-smoothstep(.009,.039,abs(flow-.042)))*smoothstep(.196,.315,point.y);
        ground*=1.-.783*shadow;
        snow*=1.-.94*shadow;
        // A line of broken ice and sunlit rock on the inner side.
        float rim=exp(-111.*abs(point.x+.586-.571*(point.y-.319)+.011*m.chips));
        ground+=vec3(.516,.39,.057)*rim;
    }else if(id<2.5){
        ground=mix(vec3(.726,.509,.293),vec3(.366,.451,.184),smoothstep(.21,.67,h));
        float melt=field3(sweep*vec3(9.,52.,37.)+m.mottling*.64);
        // Fine ice follows the curve of the ridge. Kill wind scours before
        // they get narrower than a pixel to avoid sparkling during a pan.
        float cut=greenCape ? point.y+.497*point.x*point.x-.016*melt+.012*m.mottling
                              : sweep.y-.021*melt+.003*m.mottling;
        vec3 flow=vec3(13.*point.x,89.*cut,19.*point.z);
        float fan=field3(flow)+.33*melt;
        float lines=field3(flow*3.072+.39*fan);
        trace=lines*(1.-smoothstep(.00075,.00286,span));
        trace+=.511*field3(flow*7.83+.61*lines)*(1.-smoothstep(.00029,.00121,span));
        float shelf=smoothstep(.056,.29,point.y)*(1.-smoothstep(.645,.843,point.y+.062*melt));
        snow=smoothstep(.148,.781,.439*snow+.143*wear+.087*h+.117*stroke+.163*melt+.407*fan+.289*trace+.307*shelf);
        ground+=vec3(.198,.187,.132)*shelf;
        ground=mix(ground,vec3(.107,.511,.611),smoothstep(.659,.806,point.y));
        ground*=.941+.36*fan+.374*trace;
        if(greenCape){
            float forest=smoothstep(.06,.204,point.z+.056*m.mottling);
            ground=mix(vec3(.015,.535,.218),vec3(.037,.288,.115),forest);
            float knoll=field3(localP*vec3(89.,43.,49.)+m.mottling);
            ground+=vec3(.082,.194,.052)*(.33+knoll+.399*stroke);
            snow=smoothstep(.49,.926,wear+.42*stroke+.38*knoll);
            snow*=.76;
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
        ground=mix(ground,vec3(.951,.218,.079),arrow);
        snow*=1.-.808*arrow;
        float tide=smoothstep(-.36,-.188,point.x)*smoothstep(.288,.434,point.y);
        snow=mix(snow,smoothstep(.094,.593,wear+.449*grain+.42*stroke),.76*tide);
        ground+=vec3(.073,.039,.093)*tide;
    }
    vec3 top=mix(ground,vec3(1.,.96,.95),min(snow,1.));
    top*=.841+.136*wear+.133*stroke+.139*m.chips+.093*m.mottling;
    top*=.821+.417*light;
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
    top+=vec3(.365,.259,.266)*lightWash*(.38+.62*fall)*(.611+min(1.,snow)*.54+.39*stroke);
    if(id>3.5 && id<4.5){
        // Copper bounce at the red tip just above the throat.
        float tip=1.-smoothstep(.021,.131,length((localP.xy-vec2(.097,.222))*vec2(.91,1.62)));
        float edge=smoothstep(.67,.934,part.z+.21*stroke);
        top+=tip*vec3(.371,.208,.161)*(.387+.899*edge+.82*stroke);
    }
    if(id>1.5 && id<2.5 && !greenCape){
        float center=1.-smoothstep(.104,.42,length((localP.xy-vec2(.04,.603))*vec2(.91,1.48)));
        top+=vec3(.354,.174,.178)*center*(.783+.499*stroke);
    }
    if(id>3.5 && id<4.5){
        float shade=smoothstep(.252,.337,point.y)*(1.-smoothstep(.387,.445,point.y));
        shade*=smoothstep(.02,.138,-point.x);
        top=mix(top,vec3(.375,.232,.294)*(.979+.91*stroke+.82*m.chips),shade);
        float scarp=1.-smoothstep(.16,.308,length((localP.xy-vec2(-.51,-.571))*vec2(.85,1.61)));
        float bands=field3(vec3(localP.x*138.-localP.y*97.,localP.y*48.,45.)+.691*m.mottling);
        top*=1.+scarp*(.696*bands+.384*stroke);
        top+=vec3(.138,.128,.137)*scarp*smoothstep(.039,.209,bands+.33*m.chips);
    }
    // A warm reflection from the floor reaches the inward-facing edge.
    float basinGlow=1.-smoothstep(.289,.646,length(localP.xy-vec2(-.22,.133)));
    float inward=max(0.,dot(normalMatrix*normalize(vec3(-.22,.133,.856)-localP),cutNormal));
    top+=vec3(.182,.105,.049)*basinGlow*inward*bevel*(1.-alloy);
    top*=1.+.184*trace;
    top*=1.+.119*stroke+.091*m.chips;
    top+=vec3(.51,.457,.354)*gleam*lip*max(.18,sun);
    float glow=(1.-smoothstep(.146,.298,abs(point.x+.491)))*(1.-smoothstep(-.285,-.099,point.y));
    top+=glow*vec3(.148,.172,.172)*(.81+.549*m.mottling+.639*stroke);
    float redSlope=1.-smoothstep(.069,.24,length((localP.xy-vec2(-.568,-.558))*vec2(.841,1.61)));
    top*=1.-(1.-alloy)*.442*redSlope;
    if(id>2.5 && id<3.5){
        float frost=smoothstep(.291,.492,point.y)*smoothstep(.148,.47,stroke+wear+.236*m.chips);
        top+=vec3(.079,.069,.055)*frost;
    }
    // Windward edges and the return faces of the slabs catch the light
    // very differently. Keep the streaks tied to the rock in local space.
    if(alloy<.5){
        float chip=field3(basis*localP*167.+.681*m.chips+.413*stroke);
        float soften=smoothstep(.0011,.0042,span);
        float frost=field3(localP*vec3(23.,63.,38.)+.549*stroke);
        float grit=mix(chip,.351*chip+.738*frost,soften);
        float broken=smoothstep(.059-.118*soften,.402+.058*soften,grit+.671*m.chips+.573*stroke);
        float lit=clamp(.317+.595*light+.467*gleam,0.,1.);
        float scuff=smoothstep(.214,.447,chip+.521*stroke+.243*m.vein);
        vec3 glints=vec3(.647,.563,.518)*1.079*broken*(.461+.621*lit);
        glints*=.579+.58*smoothstep(.092,.584,max(sun,bounce));
        if(id<1.5){
            // Sun reflected along the ice, strongest where it breaks up.
            float line=point.x+.463-.453*(point.y-.164)*(point.y-.164);
            float glaze=exp(-46.*abs(line+.018+.014*stroke+.018*chip));
            top+=vec3(.591,.637,.711)*glaze*(.26+stroke+.446*m.chips);
            float bay=smoothstep(-.768,-.635,point.x)*(1.-smoothstep(-.666,-.491,point.x));
            top*=1.-.296*bay*(1.-scuff);
            top+=glints*(.281+1.005*bay);
            float openSea=1.-smoothstep(.02,.147,abs(iceLine+.07));
            float edge=abs(iceLine-.012+.009*chip+.007*trace);
            float reflection=exp(-74.*edge)*smoothstep(.098,.27,point.y);
            top+=vec3(.206,.426,.387)*reflection*(.765+.747*chip+.854*trace);
            top+=vec3(.51,.631,.737)*openSea*(.126+.617*stroke+.511*trace);
            // Rose light along the inward-facing ice, blue light on the sea.
            float bank=smoothstep(-.718,-.573,point.x)*(1.-smoothstep(.435,.536,point.y));
            float lee=smoothstep(.253,.47,point.y);
            top*=1.-vec3(.047,.162,.095)*bank;
            top+=vec3(.303,.073,.046)*lee*(.344+stroke);
            float foam=1.-smoothstep(.016,.143,abs(point.x+.659+.271*point.y));
            top+=vec3(.48,.57,.534)*foam*(1.-smoothstep(-.142,.051,point.y))*(.04+.474*chip);
            top+=vec3(.457,.212,.077)*.093*smoothstep(-.632,-.534,point.x)*(1.-smoothstep(.083,.26,point.y))*lit;
        }else if(id<2.5){
            float crown=1.-smoothstep(.509,.76,point.y);
            float rake=greenCape?point.y+.214*point.x+.196*point.x*point.x+.016*m.mottling
                           :sweep.y+.004*m.mottling+.004*stroke;
            vec3 wind=vec3(14.*point.x,139.*rake,46.*point.z);
            float ridge=field3(wind+.41*trace);
            float lines=field3(wind*3.84+.421*ridge)*(1.-smoothstep(.001,.003,span));
            float cover=greenCape?smoothstep(-.182,.368,ridge+.613*lines-.783*stroke)
                            :smoothstep(-.217,.163,ridge+.611*lines-.683*stroke);
            float scoured=smoothstep(-.21,.41,point.x)*crown;
            float melt=smoothstep(.038,.223,point.x-.044*ridge+.023*trace);
            vec3 bed=mix(vec3(.51,.314,.142),vec3(.341,.424,.191),melt);
            float current=greenCape?0.:.121*trace+.182*ridge+.096*lines;
            top=mix(top,bed*(1.112+.52*ridge+.648*current),.162*cover*scoured);
            top+=vec3(.87,.953,.957)*current*crown*(.914+.329*m.chips);
            // A shallow green slope below the crests where the snow thins.
            float thaw=smoothstep(.044,.277,point.x+.047*ridge)*(1.-smoothstep(.49,.607,point.y));
            top*=1.-vec3(.136,.106,.353)*thaw*(.865+.47*stroke+.457*chip);
            top+=vec3(.172,.166,.169)*thaw*(trace+.491*lines);
            top+=vec3(.334,.276,.295)*.081*(1.-cover)*crown+glints*.257;
            top*=1.-vec3(.047,.139,.077)*scoured*(.812+.489*chip);
        }else if(id<3.5){
            top*=.918+.447*stroke+.653*chip;
            float iceCap=smoothstep(.274,.413,point.y);
            float steep=smoothstep(-.138,.253,stroke+.52*chip+.436*m.mottling);
            top+=vec3(.189,.105,.06)*iceCap*(.187+.737*steep);
            top+=glints*(1.54+.675*scuff);
            float moss=1.-smoothstep(.019,.183,abs(point.x-.111+.027*m.mottling));
            top+=vec3(.338,.287,.168)*moss*(1.-smoothstep(-.39,-.157,point.y))*(.245+stroke+.448*scuff);
        }else{
            float bank=smoothstep(-.56,-.438,point.y)*(1.-smoothstep(-.134,.073,point.y));
            float ice=smoothstep(-.515,-.197,point.y+.074*stroke);
            top=mix(top,vec3(.185,.213,.236)+vec3(.404,.388,.383)*ice*(1.04+stroke),.563*bank);
            top*=1.+bank*(.59*stroke+.51*chip-.163);
            top+=glints*1.02*(.448+bank*.41);
            // Ochre rock under the bright crest turns grey in shadow.
            float spur=smoothstep(.026,.204,point.x)*smoothstep(.212,.315,point.y);
            float striae=field3(vec3(146.*(point.x+.743*point.y),18.*point.y,31.*point.z)+.57*stroke);
            top*=1.+spur*(.957*striae+.587*chip-.143);
            top+=glints*spur*1.034;
            float rose=smoothstep(-.439,.191,point.y);
            top*=mix(vec3(1.),vec3(1.048,.963,.977),rose);
            float facet=smoothstep(.303,.412,point.y)*(1.-smoothstep(.061,.227,point.x));
            top+=vec3(.283,.267,.274)*facet*max(.0,striae+.193+.496*stroke);
            float throat=1.-smoothstep(.023,.162,length((point.xy-vec2(-.046,.204))*vec2(.83,1.46)));
            top+=throat*vec3(.275,.207,.211)*(.343+stroke+.941*scuff);
        }
    }
    // Compress the lightest snow without losing the carved texture.
    vec3 shoulder=max(top-.736,0.);
    top-=shoulder*shoulder/(.248+shoulder);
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
        top=metal*(.719+.242*softness+.152*h+.069*brush+.027*m.mottling+.031*m.chips);
        vec2 xy=vec2(-localP.x,localP.y);
        float joint=abs(xy.x-.531+.32*xy.y+.002*m.mottling);
        float low=1.-smoothstep(-.077,.012,xy.y);
        top*=1.-low*(.436*exp(-122.*joint)+.148*smoothstep(.472,.715,xy.x));
        top+=vec3(.206,.195,.183)*low*exp(-252.*abs(joint-.013));
        float window=pow(max(0.,dot(R,normalize(vec3(-.661,.576,.449)))),64.);
        float bevelReflect=pow(gleam,3.)*lip;
        float glint=exp(-89.*abs(R.x+.205+.23*R.y))*.129*cap;
        float lamp=pow(max(0.,dot(R,normalize(vec3(.481,.265,.862)))),37.);
        float satin=exp(-19.*abs(R.x+.387+.312*R.y))*.122;
        top+=vec3(.881,.863,.682)*satin*(.44+.635*m.mottling);
        top+=vec3(1.,.836,.54)*(.258*window+.081*strip+.043*bevel+.106*sparkle+glint);
        float lowerStep=smoothstep(.379,.636,xy.x)*(1.-smoothstep(.014,.112,xy.y));
        float nick=exp(-131.*abs(xy.y-.363*xy.x+.333+.004*m.chips));
        top+=vec3(.819,.941,.719)*(.092*lamp+.297*nick*lowerStep);
        top+=vec3(.995,.92,.774)*(.483*bevelReflect+.158*lip);
        top*=1.-.243*bevel*(1.-gleam);
        // Brushed surfaces have longer scratches and pits revealed at close range.
        float scoring=field3(localP*vec3(42.,1023.,261.)+.25*grain);
        float gouge=smoothstep(.251,.409,abs(scoring))*(1.-smoothstep(.00032,.00105,span));
        top*=1.-gouge*.25-.051*cut;
        float corner=length((localP.xy-vec2(.181,.394))*vec2(1.45,.722));
        float join=abs(corner-.101+.002*m.chips);
        top+=vec3(.34,.32,.251)*cap*exp(-217.*join)*(1.-smoothstep(.03,.18,corner));
        float cool=smoothstep(-.14,.436,-localP.x)*(1.-cap);
        top+=vec3(.084,.091,.018)*cool;
        if(xy.x<-.491) {
            top=vec3(.385,.433,.447)*(.89+.516*stroke+.63*m.chips);
            top+=vec3(.376,.372,.164)*lip*(.62+.619*m.mottling);
            top+=vec3(.192,.166,.091)*smoothstep(-.194,.013,xy.y);
        }
        float chamfer=exp(-148.*abs(xy.x-.472+.32*xy.y-.002*m.chips));
        top*=1.-.298*chamfer*low;
        top+=vec3(.012,.013,.023);
        top+=vec3(.034,.046,.024)*cap*step(id,5.5);
        // Double return under the central silver plate. Each small edge
        // catches a line of light above a much duller, recessed strip.
        float center=step(id,5.5)*smoothstep(-.424,-.297,xy.x)*(1.-smoothstep(.123,.24,xy.x));
        float lineY=xy.y-.263-.088*xy.x+.003*m.mottling;
        float joinY=abs(lineY+.016);
        top*=1.-.287*center*exp(-56.*joinY);
        top+=vec3(.436,.513,.434)*center*exp(-182.*abs(lineY+.023));
        top+=vec3(.385,.337,.214)*center*exp(-156.*abs(lineY-.022));
        float specular=exp(-18.*abs(R.x+.724-.117*R.y+.018*m.mottling));
        top+=vec3(.152,.136,.134)*cap*specular*step(id,5.5);
        float ridge=exp(-34.*abs(R.x-.54+.095*R.y+.005*m.chips));
        top+=vec3(.083,.114,.068)*ridge*(1.-cap);
        top*=1.-.057*smoothstep(.429,.783,xy.x);
    }
    float stripe=.5+.5*sin(localP.y*626.+9.*wear+2.*m.chips);
    vec3 ledge=mix(vec3(.077,.052,.058),vec3(.155,.19,.224),alloy);
    // Exposed strata narrow towards the top and darken in the undercut.
    float course=field3(localP*vec3(32.,76.,49.)+.47*m.mottling);
    float bedding=sin(317.*length(localP)+13.*course+3.8*m.chips);
    float fleck=smoothstep(.311,.478,m.chips+.94*course);
    float face=clamp(dot(cutNormal,key),0.,1.);
    float wallLight=.472+.629*face+.364*part.y;
    ledge*=.616+stripe*.313+.374*m.chips+.322*wear+.142*bedding;
    ledge+=vec3(.303,.345,.302)*fleck*max(.113,face);
    ledge+=vec3(.246,.146,.069)*basinGlow*inward*(.724+.337*bedding)*(1.-alloy);
    ledge*=wallLight;
    if(side>0. && alloy<.5){
        float chip=field3(basis*localP*141.+.61*m.chips);
        float erosion=field3(vec3(localP.x+localP.z*.4,localP.y+.17*localP.x,localP.z)*vec3(42.,271.,41.)+.842*chip);
        float vein=smoothstep(.093,.352,erosion+.359*m.chips+.278*bedding);
        float rough=field3(localP*477.+.643*chip)*(1.-smoothstep(.0007,.0022,span));
        ledge*=.797+.471*vein+.567*rough+.657*chip;
        ledge+=vec3(.387,.534,.289)*vein*(.401+.717*face+.84*rough)*(.653+.596*chip);
        ledge+=vec3(.274,.213,.144)*inward*basinGlow*smoothstep(.192,.431,chip+.46*m.chips);
    }
    top*=1.-(1.-alloy)*.186*bevel*(1.-face);
    ledge+=vec3(.83,.7,.49)*smoothstep(.36,.66,part.y)*(.28+.49*alloy);
    vec3 finish=mix(ledge,top,part.y);
    gl_FragColor=vec4(spill(localP,finish),1.);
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
