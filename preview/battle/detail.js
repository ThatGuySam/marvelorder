import * as T from "three";

// A single 256 KiB lattice is shared by the crust, raised pieces and weather.
// Hardware trilinear interpolation gives continuous 3D noise on every face.
export function lattice() {
    let seed = 3722191;
    const values = new Uint8Array(64 ** 3);
    for (let i = 0; i < values.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        values[i] = seed >>> 24;
    }
    const volume = new T.Data3DTexture(values, 64, 64, 64);
    volume.format = T.RedFormat;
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
struct Mineral {
    float relief;
    float mottling;
    float vein;
    float chips;
};

// Only visible fragments pay for more octaves. Fade each one between roughly
// four and two pixels per cell, including on grazing slopes and at the poles.
Mineral mineral(vec3 p, float span) {
    vec3 warp=vec3(field3(p*7.3),field3(p*9.1+24.),field3(p*8.4-11.));
    vec3 q=basis*(p+.044*warp)*53.;
    float depth=0., tint=0., fractures=0., grit=0.;
    float weight=1., pitch=1./53.;
    float fold=0.;
    for(int i=0;i<9;i++){
        float width=span/pitch;
        if(width>.61)break;
        float keep=1.-smoothstep(.24,.61,width);
        float n=field3(q+fold);
        float crest=1.-smoothstep(.0,.295,abs(n));
        float line=1.-smoothstep(.008,.032+width*.29,abs(n-.086));
        float chips=crest-.54+.64*n;
        depth+=keep*pitch*(chips*.075+n*.119);
        tint+=weight*keep*(n+.29*chips);
        fractures=max(fractures,weight*keep*line);
        grit+=keep*chips*.22;
        fold=n*.72;
        q=basis*q*2.13+vec3(11.4,25.3,3.7);
        weight*=.69;
        pitch/=2.13;
    }
    return Mineral(depth,tint,fractures,grit);
}

vec3 rockNormal(vec3 n, float height, float span) {
    vec3 slope=vec3(dFdx(height),dFdy(height),0.)/span;
    slope-=n*dot(n,slope);
    return normalize(n-slope/(1.+.6*length(slope)));
}

// Marble and exposed metal use the same fracture even where it crosses
// between two meshes. The deep cut runs down to dark bronze under a gold lip.
vec3 porcelain(vec3 p, vec3 n, vec3 normalV, vec4 map, Mineral m, float wall) {
    float nearSide=smoothstep(.12,.51,p.z);
    float bottom=1.-smoothstep(-.58,-.36,p.y-.41*p.x);
    float opening=map.r + .023*m.mottling + .032*m.chips;
    float breakage=1.-smoothstep(.115,.28,map.a+.045*m.mottling);
    float cut=1.-smoothstep(.48,.531,opening);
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
    float low=.723+.184*fill+.105*pow(1.-facing,2.)+.035*luster;
    low+=.052*(map.b-.56)+.033*m.mottling+.033*m.chips;
    low-=.12*edge+.037*wall+.117*breakage+.011*m.vein;
    low-=.086*falloff+nearSide*(.064*pit+.101*occlusion);
    vec3 bone=vec3(1.,.994,.99)*low;
    // Gold catches direct light only on freshly broken edges. Long hairline
    // cracks are mostly in shadow, including those crossing a raised piece.
    float strata=field3(p*vec3(101.,36.,86.)+.52*m.mottling);
    float glint=clamp(.37+.18*dot(n,key)+.37*m.mottling+
                       .84*m.chips+.35*(map.a-.45)+.31*luster+.32*strata,0.,1.);
    vec3 gold=mix(vec3(.25,.157,.071),vec3(.94,.776,.483),glint);
    gold+=vec3(.41,.472,.484)*smoothstep(.57,.848,glint);
    float bronze=nearSide*(1.-bottom);
    float channel=smoothstep(-.47,-.276,p.x)*smoothstep(-.505,-.388,p.y);
    float dark=bronze*channel*(1.-smoothstep(.435,.492,opening+.031*m.chips));
    vec3 bronzeFloor=vec3(.248,.208,.173)+.048*map.b+.037*m.mottling+.026*m.chips;
    vec3 metal=mix(gold,bronzeFloor,dark);
    float mainCut=nearSide*max(bottom,smoothstep(-.014,.13,p.x-.65*p.y+.198));
    vec3 seam=mix(vec3(.223,.211,.207),vec3(.568,.538,.505),clamp(.46+.9*m.chips+.26*strata,0.,1.));
    metal=mix(seam,metal,clamp(mainCut+.69*smoothstep(.12,.47,m.chips+strata-.2),0.,1.));
    float jagged=clamp(lip*(.53+.83*m.chips+.44*m.mottling),0.,1.);
    float amount=max(cut,jagged);
    float gilt=smoothstep(.125,.303,m.chips+.51*strata)*exp(-abs(opening-.524)*24.)*mainCut;
    bone+=vec3(.93,.79,.45)*.33*gilt;
    metal+=vec3(.64,.543,.358)*gilt;
    return mix(bone,metal,amount);
}
`;
