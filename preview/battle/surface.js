import { terrain, tileVertex } from "./tiles.js";
import * as T from "three";
import { illumination, flashUniforms } from "./plasma.js";
import { shards, plateShadows } from "./shards.js";
import { lattice, geology, noise } from "./detail.js";
import { nightLights } from "./night.js";
import { prepare, sampling } from "./refinement.js";

// Preserve a single landscape for both finishes. Geometry samples a coarser
// mip than the material so fine mineral inclusions never spike the silhouette.
const fields = `
uniform sampler2D plates;
uniform float mode;
float fault(vec4 p,vec3 q) {
    return mix(min(p.y,p.x),p.y,smoothstep(.1,.5,-q.z));
}
float relief(vec4 p, vec3 q){
    float d=fault(p,q);
    float land=smoothstep(.427,.539,d);
    float lip=exp(-abs(d-.526)*56.);
    float slab=.007+.008*smoothstep(.44,.56,p.b)+.012*(p.b-.5);
    float flex=.012*sin(7.*q.y+4.*q.x)*cos(6.*q.x-2.*q.z)+.006*sin(14.*q.z-3.*q.x);
    float hollow=smoothstep(.34,.66,q.z)*(1.-smoothstep(.74,1.12,
        length((q.xy-vec2(-.54,-.06))/vec2(.222,.302))));
    return .866+.119*land+slab+flex+.006*(p.a-.5)+.011*lip-.052*hollow;
}
float elevation(vec2 uv,vec3 q){
    float mip=log2(float(textureSize(plates,0).x)/1024.);
    return relief(textureLod(plates,uv,mip),q);
}
`;

const vertexShader = fields + tileVertex;

const fragmentShader =
    fields +
    illumination +
    geology +
    sampling +
    `
varying vec2 st;
varying vec3 normalV,worldP,localP;
uniform sampler2D shadowAtlas;
uniform mat3 normalMatrix;

// A stepped retaining wall bends around the west and south of the opening.
// Each bay has a dark recess, bevel, inner rib, and two continuous rails.
vec3 ribbedWall(vec2 q, Mineral m, float span, vec3 base, float face){
    vec2 delta=q-vec2(.068,.258);
    float arc=atan(-delta.y,-delta.x+1.e-6);
    float r=length(delta)+.057*(1.-smoothstep(.19,1.19,arc));
    r+=.006*m.mottling+.004*m.chips+.004*sin(arc*34.);
    float phase=arc*36.+.12*sin(arc*32.)+.05*m.chips;
    float cell=fract(phase);
    float aa=clamp(span*61.,.015,.28);
    float bay=field3(vec3(floor(phase),14.,9.));
    float panel=smoothstep(.09-aa,.09+aa,cell)*(1.-smoothstep(.62-aa,.62+aa,cell));
    float edge=exp(-24.*abs(cell-.195));
    float rail=max(exp(-500.*abs(r-.499)),exp(-517.*abs(r-.577)));
    float cover=smoothstep(.452,.504,r)*(1.-smoothstep(.579,.592,r));
    cover*=smoothstep(-.31,-.053,arc)*(1.-smoothstep(1.426,1.51,arc));
    float gaps=smoothstep(.34,.43,arc)*(1.-smoothstep(.75,.86,arc));
    float divisions=1.-smoothstep(.0005,.0028,abs(r-.564));
    float faceLight=smoothstep(.482,.528,r)*(1.-smoothstep(.554,.575,r));
    float patina=.048+panel*(.053+.044*faceLight)+edge*.16+.115*rail+.063*m.mottling+.062*m.chips;
    float mirror=smoothstep(.017,.39,bay);
    patina+=mirror*(panel*.19+edge*.34)*faceLight+.25*rail*mirror;
    vec3 ribs=vec3(.91,.89,.785)*patina*(1.-.52*divisions);
    return mix(base,ribs,face*cover*(.98-.42*gaps));
}

vec3 interior(vec2 q, Mineral m, float h) {
    float jitter=.034*m.mottling+.026*m.chips;
    float warm=1.-smoothstep(-.118,.416,q.y+.06*sin(q.x*14.)+jitter);
    vec3 floorColor=mix(vec3(.054,.189,.204),vec3(.858,.492,.319),warm);
    float shore=smoothstep(-.411,-.247,q.x+jitter);
    floorColor=mix(vec3(.021,.065,.079),floorColor,shore);
    float channel=exp(-31.*abs(q.x+.169+.059*sin(13.*q.y)+jitter));
    floorColor=mix(floorColor,vec3(.314,.517,.373),.65*channel);
    floorColor=mix(floorColor,vec3(.489,.529,.446),.6*exp(-6.*length(q-vec2(-.218,.216))));
    floorColor*=.755+.358*h+.183*m.mottling+.141*m.chips+.057*m.vein;
    float pool=length((q-vec2(-.268,.161))*vec2(1.23,.94));
    floorColor+=vec3(.994,.941,.62)*exp(-21.*pool)*(.91+.37*m.chips);
    floorColor+=vec3(.31,.218,.132)*exp(-12.*length(q-vec2(.038,-.128)));
    float rim=1.-smoothstep(.013,.086,abs(q.x-.164*q.y-.104+jitter));
    floorColor+=rim*vec3(.15,.054,.027);
    float neck=smoothstep(.374,.613,q.y+jitter);
    return mix(floorColor,vec3(.03,.041,.053)*(.77+.71*h),neck);
}

// Silver shoulders and a dark, oxidized channel on the inferred far side.
vec3 reverseFinish(vec2 q, vec3 N, vec3 n, float h, float land, Mineral m) {
    vec2 xy=vec2(-q.x,q.y);
    float shoulder=smoothstep(.451,.57,xy.y+.12*(h-.5)+.032*m.mottling);
    float gold=shoulder*(1.-smoothstep(-.01,.402,xy.x+.11*(h-.5)));
    vec3 steel=mix(vec3(.259,.325,.48),vec3(.502,.554,.534),smoothstep(-.32,.33,xy.y));
    steel+=vec3(.24,.201,.093)*smoothstep(.63,.85,-xy.x);
    steel=mix(steel,vec3(.769,.693,.554),gold);
    vec3 R=reflect(vec3(0,0,-1),normalize(mix(N,n,.097)));
    float window=pow(max(dot(R,normalize(vec3(-.292,.881,-.35))),0.),26.);
    float sun=pow(max(dot(R,normalize(vec3(-.335,.935,.19))),0.),5.);
    float veins=.074*m.mottling+.093*m.chips;
    steel*=.859+.289*h+veins-.075*(1.-land);
    steel+=vec3(1.,.884,.579)*(.144*sun+.11*gold);
    steel+=vec3(1.,.962,.867)*window*.65;
    float water=smoothstep(-.591,-.418,xy.x+.039*m.mottling)*(1.-smoothstep(-.188,.067,xy.x));
    vec3 bed=mix(vec3(.212,.275,.413),vec3(.162,.426,.469),water);
    bed+=vec3(.12,.289,.211)*exp(-42.*abs(xy.x+.519-.112*xy.y))*water;
    bed*=.939+.089*m.mottling+.127*m.chips+.152*h;
    float arc=abs(xy.x+.70-.28*pow(abs(xy.y-.458),2.));
    float ribs=(1.-smoothstep(.039,.093,arc))*smoothstep(-.018,.108,xy.y)*(1.-smoothstep(.196,.264,xy.y));
    bed+=ribs*vec3(.22,.242,.25)*smoothstep(.06,.52,sin(115.*(xy.y+.27*xy.x)));
    float rim=1.-smoothstep(.021,.19,length((xy-vec2(-.648,.404))*vec2(1.,.334)));
    float inside=smoothstep(-.278,-.226,xy.y)*(1.-smoothstep(.464,.546,xy.y));
    float recess=1.-smoothstep(.36,.526,length((xy-vec2(-.079,.243))*vec2(.828,1.2)));
    land*=1.-max(rim,recess*inside);
    return mix(bed,steel,land);
}

void main(){
    vec4 p=samplePlates(st);
    vec3 N=normalize(normalV);
    vec3 P=normalize(worldP);
    vec2 q=localP.xy;
    float span=footprint(localP);
    Mineral m=mineral(localP,span);
    float d=fault(p,P)+.018*m.mottling+.013*m.chips;
    float h=p.b+.17*m.mottling+.08*m.chips;
    float a=p.a+.16*m.chips;
    float land=smoothstep(.451,.527,d);
    float fracture=1.-smoothstep(.15,.317,a);
    float lip=exp(-abs(d-.51)*53.);
    float bump=.012*land+.0023*p.b+.0018*p.a-.00056*fracture+.8*m.relief;
    vec3 n=rockNormal(N,bump,span);
    vec2 shadowUV=vec2(P.z>0.?.25:.75,.5)+vec2(P.z>0.?q.x:-q.x,q.y)*vec2(.25,.5);
    float contact=texture2D(shadowAtlas,shadowUV).r;
    if(mode<.5){
        vec3 white=porcelain(P,n,N,p,m,1.-land)*(.951+.049*contact);
        gl_FragColor=vec4(spill(P,white),1.);
        return;
    }

    vec3 L=normalize(vec3(-.55,.76,-.02));
    float sun=smoothstep(-.125,.26,dot(N,L));
    float light=clamp(dot(n,L),0.,1.);
    float front=smoothstep(.12,.63,P.z);
    float rear=smoothstep(-.03,.397,-P.z);
    float dry=smoothstep(.26,.57,h);
    float weather=.37*h+.32*a+.095*m.mottling+.108*m.chips+.087*m.vein;
    vec3 rock=mix(vec3(.54,.30,.31),vec3(.77,.66,.455),dry);
    rock=mix(rock,vec3(.109,.35,.201),smoothstep(.493,.66,h));
    rock=mix(rock,vec3(.052,.34,.465),smoothstep(.58,.76,h));
    float frost=smoothstep(.312,.651,abs(P.y)+.22*sin(6.*P.x+P.z*3.)+.21*(h-.5));
    float west=front*smoothstep(.44,.828,-P.x);
    float ocean=1.-smoothstep(.042,.119,abs(P.x+.807-.184*P.y*P.y+.069*(h-.5)));
    float coast=max(ocean,.57*smoothstep(.32,.73,P.y)*smoothstep(.27,.78,h))*front;
    rock=mix(rock,vec3(.038,.606,.695),coast);
    float snow=smoothstep(.316,.632,weather+.195*frost-.125*coast+.052*sin(P.x*23.+P.y*16.));
    rock=mix(rock,vec3(1.,.972,.961),snow);
    rock*=.971+.122*m.mottling+.112*m.chips-.258*fracture;
    vec3 dark=mix(vec3(.059,.056,.069),vec3(.127,.126,.083),smoothstep(.165,.73,h));
    dark+=vec3(.086,.034,.014)*front*exp(-4.*length(q-vec2(.178,.116)));
    float haze=abs(q.y-.139+.027*sin(q.x*6.1)+.008*m.mottling);
    dark+=vec3(.032,.083,.012)*front*exp(-68.*haze)*smoothstep(.36,.54,h);
    dark*=.668+.562*smoothstep(-.455,.264,P.y);
    vec3 color=mix(dark,rock*(.769+.328*light),sun)*(.98+.098*m.chips);
    float spec=pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),38.);
    color+=vec3(1.,.93,.82)*(.25+.39*coast)*spec*sun;
    color*=1.-.47*lip;

    // Use the actual projected position of the recessed mesh for the throat
    // and the rib band, so its walls cannot drift through the covering pieces.
    float throat=smoothstep(.547,.784,q.y);
    float shade=1.-smoothstep(.442,.519,p.g+.016*m.mottling);
    float cavity=max(shade,(1.-land)*.86)*front;
    float bowl=1.-smoothstep(.421,.551,length(q-vec2(.068,.258)));
    vec3 inner=interior(q,m,h);
    vec3 pit=mix(vec3(.026,.041,.05)*(.8+.51*h),inner,bowl);
    pit*=1.-.54*smoothstep(.14,.37,P.x+.15*P.y);
    color=mix(color,pit,cavity);
    // The two dark channels continue upward between the bright slopes.
    float hook=1.-smoothstep(.018,.047,abs(q.x+.204-.278*smoothstep(.58,.85,q.y)+.014*m.mottling));
    hook*=smoothstep(.523,.651,q.y)*(1.-smoothstep(.86,.913,q.y));
    color=mix(color,vec3(.024,.053,.063)*(.78+.431*h),front*max(hook,throat*shade));
    float gulf=abs(q.x+.689+.049*sin(8.*q.y)+.016*m.mottling);
    float nightBay=1.-smoothstep(.075,.159,length((q-vec2(-.669,-.332))*vec2(.887,.724)));
    float crevice=1.-smoothstep(.054,.105,gulf);
    color=mix(color,vec3(.027,.057,.065)*(.86+.48*h),front*max(nightBay,crevice*(1.-smoothstep(.22,.558,q.y))));
    color+=front*vec3(.012,.129,.082)*exp(-39.*abs(q.x+.91))*sun;
    color=ribbedWall(q,m,span,color,front);
    color*=1.-.273*exp(-42.*abs(d-.491));
    color*=.487+.513*contact;
    float ember=1.-smoothstep(.013,.059,abs(q.x-.096-.189*q.y+.009*m.mottling));
    ember*=1.-smoothstep(.087,.143,abs(q.y+.085));
    color+=front*ember*vec3(.176,.101,.062)*(.876+.49*m.chips);
    float deep=smoothstep(.034,.12,-P.y)*smoothstep(.084,.36,P.x);
    color*=1.-.16*deep;
    color=mix(color,reverseFinish(q,N,n,h,smoothstep(.435,.51,p.g+.026*m.mottling),m)*(.76+.24*contact),rear);
    float rim=pow(1.-clamp(N.z,0.,1.),4.);
    color+=vec3(.038,.68,.94)*rim*(.027+sun*.61)*(1.-rear)*smoothstep(-.14,.41,normalMatrix[2].z);
    color+=west*vec3(.024,.134,.086)*sun;
    gl_FragColor=vec4(spill(P,color),1.);
}`;

// The cloud deck has a slightly higher radius than the crust. Wind is fixed
// to the globe, so a pan reveals parallax without a texture sliding in screen space.
function atmosphere(uniforms) {
    const air = new T.Mesh(
        new T.SphereGeometry(1.047, 192, 112),
        new T.ShaderMaterial({
            uniforms,
            transparent: true,
            depthWrite: false,
            vertexShader: `
              varying vec3 N, P;
              varying float back;
              void main(){
                P=normal;
                N=normalMatrix*normal;
                back=smoothstep(-.24,.91,-normalMatrix[2].z);
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
              }`,
            fragmentShader:
                noise +
                `
              uniform float mode;
              varying vec3 N,P;
              varying float back;
              void main(){
                vec3 p=normalize(P),n=normalize(N);
                float span=footprint(p);
                if(mode<.5 || back>.995)discard;
                float sun=smoothstep(-.058,.39,dot(n,normalize(vec3(-.625,.73,.019))));
                float layer=field3(p*7.3+15.);
                float jet=field3(p*11.2-13.);
                vec3 v=vec3(10.*p.x+layer,27.*p.y+2.6*jet,14.*p.z-1.3*layer);
                float wind=0.,weight=1.;
                for(int i=0;i<8;i++){
                    if(span>.043)break;
                    float band=field3(v);
                    wind+=weight*band*(1.-smoothstep(.016,.043,span));
                    v=basis*v*2.12+.67*band;
                    weight*=.72;
                    span*=2.12;
                }
                float weather=wind+.442*layer+.319*jet;
                float gap=1.-smoothstep(.115,.31,length((p.xy-vec2(-.251,.383))*vec2(1.,.327)));
                gap=max(gap,1.-smoothstep(.096,.241,length(p.xy-vec2(-.043,.825))));
                float cloud=smoothstep(.059,.462,weather+.117*abs(p.y));
                cloud*=sun*smoothstep(.095,.389,n.z)*.665*(1.-.993*gap*smoothstep(.2,.5,p.z));
                float limb=abs(n.z-.291);
                float glow=(.713*exp(-limb*35.)+.14*exp(-limb*7.))*sun;
                vec3 plasma=mix(vec3(.024,.734,.418),vec3(.018,.88,1.),smoothstep(-.29,.29,n.y));
                vec3 vapor=vec3(.997,.979,.976)*(.927+.145*wind);
                float alpha=cloud+glow*(1.-cloud);
                vec3 sky=mix(vapor,plasma,glow/max(.00001,alpha));
                gl_FragColor=vec4(sky,alpha*(1.-back));
              }`,
        })
    );
    air.renderOrder = 2;
    return air;
}

export function surface(plates, uniforms) {
    if (!uniforms.flash) Object.assign(uniforms, flashUniforms(T));
    prepare(plates);
    const shared = {
        fine: { value: plates },
        refinement: { value: 0 },
        ...uniforms,
        volume: { value: lattice() },
    };
    const mesh = terrain(
        new T.ShaderMaterial({
            uniforms: {
                shadowAtlas: { value: plateShadows() },
                plates: { value: plates },
                ...shared,
            },
            vertexShader,
            fragmentShader,
        })
    );
    mesh.add(
        shards(plates, shared),
        nightLights(plates, shared, fields),
        atmosphere(shared)
    );
    return mesh;
}
