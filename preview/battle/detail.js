import * as T from "three";

// Terrain, plate faces and the night lights share one sun in view space.
export const sunDirection = "normalize(vec3(-.751,.76,-.171))";

// A single 1 MiB lattice is shared by the crust, raised pieces and weather.
// Hardware trilinear interpolation gives continuous 3D noise on every face.
export function lattice() {
    let seed = 3722191;
    const values = new Uint8Array(64 ** 3);
    for (let i = 0; i < values.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        values[i] = seed >>> 24;
    }
    // Store centered differences too. Opposite faces wrap so slopes and
    // heights are continuous when a patch crosses a volume boundary.
    const voxels = new Uint8Array(values.length * 4);
    for (let i = 0; i < values.length; i++) {
        voxels[i * 4] = values[i];
        for (let axis = 0; axis < 3; axis++) {
            const stride = 1 << (axis * 6),
                mask = stride * 63;
            const next = (i & ~mask) | ((i + stride) & mask);
            const prev = (i & ~mask) | ((i - stride) & mask);
            voxels[i * 4 + axis + 1] = Math.round(
                0.5 * (255 + values[next] - values[prev])
            );
        }
    }
    const volume = new T.Data3DTexture(voxels, 64, 64, 64);
    volume.format = T.RGBAFormat;
    volume.wrapS = volume.wrapT = volume.wrapR = T.RepeatWrapping;
    volume.magFilter = volume.minFilter = T.LinearFilter;
    volume.needsUpdate = true;
    return volume;
}

export const noise = `
uniform highp sampler3D volume;
float field3(vec3 p) {
    return textureLod(volume, (p + .5) / 64., 0.).r - .5;
}
// Rotate successive octaves so lattice axes do not line up across scales.
const mat3 basis = mat3(.00, .80, .60, -.80, .36, -.48, -.60, -.48, .64);
float footprint(vec3 p) {
    return max(1.e-6, max(length(dFdx(p)),length(dFdy(p))));
}
`;

export const geology =
    noise +
    `
uniform mat3 normalMatrix;
struct Mineral {
    vec3 gradient;
    float mottling;
    float vein;
    float chips;
};

// Only visible fragments pay for more octaves. Fade each one between roughly
// four and two pixels per cell, including on grazing slopes and at the poles.
Mineral mineral(vec3 p, float span) {
    vec3 warp=vec3(field3(p*7.3),field3(p*9.1+24.),field3(p*8.4-11.));
    vec3 q=basis*(p+.044*warp)*53.;
    float tint=0., fractures=0., grit=0.;
    float weight=1., pitch=1./53.;
    float fold=0.;
    vec3 gradient=vec3(0.);
    mat3 axes=basis;
    for(int i=0;i<9;i++){
        float width=span/pitch;
        if(width>.61)break;
        float keep=1.-smoothstep(.24,.61,width);
        vec4 cell=textureLod(volume,(q+fold+.5)/64.,0.)-.5;
        float n=cell.r;
        float crest=1.-smoothstep(.015,.328,abs(n));
        float line=1.-smoothstep(.008,.032+width*.29,abs(n-.086));
        float chips=crest-.54+.63*n;
        // Differentiate the smooth crest on the grain itself, then rotate
        // each slope back into object space before combining the octaves.
        float t=clamp((abs(n)-.015)/.313,0.,1.);
        float slope=.1936-1.783*sign(n)*t*(1.-t);
        gradient+=keep*slope*(cell.gba*axes);
        axes=axes*basis;
        tint+=weight*keep*(n+.29*chips);
        fractures=max(fractures,weight*keep*line);
        grit+=keep*chips*.22;
        fold=n*.37;
        q=basis*q*2.13+vec3(11.4,25.3,3.7);
        weight*=.69;
        pitch/=2.13;
    }
    return Mineral(normalMatrix*gradient*1.65,tint,fractures,grit);
}

vec3 rockNormal(vec3 n, float height, float span, vec3 grain) {
    vec3 slope=vec3(dFdx(height),dFdy(height),0.)/span+grain;
    slope-=n*dot(n,slope);
    return normalize(n-slope/(1.+.6*length(slope)));
}

// Marble and exposed metal use the same fracture even where it crosses
// between two meshes. The deep cut runs down to dark bronze under a gold lip.
vec3 porcelain(vec3 p, vec3 n, vec3 normalV, vec4 map, Mineral m, float wall) {
    float nearSide=smoothstep(.12,.51,p.z);
    float bottom=1.-smoothstep(-.58,-.36,p.y-.41*p.x);
    // The lower lip rolls over a bright edge before the gold is exposed.
    float shoulder=smoothstep(-.475,-.123,p.x)*(1.-smoothstep(.07,.419,p.x));
    float opening=map.r+.038*m.mottling+.032*m.chips-.022*shoulder*bottom*nearSide;
    float breakage=1.-smoothstep(.115,.28,map.a+.045*m.mottling);
    float cut=1.-smoothstep(.451,.531,opening);
    float lip=exp(-33.*abs(opening-.502));
    float pit=1.-smoothstep(.15,.265,length((p.xy-vec2(-.56,-.09))*vec2(1.,.82)));
    float edge=exp(-abs(opening-.547)*23.);
    vec3 key=normalize(vec3(-.57,.79,.45));
    float fill=clamp(.5+.5*dot(normalV,key),0.,1.);
    float facing=clamp(normalV.z,0.,1.);
    float luster=pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),20.);
    // Broad fill on the rim and a softer bounced light inside the fracture.
    float falloff=1.-smoothstep(.23,.93,length(normalV.xy-vec2(-.032,-.131)));
    float occlusion=1.-smoothstep(.18,.58,length((p.xy-vec2(-.266,-.039))*vec2(1.32,.68)));
    float low=.692+.198*fill+.184*pow(1.-facing,2.)+.035*luster;
    low-=.11*pow(1.-facing,3.);
    low+=.041*(map.b-.56)+.023*m.mottling+.026*m.chips;
    low+=.042*nearSide*(1.-smoothstep(.099,.319,length(p.xy-vec2(-.199,.21))));
    low-=.056*edge+.059*wall+.043*breakage+.011*m.vein;
    low-=.168*falloff+nearSide*(.036*pit+.102*occlusion);
    float undercut=length((p.xy-vec2(-.328,-.522))*vec2(.867,1.91));
    low-=.296*nearSide*(1.-smoothstep(.049,.369,undercut+.043*m.mottling));
    float sideLight=smoothstep(.161,.71,p.x)*smoothstep(-.391,.14,p.y);
    low+=nearSide*(.032*sideLight+.015*smoothstep(.55,.83,p.y));
    vec3 bone=vec3(1.,.989,.977)*low;
    // Gold catches direct light only on freshly broken edges. Long hairline
    // cracks are mostly in shadow, including those crossing a raised piece.
    float strata=field3(p*vec3(101.,36.,86.)+.52*m.mottling);
    float glint=clamp(.409+.205*dot(n,key)+.304*m.mottling+
                       .7*m.chips+.315*(map.a-.45)+.17*luster+.274*strata,0.,1.);
    vec3 gold=mix(vec3(.25,.157,.071),vec3(.94,.776,.483),glint);
    gold+=vec3(.278,.297,.304)*smoothstep(.63,.908,glint);
    float bronze=nearSide*(1.-bottom);
    float channel=smoothstep(-.47,-.286,p.x)*smoothstep(-.511,-.419,p.y);
    float dark=bronze*channel*(1.-smoothstep(.454,.5,opening+.022*m.chips));
    vec3 bronzeFloor=vec3(.223,.194,.153)+.035*map.b+.028*m.mottling+.023*m.chips;
    vec3 metal=mix(gold,bronzeFloor,dark);
    float channelLip=1.-smoothstep(.157,.264,abs(p.x-.581*p.y-.021));
    float mainCut=smoothstep(-.008,.206,p.z)*max(bottom,channelLip);
    metal*=1.-.103*bottom-.179*bottom*(1.-smoothstep(.381,.494,opening));
    vec3 seam=mix(vec3(.317,.302,.295),vec3(.591,.584,.566),clamp(.46+.9*m.chips+.26*strata,0.,1.));
    metal=mix(seam,metal,clamp(mainCut+.69*smoothstep(.12,.47,m.chips+strata-.2),0.,1.));
    float jagged=clamp(lip*(.53+.83*m.chips+.44*m.mottling),0.,1.);
    float amount=max(cut,jagged);
    float chipped=field3(p*vec3(173.,47.,138.)+1.26*m.mottling);
    float gilt=smoothstep(-.031,.29,m.chips+.61*strata+.47*chipped);
    gilt*=exp(-abs(opening-.485+.045*chipped)*18.)*mainCut;
    float fillet=exp(-abs(opening-.474+.042*chipped)*36.)*mainCut;
    metal+=vec3(.156,.124,.067)*fillet;
    float glints=smoothstep(.236,.391,chipped+.436*strata+.213*m.chips);
    metal+=vec3(.179,.273,.17)*glints*mainCut*exp(-27.*abs(opening-.461));
    bone=mix(bone,vec3(.824,.656,.391),gilt*.39);
    bone+=vec3(.93,.79,.45)*.086*gilt;
    float flake=pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(-.56,.721,.412)))),12.);
    float scarp=smoothstep(-.376,-.146,p.y)*smoothstep(.127,.271,p.x+.684*p.y)*channelLip;
    float chips=smoothstep(.081,.372,.84*strata+m.chips+.277*chipped);
    metal+=vec3(.593,.454,.217)*scarp*chips*exp(-27.*abs(opening-.45));
    metal+=vec3(.173,.241,.146)*gilt*(.516+.686*flake);
    // Soft mineral highlights roll into pale gold instead of clipping to white.
    metal/=1.+max(vec3(0.),metal-vec3(.882))*.882;
    metal+=vec3(.042,.036,.016)*mainCut*glints;
    // Taper the dark stroke toward the top where the gold passes into light.
    float upper=nearSide*smoothstep(.365,.653,p.y)*smoothstep(.224,.453,p.x);
    metal=mix(metal,gold*vec3(1.16,1.16,1.253),.88*upper);
    return mix(bone,metal,amount);
}
`;
