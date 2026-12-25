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
`;
