import { excavation, inside } from "./cavity.js";
import { terrain, tileVertex } from "./tiles.js";
import * as T from "three";
import { illumination, flashUniforms } from "./plasma.js";
import { shards, plateShadows } from "./shards.js";
import { lattice, geology, noise, sunDirection } from "./detail.js";
import { beacons, lightField, nightLights } from "./night.js";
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
${excavation}
vec4 crust(vec2 uv,vec3 q){
    float mip=log2(float(textureSize(plates,0).x)/1024.);
    // Converge to a single elevation at each pole. Narrow triangles near
    // the axis amplify even a small difference between adjacent longitudes.
    float height=relief(textureLod(plates,uv,mip),q);
    float cap=1.+.009*sin(16.*q.x+7.*q.z)*cos(18.*q.z);
    vec4 cavity=recess(q,uv,mip);
    vec3 point=q*mix(height,cap,smoothstep(.967,.991,abs(q.y)));
    return vec4(point.xy+cavity.xy,point.z-cavity.z,cavity.w);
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
varying float innerDepth;
${inside}
varying vec3 normalV,worldP,localP,hillside;
uniform sampler2D shadowAtlas;
uniform sampler2D emission;

// A stepped retaining wall bends around the west and south of the opening.
// Each bay has a dark recess, bevel, inner rib, and two continuous rails.
vec3 ribbedWall(vec2 q, Mineral m, float span, vec3 base, float face){
    vec2 delta=q-vec2(.068,.258);
    float arc=atan(-delta.y,-delta.x+1.e-6);
    if(arc<-.31||arc>1.51||face<=0.||abs(length(delta)-.526)>.136)return base;
    float r=length(delta)+.048*(1.-smoothstep(.19,1.19,arc));
    r+=.006*m.mottling+.004*m.chips+.004*sin(arc*34.);
    float phase=arc*31.+.226*sin(arc*21.)+.08*m.chips;
    phase+=(r-.54)*7.*sin(arc*7.);
    float cell=fract(phase);
    float aa=clamp(span*61.,.015,.28);
    float bay=field3(vec3(floor(phase),14.,9.));
    float panel=smoothstep(.09-aa,.09+aa,cell)*(1.-smoothstep(.62-aa,.62+aa,cell));
    float edge=exp(-24.*abs(cell-.195));
    float rail=max(exp(-500.*abs(r-.499)),exp(-517.*abs(r-.577)));
    float cover=smoothstep(.459,.508,r)*(1.-smoothstep(.568,.598,r));
    cover*=smoothstep(-.31,-.053,arc)*(1.-smoothstep(1.426,1.51,arc));
    float gaps=smoothstep(.34,.43,arc)*(1.-smoothstep(.75,.86,arc));
    float divisions=1.-smoothstep(.0005,.0028,abs(r-.564));
    float faceLight=smoothstep(.482,.528,r)*(1.-smoothstep(.554,.575,r));
    float patina=.083+panel*(.068+.065*faceLight)+edge*.21+.192*rail+.064*m.mottling+.091*m.chips;
    float mirror=smoothstep(.074,.341,bay);
    patina+=mirror*(panel*.19+edge*.34)*faceLight+.25*rail*mirror;
    float breakLine=smoothstep(.196,.271,cell)*(1.-smoothstep(.413,.526,cell));
    float etch=cos(1391.*r+9.*bay+1.5*m.chips)*(1.-smoothstep(.0009,.0026,span));
    patina+=breakLine*faceLight*(.101*etch-.052);
    patina*=.827+.189*m.mottling+.36*field3(vec3(phase*.86,r*17.,7.89));
    patina+=.036;
    vec3 ribs=vec3(.909,.886,.808)*patina*(1.-.47*divisions);
    ribs+=vec3(.281,.187,.113)*mirror*rail;
    float rock=field3(vec3(q*36.,7.1)+.693*m.chips);
    float shift=.064*m.mottling+.08*rock;
    float split=smoothstep(.232,.412,arc+shift)*(1.-smoothstep(.681,.916,arc+shift));
    vec3 broken=vec3(.056,.071,.058)*(.924+.381*rock+.671*m.mottling);
    broken+=vec3(.383,.328,.246)*smoothstep(.198,.539,rock+.324*m.chips)*(.482+gaps);
    float joint=abs(r-.521-.012*rock-.021*m.mottling);
    broken*=1.-.749*exp(-103.*joint);
    broken+=vec3(.264,.231,.184)*exp(-191.*abs(joint-.018))*(.436+rock);
    ribs=mix(ribs,broken,.357*split);
    return mix(base,ribs,face*cover*(.98-.093*gaps));
}

vec3 interior(vec2 q, Mineral m, float h) {
    float jitter=.034*m.mottling+.026*m.chips;
    float warm=1.-smoothstep(-.132,.416,q.y+.06*sin(q.x*14.)+jitter);
    vec3 floorColor=mix(vec3(.049,.185,.201),vec3(.833,.493,.341),warm);
    float shore=smoothstep(-.411,-.247,q.x+jitter);
    floorColor=mix(vec3(.021,.065,.079),floorColor,shore);
    float channel=exp(-31.*abs(q.x+.169+.059*sin(13.*q.y)+jitter));
    floorColor=mix(floorColor,vec3(.314,.517,.373),.65*channel);
    floorColor=mix(floorColor,vec3(.489,.529,.446),.6*exp(-6.*length(q-vec2(-.218,.216))));
    floorColor*=.77+.358*h+.183*m.mottling+.141*m.chips+.057*m.vein;
    float cut=length((q-vec2(.052,.274))*vec2(1.035,.919))+.031*m.mottling;
    float relief=field3(vec3(q*vec2(98.,145.),cut*112.)+.73*m.mottling);
    float ledge=smoothstep(.262,.485,cut+.011*relief);
    floorColor*=.941+.091*m.chips+ledge*(.457*relief+.32*m.chips-.187);
    float folds=field3(vec3(cut*162.,q.xy*vec2(43.,36.))+.528*m.mottling);
    float strata=smoothstep(.15,.446,folds+.458*relief+.132*m.chips);
    floorColor*=.967+.236*folds+.111*m.chips;
    floorColor+=vec3(.386,.382,.267)*strata*ledge;
    floorColor+=vec3(.063,.038,.021);
    floorColor+=vec3(.219,.201,.177)*smoothstep(.156,.447,m.chips+.504*relief)*ledge;
    float pool=length((q-vec2(-.268,.161))*vec2(1.23,.94));
    floorColor+=vec3(1.,.854,.489)*exp(-18.*pool)*(.685+.67*m.chips+.571*folds);
    floorColor+=vec3(.183,.136,.07)*exp(-9.*length(q-vec2(.024,-.128)));
    float rim=1.-smoothstep(.013,.086,abs(q.x-.164*q.y-.104+jitter));
    floorColor+=rim*vec3(.15,.054,.027);
    float neck=smoothstep(.374,.67,q.y+jitter);
    return mix(floorColor,vec3(.03,.041,.053)*(.77+.71*h),neck);
}

// Silver shoulders and a dark, oxidized channel on the inferred far side.
vec3 reverseFinish(vec2 q, vec3 N, vec3 n, float h, float land, Mineral m) {
    vec2 xy=vec2(-q.x,q.y);
    float shoulder=smoothstep(.451,.57,xy.y+.12*(h-.5)+.032*m.mottling);
    float gold=shoulder*(1.-smoothstep(-.01,.57,xy.x+.11*(h-.5)));
    vec3 steel=mix(vec3(.259,.325,.48),vec3(.502,.554,.534),smoothstep(-.32,.33,xy.y));
    steel+=vec3(.24,.201,.093)*smoothstep(.63,.85,-xy.x);
    steel=mix(steel,vec3(.769,.693,.554),gold);
    vec3 R=reflect(vec3(0,0,-1),normalize(mix(N,n,.097)));
    float window=pow(max(dot(R,normalize(vec3(-.208,.899,-.389))),0.),26.);
    float sun=pow(max(dot(R,normalize(vec3(-.335,.935,.19))),0.),5.);
    float veins=.074*m.mottling+.093*m.chips;
    steel*=.773+.289*h+veins-.075*(1.-land);
    steel+=vec3(1.,.884,.579)*(.071*sun+.11*gold);
    // Long, uneven reflection along the curved shoulder.
    float key=pow(max(0.,dot(R,normalize(vec3(-.172,.868,-.465)))),13.);
    steel+=vec3(1.,.998,.97)*(.412*window+.159*key);
    // Folded bands in the gilded crown. Sharpen one lip and darken its return.
    float fold=field3(vec3(xy*vec2(9.,7.),1.74))+.114*m.mottling;
    float crown=xy.y+.076*fold+.017*m.chips+.023*sin(xy.x*8.)+.023*m.mottling;
    float upper=crown+.021*sin(xy.x*15.+.373)+.037*fold;
    float groove=min(abs(upper-.602),min(abs(crown-.656),abs(upper-.924)));
    groove+=.008*(1.-smoothstep(.169,.356,abs(fold)));
    float strata=smoothstep(.38,.58,xy.y)*(1.-smoothstep(.094,.422,xy.x));
    float inner=exp(-82.*groove), edge=exp(-165.*abs(groove-.021));
    steel*=1.-strata*(.689*inner+.05);
    steel+=vec3(.492,.444,.342)*edge*strata*(.794+1.39*m.chips);
    float water=smoothstep(-.591,-.418,xy.x+.039*m.mottling)*(1.-smoothstep(-.188,.067,xy.x));
    vec3 bed=mix(vec3(.199,.251,.38),vec3(.153,.398,.419),water);
    float beam=exp(-29.*abs(xy.x+.49-.21*xy.y+.019*m.mottling));
    bed+=vec3(.125,.19,.186)*beam;
    float deep=smoothstep(-.651,-.435,xy.x)*(1.-smoothstep(-.306,.107,xy.x));
    bed+=vec3(.046,.073,.082)*deep*exp(-19.*abs(xy.y+.079+.107*xy.x))*(.773+.573*m.chips);
    bed*=1.058+.089*m.mottling+.127*m.chips+.152*h;
    float glint=field3(vec3(xy*vec2(148.,231.),17.39)+.425*m.mottling);
    vec2 slit=xy-vec2(.304,.366);
    float shines=1.-smoothstep(.063,.188,length(slit));
    float spark=field3(vec3(xy*vec2(36.,45.),16.35)+.28*m.mottling);
    glint=.566*glint+.638*spark;
    bed+=vec3(.179,.183,.121)*shines*(.708+2.07*glint);
    bed+=vec3(.687,.698,.643)*shines*smoothstep(.154,.387,glint);
    float arc=abs(xy.x+.70-.28*pow(abs(xy.y-.458),2.));
    float ribs=(1.-smoothstep(.039,.093,arc))*smoothstep(-.018,.108,xy.y)*(1.-smoothstep(.196,.264,xy.y));
    float stepY=xy.y+.318*xy.x+.011*m.mottling;
    float bar=sin(108.*stepY);
    bed+=ribs*(vec3(.301,.31,.319)*smoothstep(.06,.52,bar)-.087);
    bed+=ribs*vec3(.122,.157,.187)*exp(-11.*abs(bar-.83));
    float rim=1.-smoothstep(.021,.265,length((xy-vec2(-.648,.404))*vec2(1.,.334)));
    float inside=smoothstep(-.278,-.226,xy.y)*(1.-smoothstep(.464,.546,xy.y));
    float recess=1.-smoothstep(.36,.631,length((xy-vec2(-.079,.243))*vec2(.828,1.2)));
    land*=1.-max(rim,recess*inside);
    // Expose a sharp lip on the hooked channel, with an occluded blue well.
    float edgeX=xy.x+.812-.425*pow(abs(xy.y-.412),2.)+.026*m.mottling+.031*fold;
    float thin=smoothstep(-.08,.169,xy.y)*(1.-smoothstep(.691,.846,xy.y));
    float contour=1.-smoothstep(.002,.02,abs(edgeX));
    land=mix(land,1.-smoothstep(-.021,.018,edgeX),thin*(1.-smoothstep(.057,.189,edgeX)));
    float chisel=field3(vec3(xy.x*31.,xy.y*209.,17.)+.62*m.mottling);
    steel+=vec3(.56,.497,.223)*thin*contour*(.781+.78*chisel);
    float joint=xy.y+.191+.053*xy.x+.062*fold;
    float section=smoothstep(-.479,-.407,xy.x)*(1.-smoothstep(.092,.353,xy.x));
    float box=1.-smoothstep(.003,.037,abs(joint));
    steel*=1.-.41*box*section;
    steel+=vec3(.286,.251,.184)*exp(-165.*abs(joint-.029))*section;
    // Light catches the cut edge and fades rapidly in the well.
    float rimLit=1.-smoothstep(.004,.076,abs(edgeX));
    float tabs=smoothstep(.24,.448,chisel+.152*m.chips);
    steel+=vec3(.435,.413,.282)*rimLit*thin*(.623+tabs*1.188);
    bed+=vec3(.762,.777,.431)*rimLit*thin*tabs;
    float sill=abs(xy.y+.166+.097*xy.x+.047*fold);
    float horizontal=smoothstep(-.589,-.383,xy.x)*(1.-smoothstep(-.249,-.004,xy.x));
    bed*=1.-.278*smoothstep(-.031,.112,-xy.y)*horizontal;
    bed+=vec3(.302,.259,.213)*exp(-173.*sill)*horizontal;
    float backlight=exp(-46.*abs(xy.x+.412+.828*xy.y+.056*fold))*horizontal;
    bed+=vec3(.049,.128,.089)*backlight;
    // The reflected light in the blue channel is broken up by the floor.
    float patina=field3(vec3(xy*vec2(24.,71.),2.73)+.479*m.mottling);
    bed+=vec3(.016,.086,.025)*water*(.269+1.25*patina);
    bed*=1.+.245*water*patina;
    bed*=1.-.27*exp(-39.*abs(xy.x+.391+.266*xy.y+.052*fold))*water;
    // Saw-cut bevels innerDepth into the dark recesses beside the turquoise lamps.
    float teeth=sin(154.*xy.y+.83*chisel+.74*m.mottling);
    float inset=exp(-17.*abs(edgeX-.111-.03*fold))*thin;
    bed*=1.-.274*inset;
    bed+=vec3(.059,.076,.069)*smoothstep(.574,.703,-xy.x)*thin;
    float breaks=smoothstep(.077,.385,fold+.241*chisel+.328*glint);
    bed+=vec3(.167,.185,.193)*inset*smoothstep(.781,.96,teeth)*(.12+.88*breaks);
    float slotX=xy.x+.461+.144*(xy.y+.182)+.011*fold;
    float base=smoothstep(-.516,-.427,xy.y)*(1.-smoothstep(-.168,-.122,xy.y));
    float side=abs(slotX-.531);
    float wall=min(abs(slotX),side);
    // Warm metal gives way to cooler blue plating beneath the shoulder.
    steel+=base*vec3(-.026,-.024,.04);
    steel+=vec3(.119,.101,.081)*section*base*exp(-47.*abs(slotX+.057));
    steel*=1.-.463*base*exp(-76.*wall);
    steel+=vec3(.341,.322,.225)*base*exp(-173.*abs(wall-.019));
    // Duller, deeply patinated undersides. Use the shape of the underlying
    // field to extend the recesses into the parts outside the tabletop crop.
    float underside=1.-smoothstep(-.591,-.283,xy.y+.034*fold);
    float lip=exp(-11.*abs(land-.48));
    float ridge=clamp(dot(n-N,normalize(vec3(.42,.68,.26))),-.5,.6);
    float scale=.782+.416*h+.345*ridge+.114*m.chips+.099*fold;
    vec3 dusk=mix(bed*vec3(.72,.84,.886),steel*.86,land)*scale;
    dusk+=vec3(.29,.281,.202)*lip*(.811+.793*ridge);
    dusk+=vec3(.036,.057,.056)*m.vein*smoothstep(.1,.517,fold);
    return mix(mix(bed,steel,land),dusk,underside);
}

void main(){
    vec4 p=samplePlates(st);
    vec3 N=normalize(normalV);
    vec3 P=normalize(worldP);
    vec2 q=localP.xy;
    float capWeight=smoothstep(.967,.991,abs(P.y));
    // Continue the stone in 3D across the point where longitude is undefined.
    vec3 stone=mix(localP,P,capWeight);
    float span=footprint(stone);
    Mineral m=mineral(stone,span);
    if(capWeight>0.){
        vec4 cap=vec4(.636,.614,.52+.39*field3(P*13.),.51+.33*field3(P*29.));
        p=mix(p,cap,capWeight);
    }
    float d=fault(p,P)+.018*m.mottling+.013*m.chips;
    float h=p.b+.17*m.mottling+.08*m.chips;
    float a=p.a+.16*m.chips;
    float land=smoothstep(.451,.527,d);
    float fracture=1.-smoothstep(.15,.317,a);
    float lip=exp(-abs(d-.51)*53.);
    vec3 slope=hillside+.81*m.gradient;
    slope-=N*dot(N,slope);
    vec3 n=normalize(N-slope/(1.+.6*length(slope)));
    vec2 shadowUV=vec2(P.z>0.?.25:.75,.5)+vec2(P.z>0.?q.x:-q.x,q.y)*vec2(.25,.5);
    float contact=texture2D(shadowAtlas,shadowUV).r;
    if(mode<.5){
        vec3 white=porcelain(P,n,N,p,m,1.-land)*(.951+.049*contact);
        if(innerDepth>.001) white=innerWall(white,localP,p,m,span,innerDepth);
        gl_FragColor=vec4(spill(normalize(localP),white),1.);
        return;
    }

    vec3 L=${sunDirection};
    float sun=smoothstep(-.125,.26,dot(N,L));
    float light=clamp(dot(n,L),0.,1.);
    float front=smoothstep(.12,.63,P.z);
    float rear=smoothstep(-.012,.396,-P.z+.031*m.mottling);
    if(rear>=1.){
        vec3 metal=reverseFinish(q,N,n,h,smoothstep(.401,.517,p.g+.026*m.mottling),m);
        gl_FragColor=vec4(spill(P,metal*(.632+.368*contact)),1.);
        return;
    }
    float dry=smoothstep(.26,.57,h);
    float weather=.37*h+.32*a+.095*m.mottling+.108*m.chips+.087*m.vein;
    vec3 rock=mix(vec3(.54,.30,.31),vec3(.77,.66,.455),dry);
    rock=mix(rock,vec3(.109,.35,.201),smoothstep(.493,.66,h));
    rock=mix(rock,vec3(.052,.34,.465),smoothstep(.58,.76,h));
    float frost=smoothstep(.312,.651,abs(P.y)+.22*sin(6.*P.x+P.z*3.)+.21*(h-.5));
    float west=front*smoothstep(.44,.828,-P.x);
    float ocean=1.-smoothstep(.042,.119,abs(P.x+.807-.242*P.y*P.y+.069*(h-.5)));
    float coast=max(ocean,.57*smoothstep(.32,.73,P.y)*smoothstep(.27,.78,h))*front;
    float ice=front*smoothstep(.131,.323,P.x)*smoothstep(.493,.85,P.y+.114*m.mottling);
    coast=max(coast,.721*ice);
    rock=mix(rock,vec3(.038,.606,.695),coast);
    float snow=smoothstep(.316,.632,weather+.352*frost-.099*coast+.052*sin(P.x*23.+P.y*16.));
    rock=mix(rock,vec3(1.,.986,.973),snow);
    rock*=.971+.108*m.mottling+.095*m.chips-.216*fracture;
    rock+=vec3(.092,.147,.163)*ice;
    float north=smoothstep(.542,.849,P.y)*smoothstep(.02,.36,-P.x)*front;
    if(P.y>.44 && front>0.){
        // Wind shears the high cloud tops into narrow sweeps over blue ice.
        float side=smoothstep(-.08,.26,q.x);
        float sweep=q.y-.093*cos(q.x*8.+.461)+.027*m.mottling;
        vec3 ribbon=vec3(P.x*17.,119.*sweep,37.*P.z);
        float jet=field3(ribbon+.42*m.mottling);
        float line=field3(ribbon*3.16+.499*jet);
        float bands=jet+.73*line*(1.-smoothstep(.0009,.0032,span));
        float frostLine=smoothstep(-.093,.26,bands+.31*m.chips);
        float bank=smoothstep(.44,.74,P.y)*(1.-smoothstep(.828,.954,P.y));
        vec3 sheet=mix(vec3(.167,.478,.571),vec3(1.,.993,.978),frostLine);
        sheet+=mix(vec3(.132,.038,.018),vec3(.01,.096,.127),side);
        rock=mix(rock,sheet,front*bank*(.443+.183*side));
        // The high ice curls around the open water under the polar fronts.
        vec2 vortex=q-vec2(-.317,.739);
        vortex=vec2(.548*vortex.x,1.176*vortex.y-.17*vortex.x);
        float pool=length(vortex);
        float ring=pool+.014*m.mottling+.014*jet;
        float drift=atan(vortex.y,vortex.x+.00001);
        float frontLine=sin(104.*ring+2.*drift+2.271*jet)*smoothstep(.008,.053,pool);
        float spray=field3(vec3(ring*164.,9.*P.x,17.*P.y)+.528*jet);
        float edge=field3(vec3(ring*412.,23.*P.x,43.*P.y)+.449*spray);
        edge*=1.-smoothstep(.00061,.0021,span);
        float shelf=smoothstep(-.319,.286,.048*frontLine+.77*spray+.649*edge+.714*bands);
        float polar=1.-smoothstep(.085,.223,ring);
        vec3 pack=mix(vec3(.021,.329,.482),vec3(.978,.969,.966),shelf);
        float fan=smoothstep(.643,.854,q.y);
        pack+=vec3(.313,.108,.024)*fan;
        rock=mix(rock,pack,polar*front);
    }
    // The pale crown fades towards rose at the top and icy blue to the east.
    rock+=vec3(.151,.091,.049)*north;
    float eastIce=smoothstep(.167,.343,P.x)*smoothstep(.541,.784,P.y)*front;
    rock+=vec3(.156,.173,.178)*eastIce;
    vec3 dark=mix(vec3(.088,.056,.066),vec3(.093,.119,.086),smoothstep(.165,.73,h));
    dark+=vec3(.086,.034,.014)*front*exp(-4.*length(q-vec2(.178,.116)));
    float haze=abs(q.y-.139+.027*sin(q.x*6.1)+.008*m.mottling);
    dark+=vec3(.032,.083,.012)*front*exp(-68.*haze)*smoothstep(.36,.54,h);
    // Subtle traces of an aged impact basin around the main group of lights.
    vec2 circle=(q-vec2(.742,-.041))*vec2(1.12,.979);
    float range=length(circle)+.014*m.mottling+.009*m.chips;
    float dent=1.-smoothstep(.138,.221,range);
    float catchLight=exp(-83.*abs(range-.205))*(.892+.832*m.chips);
    dark+=front*vec3(.023,.024,.011)*(1.-smoothstep(.095,.334,range));
    dark*=1.-.176*front*dent;
    dark+=front*vec3(.013,.031,.013)*catchLight;
    dark*=.593+.562*smoothstep(-.455,.264,P.y);
    // Low-angle light separates the ridges even on the unlit hemisphere.
    // Restrict the finest facets to patches that are large enough to resolve.
    vec2 glow=textureLod(emission,st,0.).rg;
    float close=1.-smoothstep(.000739,.00275,span);
    float hill=clamp(dot(n-N,normalize(vec3(.526,.746,.396))),-.528,.592);
    float ridge=clamp(.384+1.11*hill+.714*m.chips+.503*m.mottling,0.,1.);
    float trough=1.-smoothstep(-.181,.041,hill+.141*m.chips);
    dark=mix(dark,dark*vec3(.847,.877,.918)+vec3(.001,.009,.021),.747*close);
    dark*=1.+(.36+.69*close)*(.71*hill-.201*trough+.164*m.chips);
    dark+=close*vec3(.077,.085,.096)*ridge*ridge*(.62+.42*m.vein);
    vec3 city=vec3(.194,.089,.031)*glow.g+vec3(.213,.051,.023)*glow.r;
    dark+=city*(.435+.565*close)*(.288+ridge+.281*m.vein);
    if(close>0. && sun<1.){
        // The coarse folds guide smaller erosion channels. A narrow, cool
        // ridge catches light beside each dark recess at low solar angles.
        vec3 fold=vec3(P.x+.328*P.y,P.y-.073*sin(P.x*8.),P.z);
        float arc=field3(fold*vec3(38.,16.,46.)+.587*m.mottling);
        float gullies=field3(fold*vec3(182.,59.,175.)+.671*arc+.55*m.chips);
        float cut=gullies+.562*arc+.16*m.mottling;
        float bank=exp(-16.*abs(cut-.09));
        float ravine=exp(-12.*abs(cut+.086));
        dark*=1.+close*(.21*bank-.274*ravine);
        dark+=vec3(.028,.033,.039)*close*bank*(.206+.977*ridge);
        dark+=city*close*.57*bank;
    }
    // A continuous shelf of lighter rock along the edge of a fault.
    dark+=vec3(.028,.023,.021)*close*lip*(.66+.533*m.mottling);
    vec3 color=mix(dark,rock*(.643+.328*light),sun)*(.98+.098*m.chips);
    float spec=pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),38.);
    color+=vec3(1.,.93,.82)*(.25+.39*coast)*spec*sun;
    float band=(1.-smoothstep(.022,.098,abs(P.x+.849+.036*m.mottling-.169*P.y*P.y)));
    color+=vec3(.119,.031,.011)*band*front*sun;
    color*=1.-.439*lip;

    // Use the actual projected position of the recessed mesh for the throat
    // and the rib band, so its walls cannot drift through the covering pieces.
    float throat=smoothstep(.547,.784,q.y);
    float shade=1.-smoothstep(.442,.519,p.g+.016*m.mottling);
    float cavity=max(shade,(1.-land)*.269*(.345+.655*sun))*front;
    float bowl=1.-smoothstep(.452,.51,length(q-vec2(.068,.258))+.024*m.mottling+.019*m.chips);
    vec3 inner=interior(q,m,h);
    vec3 pit=mix(vec3(.026,.041,.05)*(.8+.51*h),inner,bowl);
    pit*=1.-.54*smoothstep(.14,.37,P.x+.15*P.y);
    color=mix(color,pit,cavity);
    // The hot floor meets a broken vertical face below the copper overhang.
    // Use the displaced position to keep the rim aligned with the ledge.
    float cutaway=smoothstep(-.183,-.121,q.x)*(1.-smoothstep(.134,.199,q.x));
    cutaway*=smoothstep(-.207,-.147,q.y)*(1.-smoothstep(.127,.202,q.y))*front;
    if(cutaway>0.){
        float ragged=.006*m.mottling+.003*m.chips;
        float curved=length(q-vec2(.148,.239))-.248+ragged;
        float straight=.072-.165*q.y-q.x+ragged;
        float edge=mix(straight,curved,smoothstep(-.018,.016,q.y));
        float rim=exp(-360.*abs(edge+.012));
        float broken=field3(vec3(q.x*187.,q.y*279.,14.)+m.mottling);
        vec3 wall=dark*(.913+.49*broken);
        wall+=vec3(.022,.007,.004)*exp(-28.*abs(edge));
        wall+=vec3(.819,.643,.483)*rim*smoothstep(-.194,.263,broken+.222*m.chips);
        vec3 floor=inner*(.955+.077*broken+.19*exp(-87.*abs(edge-.005)));
        color=mix(color,mix(wall,floor,smoothstep(-.003,.009,edge)),cutaway);
    }
    // The two dark channels continue upward between the bright slopes.
    float hook=1.-smoothstep(.018,.047,abs(q.x+.204-.278*smoothstep(.58,.85,q.y)+.014*m.mottling));
    hook*=smoothstep(.523,.651,q.y)*(1.-smoothstep(.86,.913,q.y));
    color=mix(color,vec3(.024,.053,.063)*(.78+.431*h),front*max(hook,throat*shade));
    float elbow=length((q-vec2(-.017,.841))*vec2(.85,1.26));
    float notch=max(1.-smoothstep(.063,.084,elbow+.029*m.mottling+.009*m.chips),
        (1.-smoothstep(.026,.044,abs(q.x+.218-.241*smoothstep(.587,.824,q.y)+.013*m.mottling)))
           *smoothstep(.547,.616,q.y)*(1.-smoothstep(.799,.851,q.y)));
    color=mix(color,vec3(.021,.036,.047)*(.81+.444*h),notch*front);
    float inlet=abs(q.y-.678-.382*q.x+.009*m.mottling);
    float northCut=(1.-smoothstep(.006,.028,inlet))*smoothstep(-.347,-.255,q.x)*(1.-smoothstep(-.149,-.082,q.x));
    color=mix(color,vec3(.033,.057,.069)*(.818+.433*h),front*northCut);
    float gulf=abs(q.x+.681+.06*sin(8.*q.y)+.016*m.mottling);
    float nightBay=1.-smoothstep(.091,.198,length((q-vec2(-.678,-.351))*vec2(1.03,.794))+.014*m.mottling);
    float crevice=1.-smoothstep(.054,.105,gulf);
    color=mix(color,vec3(.027,.057,.065)*(.86+.48*h),front*max(nightBay,crevice*(1.-smoothstep(.22,.558,q.y))));
    if(front>0. && q.x<-.25){
        // The sun catches the outer edge of the green band before it
        // plunges into shadow at the southern tip of the western gap.
        float cape=1.-smoothstep(.012,.141,abs(q.x+.893-.232*q.y*q.y));
        cape*=smoothstep(.161,.411,P.z)*(1.-smoothstep(.214,.438,q.y));
        float squall=1.-smoothstep(.022,.095,abs(q.x+.812-.388*q.y*q.y));
        squall*=smoothstep(-.532,-.296,q.y);
        float spray=field3(vec3(221.*(P.x-.488*P.y*P.y),18.*P.y,39.*P.z)+.741*m.mottling);
        float frostEdge=1.-smoothstep(.012,.094,abs(q.x+.896-.2*q.y*q.y+.029*spray));
        float glint=smoothstep(-.168,.309,spray+.544*m.chips+.246*m.mottling);
        float coastSun=smoothstep(.033,.136,q.y)*(1.-smoothstep(.389,.592,q.y));
        color+=vec3(.027,.039,.062)*cape*sun;
        color+=front*sun*squall*coastSun*vec3(.51,.447,.394)*(.436+.711*glint);
        color+=vec3(.213,.513,.414)*front*frostEdge*sun*(.136+.784*glint);
        color*=1.-.238*front*squall*(1.-smoothstep(-.16,.034,q.y));
        color*=1.-.529*cape*nightBay;
        color+=vec3(.642,.437,.247)*front*sun*smoothstep(.106,.373,q.y)*exp(-61.*abs(q.x+.87-.27*q.y*q.y));
    }
    float fissure=abs(q.x+.724-.111*q.y+.093*pow(abs(q.y-.173),2.)+.015*m.chips);
    float shelf=smoothstep(-.454,-.299,q.y)*(1.-smoothstep(-.08,.07,q.y));
    color*=1.-.695*front*shelf*(1.-smoothstep(.016,.109,fissure));
    float coastLight=field3(P*vec3(216.,392.,318.));
    float sparkle=smoothstep(.148,.398,coastLight+.185*m.chips);
    float islands=smoothstep(-.184,.148,q.y)*(1.-smoothstep(.36,.524,q.y));
    color+=vec3(1.072,.927,.842)*sparkle*front*crevice*islands;
    color=ribbedWall(q,m,span,color,front);
    color*=1.-.273*exp(-42.*abs(d-.491));
    color*=.417+.583*contact;
    // Sunlight reaches the water through breaks between the lifted plates.
    float basin=1.-smoothstep(.013,.092,abs(q.x+.613+.09*sin(7.*q.y)+.021*m.mottling));
    color+=vec3(.654,.531,.579)*sparkle*basin*islands*front;
    color+=vec3(.169,.049,.124)*front*basin*islands*(.817+.73*m.mottling);
    float ember=1.-smoothstep(.013,.059,abs(q.x-.096-.189*q.y+.009*m.mottling));
    ember*=1.-smoothstep(.087,.143,abs(q.y+.085));
    color+=front*ember*vec3(.176,.101,.062)*(.876+.49*m.chips);
    float deep=smoothstep(.034,.12,-P.y)*smoothstep(.084,.36,P.x);
    color*=1.-.16*deep;
    if(rear>0.)color=mix(color,reverseFinish(q,N,n,h,smoothstep(.401,.517,p.g+.026*m.mottling),m)*(.632+.368*contact),rear);
    float rim=pow(1.-clamp(N.z,0.,1.),4.);
    color+=vec3(.038,.68,.94)*rim*(.027+sun*.61)*(1.-rear)*smoothstep(-.14,.41,normalMatrix[2].z);
    color+=west*vec3(.024,.092,.086)*sun;
    float iceLight=smoothstep(.215,.591,P.y)*smoothstep(.417,.809,-P.x);
    color+=front*sun*iceLight*vec3(.296,.106,.078);
    float storm=smoothstep(.721,.86,q.y)*(1.-smoothstep(.041,.292,q.x))*front;
    color+=vec3(.261,.083,.073)*storm*sun*smoothstep(.017,.474,h)*(1.-.947*notch);
    color*=1.-.135*front*notch;
    color+=vec3(.076,.079,.067)*storm*sun*smoothstep(.38,.76,h)*(1.-notch);
    // The northern gap has a sheer, broken lip above the green shoulder.
    float spur=abs(q.y-.661-.58*q.x-.028*m.mottling);
    float spandrel=smoothstep(-.388,-.241,q.x)*(1.-smoothstep(-.137,-.018,q.x));
    float jetCut=exp(-44.*spur)*spandrel*front;
    color*=1.-.764*jetCut;
    float lee=smoothstep(.713,.915,-P.x)*(1.-smoothstep(-.36,.09,P.y))*front;
    // The blue shelf ends in a deep shadow before reaching the south.
    color*=1.-.174*lee;
    color+=lee*vec3(.019,.149,.181)*exp(-77.*abs(P.x+.876-.148*P.y));
    // Sunset through the upper ice, with a hot rim facing the opening.
    vec2 aurora=q-vec2(.406,.603);
    float sunset=1.-smoothstep(.033,.238,length(aurora*vec2(.752,1.45))+.058*m.mottling);
    color+=front*sunset*vec3(.239,.087,.096)*(.64+.645*m.chips);
    float needle=abs(q.x-.557-.083*sin(9.*q.y)-.034*m.mottling);
    color+=vec3(.331,.172,.107)*exp(-73.*needle)*sunset*front*(.716+1.62*m.chips);
    if(innerDepth>.001) color=innerWall(color,localP,p,m,span,innerDepth);
    gl_FragColor=vec4(spill(normalize(localP),color),1.);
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
                // On the night side only the narrow green limb emits light.
                if(sun==0. && n.x>=-.71)discard;
                // Turn the high cloud bands around two low-pressure centers.
                vec2 flow=p.xy;
                vec2 a=flow-vec2(-.373,.724);
                vec2 b=flow-vec2(.44,.697);
                float air=smoothstep(.119,.495,p.z);
                float k=1.72*exp(-29.*dot(a,a))*air;
                flow+=mat2(cos(k)-1.,sin(k),-sin(k),cos(k)-1.)*a;
                k=-1.904*exp(-39.*dot(b,b))*air;
                flow+=mat2(cos(k)-1.,sin(k),-sin(k),cos(k)-1.)*b;
                vec3 swept=vec3(flow.x,flow.y+.047*sin(flow.x*10.),p.z);
                float layer=field3(swept*7.3+15.);
                float jet=field3(swept*11.2-13.);
                vec3 v=vec3(8.*flow.x+layer,31.*swept.y+1.82*jet,13.*p.z-1.163*layer);
                float wind=0.,weight=1.;
                for(int i=0;i<8;i++){
                    if(span>.043)break;
                    float band=field3(v);
                    wind+=weight*band*(1.-smoothstep(.016,.043,span));
                    v=basis*v*2.12+.67*band;
                    weight*=.72;
                    span*=2.12;
                }
                float weather=wind+.325*layer+.214*jet;
                // The high front curls over the polar ice. The winds draw
                // two bright arms out of the passing cloud deck.
                float storm=0.;
                if(air>0. && p.y>.45 && p.x<.2) {
                    vec2 polar=p.xy-vec2(-.338,.74);
                    polar=vec2(.459*polar.x,1.218*polar.y-.092*polar.x);
                    float sweep=length(polar);
                    storm=(1.-smoothstep(.093,.238,sweep))*air;
                    float angle=atan(polar.y,polar.x+.00001);
                    float phase=sweep+.006*wind+.023*jet+.027*layer;
                    float arms=sin(103.*phase+2.*angle)*smoothstep(.005,.056,sweep);
                    vec3 spiral=vec3(14.*flow.x,9.*flow.y,152.*phase);
                    float cirrus=field3(spiral+.251*wind);
                    weather+=storm*(.764*arms+.43*cirrus-.233*wind+.157);
                }
                float gap=1.-smoothstep(.115,.31,length((p.xy-vec2(-.251,.383))*vec2(1.,.327)));
                gap=max(gap,1.-smoothstep(.109,.213,length(p.xy-vec2(-.021,.808))));
                float bay=1.-smoothstep(.058,.146,abs(p.x+.665+.06*sin(8.*p.y)));
                bay*=1.-smoothstep(.087,.539,p.y);
                gap=max(gap,bay);
                // Let the sky part above the opening when seen at a tilt.
                float window=length((p.xy-vec2(-.137,.157))*vec2(1.36,.77));
                gap=max(gap,.795*(1.-smoothstep(.309,.506,window)));
                float cloud=smoothstep(.037,.451,weather+.074*abs(p.y));
                cloud*=sun*smoothstep(.095,.389,n.z)*.604*(1.-.993*gap*smoothstep(.2,.5,p.z));
                cloud=mix(cloud,smoothstep(.039,.612,cloud),storm*.914);
                float shelf=air*smoothstep(.471,.698,-p.x)*(1.-smoothstep(.182,.43,p.y));
                cloud*=1.-.761*shelf;
                float limb=abs(n.z-.291);
                float glow=(.689*exp(-limb*63.)+.161*exp(-limb*8.))*sun;
                glow+=.062*sun*exp(-limb*4.)*smoothstep(-.19,.52,layer+jet);
                // A broken green line sits just outside the sunlit western limb.
                float west=smoothstep(.71,.92,-n.x);
                float emission=.527+.473*smoothstep(-.192,.222,jet+.38*wind);
                float streak=abs(n.z-.254+.017*jet+.004*wind);
                glow+=.307*exp(-streak*72.)*west*emission;
                glow+=.133*exp(-streak*12.)*west*emission;
                glow*=smoothstep(.014,.161,n.z);
                glow=min(.94,glow);
                vec3 plasma=mix(vec3(.027,.921,.259),vec3(.018,.88,1.),smoothstep(-.201,.385,n.y));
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
    const lamps = beacons();
    const mesh = terrain(
        new T.ShaderMaterial({
            uniforms: {
                shadowAtlas: { value: plateShadows() },
                emission: { value: lightField(lamps) },
                plates: { value: plates },
                ...shared,
            },
            vertexShader,
            fragmentShader,
        })
    );
    mesh.add(
        shards(plates, shared),
        nightLights(plates, shared, fields, lamps),
        atmosphere(shared)
    );
    return mesh;
}
