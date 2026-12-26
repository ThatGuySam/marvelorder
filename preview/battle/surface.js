import { sectionClip, sectionFace } from "./section.js";
import { halo } from "./halo.js";
import { gallery } from "./gallery.js";
import { finishes } from "./finishes.js";
import { excavation, inside, openingDepth } from "./cavity.js";
import { vault } from "./vault.js";
import { terrain, tileVertex } from "./tiles.js";
import * as T from "three";
import { illumination, flashUniforms } from "./plasma.js";
import { shards, plateShadows } from "./shards.js";
import { geology, noise, sunDirection } from "./detail.js";
import { beacons, lightField, nightLights } from "./night.js";
import { prepare, sampling } from "./refinement.js";

// Preserve a single landscape for all three finishes. Geometry samples a coarser
// mip than the material so fine mineral inclusions never spike the silhouette.
const fields = `
uniform sampler2D plates;
uniform float mode;
float relief(vec4 p, vec3 q){
    float d=p.g;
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
    vec3 point=q*mix(height,cap,smoothstep(.967,.991,abs(q.y)));
    return excavate(point,q,uv,mip);
}
`;

const vertexShader = fields + tileVertex;

const fragmentShader =
    fields +
    geology +
    finishes +
    illumination +
    sampling +
    sectionClip +
    `
varying vec2 st;
varying float innerDepth;
${inside}
varying vec3 normalV,worldP,localP,hillside;
uniform sampler2D shadowAtlas;
uniform sampler2D emission;
uniform float hatch;

// The reverse is the mapmaker's guess. Anchor its boundary to the globe,
// keeping the line spacing readable across display scales and zoom levels.
vec4 terrainInk(vec3 rgb){
    vec3 lit=spill(localP,rgb);
    if(hatch>0. && worldP.z<0.){
        float stripe=abs(fract((gl_FragCoord.x-gl_FragCoord.y)/(hatch*15.))-.5);
        float width=1.-smoothstep(.028,.105,stripe);
        float edge=1.-smoothstep(.006,.014,-worldP.z);
        vec3 ink=mode<.5?vec3(.25,.15,.04):vec3(.99,.89,.6);
        lit=mix(lit,ink,.095+.34*width+.38*edge);
    }
    return vec4(lit,1.);
}

void main(){
    vec4 p=samplePlates(st);
    vec3 N=normalize(normalV);
    vec3 P=normalize(worldP);
    vec2 q=localP.xy;
    float capWeight=smoothstep(.967,.991,abs(P.y));
    // Continue the stone in 3D across the point where longitude is undefined.
    vec3 stone=mix(localP,P,capWeight);
    // Resolve dependent samples and derivatives before a divergent
    // discard. Otherwise adjacent pixels can select a different mip
    // when returning to the very same camera.
    float contact=mix(1.,texture2D(shadowAtlas,.5+.5*q).r,smoothstep(.008,.131,P.z));
    float span=footprint(stone);
    if(innerDepth>=${openingDepth} || removed(localP))discard;
    Mineral m=mineral(stone,span);
    if(capWeight>0.){
        vec4 cap=vec4(0.,.614,.52+.39*field3(P*13.),.51+.33*field3(P*29.));
        p=mix(p,cap,capWeight);
    }
    float d=p.g+.018*m.mottling+.013*m.chips;
    float h=p.b+.17*m.mottling+.08*m.chips;
    float a=p.a+.16*m.chips;
    float land=smoothstep(.451,.527,d);
    float fracture=1.-smoothstep(.15,.317,a);
    float lip=exp(-abs(d-.51)*53.);
    vec3 slope=hillside+.81*m.gradient;
    slope-=N*dot(N,slope);
    vec3 n=normalize(N-slope/(1.+.6*length(slope)));
    if(mode<.5){
        vec3 white=porcelain(P,n,N,p,m,1.-land,p.g)*(.838+.162*contact);
        if(innerDepth>.001) white=innerWall(white,localP,m,span,innerDepth);
        gl_FragColor=terrainInk(white);
        return;
    }

    vec3 L=${sunDirection};
    float sun=smoothstep(-.125,.26,dot(N,L));
    float light=clamp(dot(n,L),0.,1.);
    float front=smoothstep(.12,.63,P.z);
    if(mode>1.5){
        vec3 silver=casting(localP,N,n,p,m,span,d,0.,0.,0.,0.);
        silver*=.563+.437*contact;
        if(innerDepth>.001) silver=innerWall(silver,localP,m,span,innerDepth);
        silver+=current(localP,p,m,span,d,innerDepth,1.)*(1.-smoothstep(.085,.46,innerDepth));
        gl_FragColor=terrainInk(silver);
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
    // On the unphotographed side, low country holds water and breaks
    // into islands. The same relief field controls the coast at every LOD.
    float farSide=1.-smoothstep(-.387,.039,P.z);
    if(farSide>0. && sun>0.){
        float gyre=field3(basis*P*5.611+.16*m.mottling);
        float hills=field3(P*3.5+.692*gyre);
        float valley=.19+.613*p.b+.249*gyre+.384*hills+.034*m.mottling+.022*m.chips;
        float sea=1.-smoothstep(.41,.453,valley);
        float shoal=smoothstep(.232,.439,valley);
        float surf=exp(-99.*abs(valley-.427));
        float tide=field3(vec3(39.*P.x,147.*P.y,27.*P.z)+.817*gyre);
        vec3 water=mix(vec3(.037,.124,.221),vec3(.098,.627,.688),shoal);
        water*=.937+.287*tide+.093*m.vein;
        water+=vec3(.269,.199,.187)*surf;
        float winter=smoothstep(.493,.745,abs(P.y)+.097*tide+.152*gyre);
        water=mix(water,vec3(.929,.967,.984),winter);
        rock=mix(rock,water,sea*farSide);
        rock+=vec3(.235,.188,.107)*farSide*surf*(.68+.81*tide);
        coast=max(coast,sea*farSide);
    }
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
    vec3 dark=mix(vec3(.085,.056,.066),vec3(.093,.083,.086),smoothstep(.165,.73,h));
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
    dark*=.662+.562*smoothstep(-.455,.264,P.y);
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
    float cavity=max(shade,(1.-land)*mix(.43,.269,front)*(.345+.655*sun));
    vec3 pit=vec3(.021,.031,.04)*(.753+.71*h+.215*m.mottling);
    color=mix(color,pit,cavity);
    // The northern hook is part of the same distance field as the cut
    // beneath it. Keep the snow and wind clear of the exposed fracture.
    float notch=front*(1.-smoothstep(.472,.548,d))*smoothstep(.51,.681,q.y);
    color=mix(color,vec3(.022,.047,.057)*(.74+.497*h),max(notch,throat*shade*front));
    color*=1.-notch*.319;
    float gulf=abs(q.x+.681+.06*sin(8.*q.y)+.016*m.mottling);
    float nightBay=1.-smoothstep(.091,.198,length((q-vec2(-.678,-.351))*vec2(1.03,.794))+.014*m.mottling);
    float crevice=1.-smoothstep(.054,.105,gulf);
    color=mix(color,vec3(.027,.057,.065)*(.86+.48*h),front*(1.-land)*max(nightBay,crevice*(1.-smoothstep(.22,.558,q.y))));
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
        color+=vec3(.213,.449,.414)*front*frostEdge*sun*(.136+.784*glint);
        color*=1.-.238*front*squall*(1.-smoothstep(-.16,.034,q.y));
        color*=1.-.529*cape*nightBay;
        color+=vec3(.71,.437,.247)*front*sun*smoothstep(.106,.373,q.y)*exp(-61.*abs(q.x+.87-.27*q.y*q.y));
    }
    float fissure=abs(q.x+.724-.111*q.y+.093*pow(abs(q.y-.173),2.)+.015*m.chips);
    float shelf=smoothstep(-.454,-.299,q.y)*(1.-smoothstep(-.08,.07,q.y));
    color*=1.-.578*front*shelf*(1.-land)*(1.-smoothstep(.016,.109,fissure));
    float coastLight=field3(P*vec3(216.,392.,318.));
    float sparkle=smoothstep(.148,.398,coastLight+.185*m.chips);
    float islands=smoothstep(-.184,.148,q.y)*(1.-smoothstep(.36,.524,q.y));
    color+=vec3(1.072,.927,.842)*sparkle*front*crevice*islands;

    color*=1.-.273*exp(-42.*abs(d-.491));
    color*=.34+.583*contact;
    // Faint light scattered by the warm breaks under the night hemisphere.
    float bounce=front*(1.-sun)*(1.-smoothstep(.16,.83,length(q-vec2(.24,.156))));
    color+=vec3(.054,.036,.026)*bounce*(.94+.27*m.mottling+.719*m.chips);
    // Sunlight reaches the water through breaks between the lifted plates.
    float basin=1.-smoothstep(.013,.092,abs(q.x+.613+.09*sin(7.*q.y)+.021*m.mottling));
    color+=vec3(.654,.531,.579)*sparkle*basin*islands*front;
    color+=vec3(.169,.049,.124)*front*basin*islands*(.817+.73*m.mottling);
    float ember=1.-smoothstep(.013,.059,abs(q.x-.096-.189*q.y+.009*m.mottling));
    ember*=1.-smoothstep(.087,.143,abs(q.y+.085));
    color+=front*ember*vec3(.1,.101,.062)*(.876+.49*m.chips);
    float deep=smoothstep(.034,.12,-P.y)*smoothstep(.084,.36,P.x);
    color*=1.-.1*deep;
    float rim=pow(1.-clamp(N.z,0.,1.),4.);
    color+=vec3(.038,.68,.94)*rim*(.027+sun*.61);
    color+=west*vec3(.024,.092,.086)*sun;
    float iceLight=smoothstep(.215,.591,P.y)*smoothstep(.417,.809,-P.x);
    color+=front*sun*iceLight*vec3(.321,.106,.078);
    float storm=smoothstep(.721,.86,q.y)*(1.-smoothstep(.041,.292,q.x))*front;
    color+=vec3(.261,.083,.073)*storm*sun*smoothstep(.017,.474,h)*(1.-.947*notch);
    color*=1.-.083*front*notch;
    color+=vec3(.076,.079,.067)*storm*sun*smoothstep(.38,.76,h)*(1.-notch);
    // The northern gap has a sheer, broken lip above the green shoulder.
    float spur=abs(q.y-.661-.58*q.x-.028*m.mottling);
    float spandrel=smoothstep(-.388,-.241,q.x)*(1.-smoothstep(-.137,-.018,q.x));
    float jetCut=exp(-44.*spur)*spandrel*front*(1.-land);
    color*=1.-.764*jetCut;
    float lee=smoothstep(.713,.915,-P.x)*(1.-smoothstep(-.36,.09,P.y))*front;
    // The blue shelf ends in a deep shadow before reaching the south.
    color*=1.-.106*lee;
    color+=lee*vec3(.019,.149,.181)*exp(-77.*abs(P.x+.876-.148*P.y));
    // Sunset through the upper ice, with a hot rim facing the opening.
    vec2 aurora=q-vec2(.406,.603);
    float sunset=1.-smoothstep(.033,.238,length(aurora*vec2(.752,1.45))+.058*m.mottling);
    color+=front*sunset*vec3(.205,.087,.096)*(.64+.645*m.chips);
    float needle=abs(q.x-.557-.083*sin(9.*q.y)-.034*m.mottling);
    color+=vec3(.331,.172,.107)*exp(-73.*needle)*sunset*front*(.716+1.62*m.chips);
    if(innerDepth>.001) color=innerWall(color,localP,m,span,innerDepth);
    color+=current(localP,p,m,span,d,innerDepth,0.)*(1.-smoothstep(.085,.46,innerDepth));
    gl_FragColor=terrainInk(color);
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

              void main(){
                P=normal;
                N=normalMatrix*normal;

                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
              }`,
            fragmentShader:
                sectionClip +
                noise +
                `
              uniform float mode;
              varying vec3 N,P;

              void main(){
                vec3 p=normalize(P),n=normalize(N);
                float span=footprint(p);
                if(mode<.5 || mode>1.5 || removed(p*1.047))discard;
                float sun=smoothstep(-.058,.39,dot(n,normalize(vec3(-.625,.73,.019))));
                // On the night side only the narrow green limb emits light.
                float greenRim=smoothstep(.564,.915,n.x)*smoothstep(-.638,.24,n.y);
                if(sun==0. && n.x>=-.71 && (greenRim==0. || n.z>.46))discard;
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
                cloud*=.65+.35*air;
                float limb=abs(n.z-.291);
                float glow=(.689*exp(-limb*63.)+.161*exp(-limb*8.))*sun;
                glow+=.062*sun*exp(-limb*4.)*smoothstep(-.19,.52,layer+jet);
                // A broken green line sits just outside the sunlit western limb.
                float west=smoothstep(.71,.92,-n.x);
                float emission=.527+.473*smoothstep(-.192,.222,jet+.38*wind);
                float streak=abs(n.z-.254+.017*jet+.004*wind);
                glow+=.307*exp(-streak*72.)*west*emission;
                glow+=.133*exp(-streak*12.)*west*emission;
                float emerald=greenRim*(.271*exp(-streak*54.)+.125*exp(-streak*11.));
                emerald*=emission*(1.-smoothstep(.314,.46,n.z));
                glow+=emerald;
                glow*=smoothstep(.014,.161,n.z);
                glow=min(.94,glow);
                vec3 plasma=mix(vec3(.027,.921,.259),vec3(.018,.88,1.),smoothstep(-.201,.385,n.y));
                plasma=mix(plasma,vec3(.111,.947,.192),emerald/max(.001,glow));
                vec3 vapor=vec3(.997,.979,.976)*(.927+.145*wind);
                float alpha=cloud+glow*(1.-cloud);
                vec3 sky=mix(vapor,plasma,glow/max(.00001,alpha));
                gl_FragColor=vec4(sky,alpha);
              }`,
        })
    );
    air.renderOrder = 2;
    return air;
}

export function surface(plates, uniforms) {
    if (!uniforms.flash) Object.assign(uniforms, flashUniforms(T));
    prepare(plates);
    const lamps = beacons();
    const shared = {
        emission: { value: lightField(lamps) },
        fine: { value: plates },
        refinement: { value: 0 },
        ...uniforms,
    };
    const raised = shards(plates, shared);
    const mesh = terrain(
        new T.ShaderMaterial({
            uniforms: {
                shadowAtlas: { value: plateShadows() },
                plates: { value: plates },
                ...shared,
            },
            side: T.DoubleSide,
            vertexShader,
            fragmentShader,
        })
    );
    const face = sectionFace({ ...shared, plates: { value: plates } }, fields);
    mesh.userData.section = face;
    mesh.add(
        face,
        vault(shared),
        gallery(shared),
        halo(shared),
        raised,
        nightLights(plates, shared, fields, lamps, raised.geometry),
        atmosphere(shared)
    );
    return mesh;
}
