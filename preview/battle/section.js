import * as T from "three";
import { cutWindow, innerRadius } from "./cavity.js";
import { geology } from "./detail.js";
import { illumination } from "./plasma.js";

// A flat cut fixed to the globe. It enters from the upper right and stops
// just short of the center, so the western lip of the front scar survives.
export const sectionNormal = new T.Vector3(0.93, 0.16, 0.24).normalize();
export const sectionStart = 1.06;
export const sectionEnd = 0.04;
// Just outside the highest possible crust. Raised plates are not capped.
export const sectionRadius = 1.045;
export const sectionOffset = (cut) =>
    T.MathUtils.lerp(sectionStart, sectionEnd, cut);

// A separate, face-on sample can change thickness without changing the
// production mesh, its cavity, or any positions on the globe.
export const slicePose = [
    -Math.atan2(sectionNormal.x, sectionNormal.z) * T.MathUtils.RAD2DEG,
    Math.asin(sectionNormal.y) * T.MathUtils.RAD2DEG,
    0,
];
export const modeledWall = Math.round(100 * (1 - innerRadius)) / 2;
export const emptyPercent = (wall) => 100 - 2 * wall;

const glsl = (v) => v.toFixed(6);
const normal = `vec3(${sectionNormal.toArray().map(glsl).join(",")})`;

export const sectionClip = `
uniform float cut;
float sectionOffset(){
    return mix(${glsl(sectionStart)},${glsl(sectionEnd)},cut);
}
bool removed(vec3 localP){
    return cut>0. && dot(localP,${normal})>sectionOffset();
}
// Stop a sight line at the cut so mist never hangs in the missing half.
float sectionPath(vec3 q,vec3 eye,float path){
    float away=dot(eye,${normal});
    if(cut<=0. || away<=0.)return path;
    return clamp((sectionOffset()-dot(q,${normal}))/away,0.,path);
}
`;

const vertexShader =
    sectionClip +
    `
varying vec3 localP;
uniform float sampleBore;
void main(){
    float offset=sampleBore>0. ? 0. : sectionOffset();
    float size=sqrt(max(0.,${glsl(sectionRadius ** 2)}-offset*offset));
    localP=position*size+${normal}*offset;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(localP,1.);
}`;

const boundary = `
vec2 sectionUV(vec3 q){
    return vec2(.5+atan(q.x,q.z)/6.28318530718,.5+asin(clamp(q.y,-1.,1.))/3.14159265359);
}
// Radius of the crust before the front opening is carved out of it.
float sectionHeight(vec3 q){
    vec2 uv=sectionUV(q);
    vec4 rock=crust(uv,q);
    if(rock.w<=0.)return length(rock.xyz);
    float mip=log2(float(textureSize(plates,0).x)/1024.);
    return relief(textureLod(plates,uv,mip),q);
}
// The carved walls shift sideways as they fall. Walk back to the column
// that lands on this point, then compare heights. Negative is open air.
float sectionShaft(vec3 p){
    if(p.z<.1 || p.x<${glsl(cutWindow.west - 0.06)} || p.x>${glsl(
    cutWindow.east + 0.06
)} || p.y<${glsl(cutWindow.south - 0.06)} || p.y>${glsl(
    cutWindow.north + 0.06
)})return 1.;
    vec2 a=p.xy;
    vec4 rock=vec4(0.);
    for(int i=0;i<7;i++){
        a*=min(1.,.9/max(.001,length(a)));
        vec3 q=vec3(a,sqrt(1.-dot(a,a)));
        rock=crust(sectionUV(q),q);
        a+=.6*(p.xy-rock.xy);
    }
    return rock.w>0. ? rock.z-p.z : 1.;
}
`;

// The outer edge, the hollow and the shaft come from the globe's own fields.
// Everything between them is a model. No source shows these layers.
const fragmentShader = `
varying vec3 localP;
uniform float sampleBore;
void main(){
    vec3 p=localP;
    float span=footprint(p);
    float r=length(p);
    // Overlap the faceted lining by less than a pixel.
    float bore=sampleBore>0. ? sampleBore : ${glsl(innerRadius)};
    if(r<bore-.0004)discard;
    vec3 q=p/r;
    float height=sectionHeight(q);
    if(r>height)discard;
    float edge=min(height-r,sectionShaft(p));
    if(edge<0.)discard;

    float inner=max(0.,r-bore);
    float depth=clamp(inner/(height-bore),0.,1.);
    Mineral m=mineral(p,span);

    // Old faults break the shell into blocks that slipped past each other.
    float fault=5.*q.y+2.1*q.z+.9*field3(p*9.)+.35*field3(p*31.);
    float block=floor(fault);
    float border=.5-abs(fract(fault)-.5);
    float crack=1.-smoothstep(.015,.055+8.*span,border);
    float slip=.23*field3(vec3(block*5.3+2.,9.,4.));
    float level=depth+slip+.09*field3(q*7.)+.026*field3(p*29.);

    // Beds follow the curve of the shell. Joints run straight through them.
    float beds=level*21.+.55*field3(p*47.);
    float bed=floor(beds);
    float tone=field3(vec3(bed*3.7,block*1.9,11.));
    float rise=fract(beds);
    float seam=1.-smoothstep(.02,.11+40.*span,min(rise,1.-rise));
    float joints=field3(q*73.+.8*m.mottling);
    float columns=smoothstep(.2,.27,level)*(1.-smoothstep(.5,.58,level));
    float grain=.34*m.mottling+.42*m.chips;

    float shade=.88+.62*tone+.2*rise+grain+joints*(.16+.62*columns);
    shade*=1.-.34*seam;
    shade*=1.-.62*crack;

    // The face turns away from the sun. A soft fill keeps it readable and
    // light from the vault climbs the lower beds.
    vec3 N=normalize(normalMatrix*${normal});
    vec3 slope=.7*m.gradient;
    slope-=N*dot(N,slope);
    vec3 n=normalize(N-slope/(1.+.6*length(slope)));
    float fill=.6+.5*max(0.,dot(n,normalize(vec3(.3,.55,.78))));
    float toward=smoothstep(-.7,.8,dot(q,normalize(vec3(-.22,.2,.15))));
    float glow=exp(-7.5*inner)*(.42+.58*toward);

    float low=smoothstep(.12,.27,level);
    float middle=smoothstep(.49,.6,level);
    float crown=smoothstep(.82,.92,level);
    vec3 rock,line,light;
    if(mode<.5){
        rock=mix(vec3(.29,.235,.185),vec3(.49,.415,.335),low);
        rock=mix(rock,vec3(.7,.635,.55),middle);
        rock=mix(rock,vec3(.88,.845,.785),crown);
        line=vec3(.88,.61,.23);
        light=vec3(.86,.58,.29);
    }else if(mode<1.5){
        rock=mix(vec3(.052,.112,.108),vec3(.15,.157,.17),low);
        rock=mix(rock,vec3(.41,.275,.185),middle);
        rock=mix(rock,vec3(.67,.64,.55),crown);
        line=mix(vec3(.2,.92,.47),vec3(1.,.71,.28),smoothstep(.12,.8,depth));
        light=mix(vec3(.13,.72,.4),vec3(.95,.5,.2),1.-smoothstep(-.4,.12,q.y));
    }else{
        rock=mix(vec3(.047,.077,.12),vec3(.125,.17,.23),low);
        rock=mix(rock,vec3(.27,.335,.41),middle);
        rock=mix(rock,vec3(.55,.61,.67),crown);
        line=vec3(.2,.86,.72);
        light=vec3(.08,.54,.56);
    }
    vec3 color=rock*max(.12,shade)*fill;
    color+=light*glow*(.5+.55*max(0.,shade-.35));

    // Only a few seams carry light, and they break up along their length.
    float vein=seam*smoothstep(.03,.15,tone)*smoothstep(-.08,.14,field3(p*13.));
    color+=line*vein*(.26+.34*glow);
    color+=line*crack*glow*.42;

    // Pixel-sized minimum widths keep both rims clear on a phone.
    float outerRim=exp(-edge/(.0035+span));
    float innerRim=exp(-inner/(.005+span));
    float broken=.62+.38*smoothstep(-.16,.12,field3(p*24.));
    color+=line*(.56*outerRim+.78*innerRim)*broken;
    gl_FragColor=vec4(spill(localP,color),1.);
}`;

// The caller supplies cut and plates in uniforms, and shows the mesh only
// while cut is above zero.
export function sectionFace(uniforms, fields) {
    const geometry = new T.CircleGeometry(1, 96);
    geometry.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 0, 1),
            sectionNormal
        )
    );
    const face = new T.Mesh(
        geometry,
        new T.ShaderMaterial({
            uniforms,
            vertexShader,
            fragmentShader:
                sectionClip +
                fields +
                geology +
                illumination +
                boundary +
                fragmentShader,
        })
    );
    face.name = "Modeled section through the shell";
    // The vertex shader moves and resizes the disc.
    face.frustumCulled = false;
    face.visible = false;
    return face;
}
