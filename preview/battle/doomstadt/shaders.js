import { ROSE, SILL } from "./dimensions.js";
import { surface } from "./plan.js";
import { span } from "./light.js";
import { duskSky, cityLights } from "./dusk.js";

const types = Object.entries(surface)
    .map(([key, number]) => `const float ${key.toUpperCase()}=${number}.;`)
    .join("\n");

// Match Tulsa's sqrt(radiance / 7) sky bake. Rotate it onto the arrival
// bearing and lift its low sun over the ridgeline. Both the gold inlay and
// the pools reflect the same sky as the background.
const air = `
uniform sampler2D panorama;
uniform sampler2D clouds;
uniform float coverMix;
uniform vec3 sun;

uniform float disc;
uniform float dusk;
const float TAU=6.28318530718;
float luma(vec3 c) { return dot(c,vec3(.2126,.7152,.0722)); }
float square(float x) {return x*x;}
float hash(vec2 p) {
    vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    k+=dot(k,k.yzx+33.33);
    return fract((k.x+k.y)*k.z);
}
${duskSky}
vec2 sphere(vec3 d) {
    float a=atan(d.z,d.x)-atan(sun.z,sun.x)+2.8449;
    float h=asin(clamp(d.y,-1.,1.))-asin(sun.y)+.0323;
    return vec2(a/TAU+.5,h/3.14159+.5);
}
// Azimuth wrap is outside the narrow weather front. The sky and the
// specular probes share a single world bearing, also when looking back.
vec3 overcast(vec3 d,vec3 clear,float lod) {
    float a=atan(d.z,d.x)-atan(sun.z,sun.x);
    float x=fract(a/TAU+.5)-.5;
    // Keep the plate undistorted around the sun. Away from it, ease
    // towards the skybox over the flanks of the cloud bank. A rectangular
    // edge is particularly conspicuous looking north from the avenue.
    vec2 bearing=vec2(x*5.61,(asin(clamp(d.y,-1.,1.))-asin(sun.y))*3.07);
    vec2 margin=vec2(.262,.211);
    vec2 excess=max(abs(bearing)-margin,vec2(0.));
    vec2 shoulder=min(margin,abs(bearing))+excess/(1.+excess/vec2(.218,.249));
    vec2 uv=sign(bearing)*shoulder+vec2(.488,.466);
    vec3 cloudsRgb=textureLod(clouds,uv,lod).rgb;
    float border=length(bearing*vec2(.862,1.21));
    float alpha=(1.-smoothstep(.243,1.043,border))*coverMix;
    // Restore the extra stops in the bright lining before tone mapping.
    vec3 p=cloudsRgb*cloudsRgb;
    vec3 front=mix(p,vec3(luma(p)),.19)*(.327+.17*luma(p)+2.49*pow(luma(p),7.));
    // Match exposure in log space so bright cirrus does not cut a
    // sharp patch of blue out of the darker clouds below it.
    vec3 encoded=mix(sqrt(clear),sqrt(front),alpha);
    return encoded*encoded;
}
vec3 skyAt(vec3 d,float roughness) {
    vec3 sampleColor=textureLod(panorama,sphere(d),roughness).rgb;
    vec3 radiance=overcast(d,sampleColor*sampleColor*7.,roughness);
    return mix(radiance,twilight(d,radiance),dusk);
}
vec3 horizon(vec3 ray) {
    float alignment=max(0.,dot(normalize(ray.xz+vec2(1.e-6)),normalize(sun.xz)));
    return mix(vec3(.43,.57,.81),vec3(1.23,.83,.51),pow(alignment,6.));
}
vec3 atmosphere(vec3 p,vec3 dir,vec3 color) {
    float distanceToEye=length(p-cameraPosition);
    // Two-point quadrature of Tulsa's altitude-dependent air density.
    vec2 alt=mix(vec2(cameraPosition.y),vec2(p.y),vec2(.2113,.7887));
    vec2 density=exp(-max(alt,vec2(0.))/590.);
    float od=(density.x+density.y)*distanceToEye*.000064*smoothstep(460.,5100.,distanceToEye);
    float far=smoothstep(3000.,12000.,length(p.xz));
    // Lower, backlit air lies thick in the passes while the long
    // faces above the treeline retain some contrast.
    float high=smoothstep(250.,870.,p.y);
    od+=far*mix(1.39,.27,high);
    od*=1.-.19*high;
    float forward=pow(max(0.,dot(dir,sun)),26.);
    vec3 haze=mix(vec3(.113,.18,.293),horizon(dir),.052+.182*forward);
    if(dusk>0.) {
        haze=mix(haze,vec3(.032,.054,.066)+vec3(.157,.088,.043)*forward,dusk);
        float low=1.-smoothstep(68.,325.,p.y);
        od+=dusk*low*.48*smoothstep(820.,2780.,distanceToEye);
    }
    return mix(color,haze,1.-exp(-od));
}
// Same square-root encoding as the sky keeps highlights for the lens
// pass, even on phones without a renderable floating point format.
vec3 film(vec3 c) {return sqrt(max(c,vec3(0.))/7.);}
`;
export const skyVertex = `
varying vec3 ray;
void main(){
    ray=position;
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
}`;
export const skyFragment =
    air +
    `
uniform sampler2D band;
uniform float bandWidth;
uniform float bandMix;
varying vec3 ray;
void main(){
    vec3 d=normalize(ray);
    vec2 uv=sphere(d);
    vec2 dx=dFdx(uv), dy=dFdy(uv);
    dx.x-=floor(dx.x+.5); dy.x-=floor(dy.x+.5);
    vec3 base=textureGrad(panorama,uv,dx,dy).rgb;
    vec2 b=vec2(uv.x, (uv.y-.5)*4.+4./45.);
    dx.y*=4.; dy.y*=4.;
    vec3 sharp=textureGrad(band,b,dx,dy).rgb;
    vec2 scale=vec2(bandWidth,bandWidth/8.);
    float width=max(length(dx*scale),length(dy*scale));
    float gain=1.-smoothstep(.2,1.1,width);
    vec3 blur=textureLod(band,b,2.).rgb;
    vec3 detail=sharp-blur;
    sharp+=detail*gain*.77/(1.+12.*abs(luma(detail)));
    float cover=smoothstep(0.,.014,b.y)*(1.-smoothstep(.984,1.,b.y));
    vec3 photo=mix(base*base,sharp*sharp,cover*bandMix)*7.;
    vec3 color=overcast(d,mix(horizon(d),photo,smoothstep(-.07,.085,d.y)),max(0.,log2(width*1.7)));
    float sep=length(d-sun);
    float edge=1.-smoothstep(.8*disc-fwidth(sep),disc+fwidth(sep),sep);
    float r=sep/disc;
    color+=vec3(22.,13.,4.)*edge*(1.-.35*square(min(r,1.)))+
        vec3(2.7,1.65,.64)*exp(-r*.43)+vec3(.61,.36,.14)*exp(-r*.13);
    color=mix(color,twilight(d,color),dusk);
    gl_FragColor=vec4(film(color*.86),1.);
}`;

// Bake once on preparation or a change of light, never per camera move.
const lit =
    air +
    `
uniform highp sampler2D sunMap;
uniform sampler2D tops;
uniform sampler2D reach;
uniform mat4 sunMatrix;
uniform float texel;
float sunVisibility(vec3 p,vec3 n) {
    vec3 q=(sunMatrix*vec4(p+n*texel*2000.,1.)).xyz*.5+.5;
    if(max(abs(q.x-.5),abs(q.y-.5))>.498 || q.z>=1. || q.z<=0.) return 1.;
    float bias=texel*mix(.64,.17,max(0.,dot(n,sun)));
    vec2 uv=q.xy/texel-.5, b=(floor(uv)+.5)*texel;
    vec2 f=fract(uv);
    vec4 z=vec4(texture2D(sunMap,b).r,texture2D(sunMap,b+vec2(texel,0.)).r,
                texture2D(sunMap,b+vec2(0.,texel)).r,texture2D(sunMap,b+vec2(texel)).r);
    vec4 v=smoothstep(vec4(-texel*.27),vec4(0.),z-(q.z-bias));
    return mix(mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y),1.,smoothstep(.92,1.,q.z));
}
float skyVisibility(vec3 p,vec3 n){
    float top=smoothstep(.28,.77,n.y);
    vec2 outwards=n.xz/max(.0001,length(n.xz));
    vec2 at=.5+(p.xz+outwards*(1.-top)*5.9)/${span}.;
    vec4 slope=max(texture2D(tops,at)*510.-(p.y+.78),0.)/max(vec4(2.),texture2D(reach,at)*510.);
    vec4 rise=slope*slope+1.;
    float floorSky=dot(1./rise,vec4(.25));
    vec4 facing=max(vec4(outwards,-outwards),0.);
    float wallSky=dot(1.-slope*inversesqrt(rise),facing*facing);
    float open=mix(wallSky,floorSky,top);
    return .089+.911*pow(clamp(open,0.,1.),2.15);
}
vec3 directLight(vec3 n,float beam,float ao){
    vec3 ambient=mix(vec3(.075,.059,.047),vec3(.175,.224,.324),max(0.,n.y*.5+.5));
    float incidence=max(0.,dot(n,sun));
    vec3 diffuse=mix(vec3(3.06,2.363,1.68),vec3(.181,.102,.054),dusk);
    return ambient*mix(vec3(1.),vec3(.141,.216,.275),dusk)*ao+diffuse*beam*incidence;
}
`;
const building = `
attribute vec4 origin;
attribute vec4 volume;
mat2 rotateY(float angle) {
    float c=cos(angle),s=sin(angle);
    return mat2(c,-s,s,c);
}
vec3 point(){
    vec3 p=position*volume.xyz;
    p.xz=rotateY(origin.w)*p.xz;
    return p+origin.xyz;
}
`;
export const shadowVertex =
    building +
    `
void main(){gl_Position=projectionMatrix*viewMatrix*vec4(point(),1.);}
`;
export const solidVertex =
    building +
    `
// Integers identify the material. Interpolating the same number at every
// vertex can still lose a bit on WebKit and switch finishes on single pixels.
attribute float finish;
varying vec3 p, n, local;
flat varying vec4 sizeKind;
varying vec2 st, wallSpan;
void main(){
    p=point();
    n=normal/volume.xyz;
    n.xz=rotateY(origin.w)*n.xz;
    local=position*volume.xyz;
    sizeKind=volume;
    sizeKind.w+=finish;
    st=uv;
    wallSpan=vec2(abs(normal.x)>.8 ? volume.z:volume.x,volume.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

export const solidFragment =
    lit +
    types +
    cityLights +
    `
varying vec3 p, n, local;
flat varying vec4 sizeKind;
varying vec2 st, wallSpan;

uniform sampler2D marble;
uniform float marbleMix;
uniform sampler2D poolMap;
uniform mat4 poolMatrix;
uniform float poolMix;
float unitLine(float x,float width,float px) {
    float d=abs(fract(x+.5)-.5);
    return (1.-smoothstep(width-px*.5,width+px*.5,d))*(1.-smoothstep(.32,.75,px));
}
float panel(vec2 pos,vec2 width){
    vec2 dx=max(fwidth(pos),vec2(.0001));
    float seamX=unitLine(pos.x,width.x,dx.x);
    float seamY=unitLine(pos.y,width.y,dx.y);
    return max(seamX,seamY);
}
float grain(vec2 uv) {
    vec2 f=fract(uv), i=floor(uv);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float mottling(vec2 uv,float pixel) {
    float m=grain(uv*.17)-.5;
    m+=.53*(grain(uv*1.41)-.5)*(1.-smoothstep(.28,1.2,pixel));
    m+=.41*(grain(uv*5.7)-.5)*(1.-smoothstep(.02,.21,pixel));
    return m;
}
void main(){
    float mat=floor(sizeKind.w);
    float seed=fract(sizeKind.w);
    vec3 N=normalize(n);
    // From the far side of the square individual treads are narrower
    // than a pixel. Shade them as the same sloping flight as they recede.
    float distant=0.;
    if(mat==STAIR && max(abs(p.x),abs(p.z))<200.){
        distant=smoothstep(108.,658.,length(p-cameraPosition));
        vec2 side=abs(p.z)>abs(p.x)?vec2(0.,sign(p.z)):vec2(sign(p.x),0.);
        vec3 incline=normalize(vec3(side.x,.0,side.y)*.79+vec3(.0,1.,.0));
        N=normalize(mix(N,incline,distant));
        seed=mix(seed,.57,distant);
    }
    vec3 eye=normalize(p-cameraPosition);
    vec3 R=reflect(eye,N);
    vec3 pos=p;
    vec2 ripples=vec2(0.);
    float up=abs(N.y);
    vec2 plane=abs(N.z)>abs(N.x)?p.xy:p.zy;
    vec2 uv=up>.62 ? p.xz:plane;
    float pixel=max(.001,length(fwidth(p))*.64);
    // The city's ambient field has four metre cells. Resolve the smooth
    // flared facade analytically to keep its own coarse proxy off the stone.
    float ao=mat==PALACE?.7+.245*smoothstep(40.,119.,p.y):skyVisibility(p,N);
    float beam=sunVisibility(pos,N);
    float rough=.88, metal=0., spec=.034, extra=0.;
    vec3 stone=mix(vec3(.56,.482,.37),vec3(.87,.826,.761),seed);
    vec3 color=stone;
    vec3 lamps=vec3(0.);
    vec2 masonry=uv/vec2(3.2,1.5);
    if (mat==HOUSE && up<.4) {
        // Whole rows and bays per face. The recess, outer trim and mullion
        // each fade with their own pixel footprint before they alias.
        vec2 count=max(vec2(1.),floor(wallSpan/vec2(seed<.33?3.36:4.6,4.5)+.5));
        vec2 grid=st*count;
        vec2 fr=fract(grid);
        vec2 unit=fr-.5;
        vec2 fw=max(fwidth(grid),vec2(.0001));
        float px=max(fw.x,fw.y);
        float inset=mix(.252,.148,step(.52,seed));
        float lintel=unitLine(grid.y-.855,.027,fw.y);
        float width=1.-smoothstep(inset+.063-px*.52,inset+.083+px*.52,abs(unit.x));
        float lower=1.-smoothstep(.95,1.05,grid.y);
        float dx=abs(unit.x)-inset;
        float arch=.32-.15*square(unit.x/inset)*step(.4,seed);
        float dy=max(unit.y-arch,-unit.y-.29);
        float d=max(dx,dy);
        float border=1.-smoothstep(.036-px*.52,.048+px*.52,d);
        float hole=1.-smoothstep(-px*.5,px*.5,d);
        float fade=1.-smoothstep(.45,1.2,px);
        float sill=unitLine(grid.y-.178,.028,fw.y);
        float rail=unitLine(grid.x-.5,.018,fw.x);
        float edge=smoothstep(.01,.083,min(st.y,1.-st.y));
        float room=hash(floor(grid)+floor(seed*88.)+floor(p.y*.014));
        float sky=smoothstep(.19,.69,unit.y*2.+.29+R.y*.6+room*.27);
        vec3 interior=mix(vec3(.016,.026,.036),vec3(.082,.104,.117),room);
        interior+=sky*mix(vec3(.118,.105,.091),vec3(.162,.187,.188),room);
        // Deep, splayed reveals and a stone return at sill height.
        float bar=unitLine(grid.y-.63,.011,fw.y);
        float crosspiece=max(bar,rail);
        float apron=unitLine(grid.y-.12,.036,fw.y)*width;
        float band=unitLine(grid.y,.034,fw.y);
        float reveal=smoothstep(-.11,.015,dx)*smoothstep(-.3,.18,unit.x*sign(R.x+R.z));
        interior+=vec3(.239,.168,.113)*reveal;
        interior+=vec3(.441,.223,.071)*smoothstep(.927,.97,room);
        interior=mix(interior,vec3(.536,.471,.367),crosspiece*fade*.72);
        color*=mix(.67,1.,edge);
        color*=1.-(border*.47+.19*apron)*fade+.37*sill*width+.23*lintel*width;
        color*=1.-.19*band-.16*lower;
        float windows=mix(.137,hole,fade);
        color=mix(color,interior,windows);
        if(dusk>0.){
            vec3 lit=mix(vec3(.31,.73,1.),vec3(1.,.54,.19),step(.38,hash(floor(grid)+seed*47.)));
            // Individual windows merge to a dim average in the distance.
            lamps=mix(.029,.11+room*room*.78,fade)*lit*windows;
            lamps*=mix(.34,smoothstep(.6,.92,room),fade)*(1.-crosspiece*.84);
        }
        spec+=windows*.126;
        rough-=windows*.531;
        masonry=grid*vec2(2.,3.);
    } else if(mat==PALACE || mat==MARBLE || mat==JAMB) {
        float h=p.y-36.;
        vec2 coords=uv;
        if(mat==PALACE) coords=vec2(abs(p.x)+(.6-p.z)*.14,p.y);
        vec2 slab=coords/(mat==PALACE?vec2(41.7,53.43):vec2(7.8,4.1));
        vec2 stonemill=mat==PALACE?coords/133.:coords/21.;
        stonemill.x+=.065*floor(slab.y)+.37*step(0.,p.x);
        vec3 rock=texture2D(marble,stonemill).rgb;
        rock=rock*rock;
        float scale=mat==PALACE?.65:.94;
        float joints=panel(slab,mat==PALACE?vec2(.0005,.00123):vec2(.0041,.0045));
        float fleck=hash(floor(slab))*2.-1.;
        color=vec3(.986,.947,.903)*mix(vec3(1.),rock*1.09,scale*marbleMix);
        color*=1.+fleck*.021-.24*joints;
        // Pores and thin runoff lines catch at the horizontal joints.
        // Pale cladding keeps them subtle. The dark finish is weathered.
        if(mat==PALACE) {
            float edge=1.-smoothstep(.0,.24,1.-fract(slab.y));
            float channel=grain(coords*vec2(.62,.044));
            float stains=(channel-.48)*(.26+.79*edge)+(.5-grain(coords*.14))*.52;
            float pores=grain(coords*1.28)-.48;
            color*=1.+(stains+.21*pores)*mix(.067,.45,dusk);
        }
        if(mat==JAMB)color*=.52;
        if(mat==PALACE) {
            float v=abs(p.x);
            float inset=smoothstep(10.,34.,v);
            color*=mix(.9,1.,inset);
        }
        if(mat==PALACE)color*=mix(.8,1.,smoothstep(0.,28.,h));
        if(dusk>0. && (mat==PALACE || (p.y>36.1 && max(abs(p.x),abs(p.z))<165.))){
            color*=mix(vec3(1.),vec3(.083,.117,.124)*(1.+.079*fleck-.37*joints),dusk);
            metal=.34*dusk;
        }
        rough=mat==PALACE?.42:.27;
        spec=.083;
    } else if(mat==RIBBED){
        // The dome is split into stone gores by narrow gilded ribs.
        vec2 globe=st*vec2(24.,9.);
        vec2 line=max(fwidth(globe),vec2(.0001));
        float flutes=unitLine(globe.x,.026,line.x);
        float grooves=unitLine(globe.x,.079,line.x);
        float bands=unitLine(globe.y,.014,line.y);
        float resolved=1.-smoothstep(.12,.73,line.x);
        color=vec3(.69,.618,.532)*(.978-.064*grooves-.16*bands);
        color*=1.+.081*cos(globe.x*TAU)*resolved;
        color=mix(color,vec3(.91,.52,.167),flutes);
        metal=.25+flutes*.54;rough=.47-.22*flutes;
    } else if(mat==EMERALD) {
        vec2 t=uv*vec2(2.6,1.26);
        vec2 cut=vec2(t.x+t.y,t.x-t.y);
        float lead=panel(cut,vec2(.036));
        float figure=hash(floor(cut));
        color=mix(vec3(.002,.041,.029),vec3(.039,.218,.106),figure);
        color*=.73+.65*grain(uv*5.);
        extra=.24+.45*figure;
        color=mix(color,vec3(.73,.39,.064),smoothstep(.96,1.,figure));
        color=mix(color,vec3(.12,.067,.004),lead);
        rough=.15; spec=.10;
    } else if(mat==AMBER) {
        vec2 q=vec2(p.x*.63,p.y*.57);
        float caustic=grain(q*.41)+.55*grain(q*1.54);
        float d=length(vec2(p.x,p.y-${ROSE}.));
        vec3 glow=mix(vec3(1.,.37,.058),vec3(1.,.89,.51),smoothstep(.15,1.07,caustic));
        color=glow;
        float att=1.-smoothstep(2.,21.,d);
        extra=(.52+att*1.61)*(.82+caustic*caustic);
        if(abs(p.y-${ROSE}.)>26.) extra*=.77;
        if(dusk>0.){
            vec3 dayColor=color;
            float dayExtra=extra;
            color=mix(vec3(.002,.095,.058),vec3(.045,.813,.46),smoothstep(.2,1.38,caustic));
            // The round green lens is the source in the earlier view.
            // The surround is dimmer and the channel reads as vertical bars.
            if(d<26.) {
                float core=1.-smoothstep(5.,8.6,d);
                color=mix(color,vec3(.178,1.,.759),.69*core);
                extra*=.061+.51*core;
            } else {
                float mullion=abs(abs(p.x)-3.38);
                float stripe=1.-smoothstep(.32,1.09,mullion);
                float bottom=1.-smoothstep(0.,8.,p.y-${SILL}.);
                color=mix(color,vec3(.83,1.,.91),bottom);
                extra*=.119+.52*stripe+.83*bottom;
            }
            color=mix(dayColor,color,dusk);
            extra=mix(dayExtra,extra,dusk);
        }
        rough=.2;
    } else if(mat==BRASS || mat==GOLD || mat==BRONZE || mat==SEAL) {
        color=vec3(.83,.475,.142);
        rough=.31; metal=.75;
        if(mat==BRONZE) {
            color=vec3(.51,.30,.134);
            rough=.47;
            float rib=unitLine(st.x*16.,.029,max(.001,fwidth(st.x)*16.));
            color=mix(color,vec3(.93,.63,.25),rib);
        } else if(mat==GOLD || mat==SEAL) {
            color=mat==GOLD?vec3(1.,.656,.2):vec3(1.,.79,.35);
            rough=mat==GOLD?.18:.10;
            extra=mat==SEAL?1.94:.082;
            if(dusk>0. && mat==SEAL)color=mix(color,vec3(.134,1.,.643),dusk);
        }
        if(dusk>0. && mat!=SEAL){
            vec3 dayColor=color;
            float dayExtra=extra;
            color*=vec3(.52,.72,.83);extra*=.23;
            if (p.z>31. && p.z<47. && p.y>108.) {
                float r=length(vec2(p.x,p.y-${ROSE}.));
                float ring=1.-smoothstep(1.,4.,abs(r-13.));
                extra+=ring*.16;
                color=mix(color,vec3(.87,.792,.574),.52*ring);
                if(r<8.) {
                    float inner=1.-smoothstep(4.,8.,r);
                    color=mix(color,vec3(.168,.88,.72),.76*inner);
                    extra+=inner*1.41;
                }
            }
            color=mix(dayColor,color,dusk);
            extra=mix(dayExtra,extra,dusk);
        }
    } else if(mat==RECESS || mat==CLERESTORY || mat==FABRIC || mat==SLATE || mat==IRON){
        color=mat==SLATE?vec3(.21,.195,.173):vec3(.018,.033,.026);
        // A ring of clerestory windows sits between the 28 marble
        // supports of each dome. Repeat the small leaded diamond panes.
        if(mat==CLERESTORY && up<.1){
            vec2 sash=st*vec2(28.,1.);
            vec2 cut=sash*vec2(2.,1.19);
            float lead=panel(vec2(cut.x+cut.y,cut.x-cut.y),vec2(.046));
            float bar=unitLine(sash.x*3.,.039,max(.001,3.*fwidth(sash.x)));
            float fragmentLight=hash(floor(vec2(cut.x+cut.y,cut.x-cut.y)));
            float border=1.-smoothstep(.23,.32,st.y);
            vec3 pane=mix(vec3(.036,.069,.08),vec3(.17,.198,.167),fragmentLight);
            float metalwork=max(border,max(lead*.72,bar));
            color=mix(pane,vec3(.71,.408,.13),metalwork);
            color*=.59+.41*smoothstep(.03,.22,1.-st.y);
            if(dusk>0.)lamps=vec3(.98,.42,.124)*(.19+fragmentLight*.26)*(1.-metalwork);
            rough=.21;spec=.163;metal=.41*metalwork;
        }
        if(mat==FABRIC)color=vec3(.014,.123,.075)*(.8+.24*sin(uv.x*6.));
        rough=.42;
    } else if(mat==COPPER){
        color=mix(vec3(.027,.077,.065),vec3(.134,.268,.185),.27+grain(uv*.61)*.52);
        rough=.39;metal=.53;
        float rib=unitLine(st.x*12.,.039,max(.0001,fwidth(st.x)*12.));
        color=mix(color,vec3(.24,.34,.19),rib);
    } else if(mat==GLASS){
        color=vec3(.012,.024,.028);
        color+=vec3(.49,.213,.079)*step(.89,seed);
        float lit=smoothstep(.487,.617,seed);
        rough=.166; spec=.168;
        // Recessed sash windows use the actual opening in metres. Project
        // the view through the glass onto a return, a curtain, then the room.
        if(abs(N.y)<.2 && pixel<.53){
            vec2 sight=vec2(dot(eye.xz,vec2(N.z,-N.x)),eye.y)/max(.15,-dot(N,eye));
            vec2 cloth=(local.xy+sight*.26)/wallSpan;
            vec2 room=(local.xy+sight*1.86)/wallSpan;
            vec2 edge=.5-abs(cloth);
            float px=pixel/max(1.,wallSpan.x);
            float close=1.-smoothstep(.08,.49,pixel);
            float returnWall=1.-smoothstep(-px,.01+px,min(edge.x,edge.y));
            float floorLight=smoothstep(.29,.91,-room.y);
            float backLight=1.-smoothstep(.09,.24,abs(room.x));
            vec3 roomColor=mix(vec3(.017,.024,.024),vec3(.084,.037,.012),lit);
            roomColor+=vec3(.052,.069,.086)*floorLight;
            roomColor+=vec3(.087,.043,.019)*backLight*lit;
            // Gather the silk at a slightly different width in each bay.
            float sling=.038+.17*hash(vec2(seed,7.9))+.22*square(cloth.y+.13);
            float curtain=1.-smoothstep(sling-px,sling+.011+px,edge.x);
            float fold=sin((edge.x-.91*sling)*105.+seed*2.);
            float folds=.76+(.26*fold-.17*square(fold))*(1.-smoothstep(.008,.054,px));
            vec3 silk=mix(vec3(.092,.126,.123),vec3(.381,.289,.182),step(.32,seed))*folds;
            vec3 pane=mix(roomColor,silk,curtain);
            pane=mix(pane,vec3(.202,.123,.052),returnWall);
            pane*=.41+.59*smoothstep(0.,.13,.5-abs(local.y)/wallSpan.y);
            color=mix(color,pane,close);
            lit*=mix(1.,(.52+.48*backLight)*(1.-.44*curtain)*(1.-.98*returnWall),close);
            spec+=.055*close;
        }
        if(dusk>0.) lamps=vec3(.44,.207,.061)*lit;
    } else if(mat==TILE || mat==AWNING || mat==SHINGLE) {
        if(mat==AWNING){
            color=mix(vec3(.213,.027,.018),vec3(.72,.575,.376),step(.77,fract(plane.x*1.17)));
        }else{
            color=mix(vec3(.123,.116,.11),vec3(.312,.159,.073),seed*seed);
            if(mat==SHINGLE)color=mix(vec3(.32,.297,.258),vec3(.59,.543,.477),seed);
            vec2 t=abs(N.x)>.21?vec2(p.z,p.x):p.xz;
            t/=vec2(.24,.31);
            t.x+=.5*mod(floor(t.y),2.);
            color*=1.-.36*panel(t,vec2(.081,.122));
            color*=.79+.37*grain(uv*.65);
        }
        rough=.77;
    } else if(mat==ROOF) {
        color=mix(vec3(.165,.146,.131),vec3(.595,.534,.482),seed);
        float edge=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
        color*=.63+.37*smoothstep(.003,.13,edge);
    } else if(mat==WALK || mat==STAIR){
        color=mix(vec3(.29,.248,.217),vec3(.55,.498,.44),seed);
        rough=.62;
        masonry=uv/vec2(2.8,1.43);
        if(mat==STAIR) color*=1.012+.1*up;
    } else if(mat==GRASS || mat==LEAF){
        color=mix(vec3(.04,.073,.017),vec3(.233,.268,.073),seed);
        color*=.58+.52*grain(uv*1.3)+.35*grain(uv*.12);
        if(mat==LEAF) color*=.59;
        rough=1.;
    } else if(mat==WATER){
        ripples=vec2(grain(p.xz*vec2(1.42,3.23)),grain(p.zx*vec2(5.32,1.29)))-.5;
        ripples+=.31*(vec2(grain(p.zx*.68),grain(p.xz*.87))-.5);
        R=reflect(eye,normalize(N+vec3(ripples.x,.0,ripples.y)*.089));
        color=vec3(.006,.039,.028)*(.87+.34*grain(uv*.47));
        rough=.143;spec=.123;
    } else if(mat==LAMP) {
        color=vec3(1.,.72,.31); extra=.56;
        if (dusk>0.) {
            vec3 dayColor=color;
            float dayExtra=extra;
            if(max(abs(p.x),abs(p.z))<208. || (p.z<308. && p.z>202. && abs(p.x)<23.))color=vec3(.83,.953,1.);
            extra=3.25;
            color=mix(dayColor,color,dusk);
            extra=mix(dayExtra,extra,dusk);
        }
    } else if(mat==SAND){
        color=mix(vec3(.274,.147,.068),vec3(.61,.428,.235),grain(p.xz*.26));
        rough=.965;
    } else if(mat==BARK) {
        // A periodic fluted grain travels around each tapered limb.
        vec2 flow=vec2(cos(st.x),sin(st.x));
        float bend=grain(flow*2.3+st.y*.19);
        float flake=grain(flow*29.+vec2(.5*st.y,3.1*bend));
        float groove=grain(flow*9.41+vec2(1.7*bend,st.y*.19));
        color=mix(vec3(.047,.028,.018),vec3(.221,.137,.076),
            (.08+.72*groove+.24*flake)*smoothstep(2.64,7.,p.y));
        float moss=grain(p.xz*.75+p.y*.19)*smoothstep(.31,.82,N.y)*.76;
        color=mix(color,vec3(.081,.122,.031),.82*moss);
        color*=mix(.46,1.,smoothstep(3.,5.42,p.y));
        rough=.98;spec=.012;
    }
    float relief=mottling(uv,pixel);
    if(mat==STONE || mat==HOUSE || mat==STAIR || mat==ROOF || mat==WALK) {
        masonry.x+=.5*mod(floor(masonry.y),2.);
        color*=1.-.16*panel(masonry,vec2(.009,.016));
        color*=1.+.052*(hash(floor(masonry))-.5)*(1.-smoothstep(.4,1.7,pixel));
    }
    color*=1.+(mat==PALACE?.123:.239)*relief;
    // The palace sits in a shaft of light. Darker cloud shadows pass
    // over the west and eastern districts, at the scale of the cloud bank.
    vec2 shadowXZ=p.xz-sun.xz*p.y/sun.y;
    float clearing=1.-smoothstep(195.,910.,length(shadowXZ*vec2(.97,.68))+142.*(grain(shadowXZ*.004)-.5));
    beam*=mix(.35,1.15,clearing);
    vec3 light=directLight(N,beam,ao);
    light+=vec3(.089,.058,.029)*ao*clearing*(1.-dusk);
    if(mat==PALACE){
        float side=pow(1.-max(0.,dot(-eye,N)),2.2);
        vec3 fill=vec3(.064,.067,.101)+vec3(.2,.165,.16)*side;
        vec3 night=vec3(.044,.095,.134)+vec3(.017,.223,.123)*exp2(-abs(p.x)*.078);
        light+=mix(fill,night,dusk);
        float crown=smoothstep(100.,430.,p.y);
        vec3 rim=mix(vec3(.47,.365,.22),vec3(.385,.206,.087)+vec3(1.24,.785,.427)*crown,dusk);
        light+=rim*max(0.,dot(N,sun))*beam;
    }else if(mat==MARBLE || mat==JAMB){
        light+=vec3(.086,.067,.048)*(1.-dusk);
        if(mat==JAMB) light+=vec3(.254,.13,.052)*exp(-abs(p.z-38.)*.15)*max(0.,N.x*sign(-p.x))*(1.-dusk);
    }
    float power=smoothstep(.28,1.,dusk);
    if(power>0.)light+=illumination(p,N,mat)*power;
    vec3 outgoing=color*light*(1.-.62*metal)+color*extra+lamps*power;
    float fresnel=pow(1.-max(0.,dot(N,-eye)),5.);
    float highlight=pow(max(0.,dot(R,sun)),mix(180.,6.,rough*rough));
    float disk=pow(max(0.,dot(R,sun)),mix(1600.,32.,rough*rough));
    vec3 mirror=mix(vec3(.26,.214,.171)*ao,skyAt(R,1.+rough*6.),smoothstep(-.24,.17,R.y));
    mirror*=mix(1.,mix(.12,1.,smoothstep(-.21,.24,R.y)),dusk);
    if(mat==WATER && poolMix>.0){
        vec4 clip=poolMatrix*vec4(p.x,1.52,p.z,1.);
        vec2 at=clip.xy/clip.w*.5+.5;
        float fade=smoothstep(0.,.021,min(min(at.x,at.y),min(1.-at.x,1.-at.y)));
        vec3 view=textureLod(poolMap,at+ripples*.011,0.).rgb;
        mirror=mix(mirror,view*view*7.,poolMix*fade);
        spec=.23;
    }
    beam*=mix(1.,.033,dusk);
    vec3 gloss=(mirror*(.47+.53*ao)+beam*vec3(1.4,1.,.64)*(highlight+disk*3.6));
    // Wet polished flagstones and pale roofs catch the low, obscured sun.
    float glint=smoothstep(.2,.94,N.y)*pow(max(dot(R,sun),.0),46.);
    if(mat==WALK || mat==ROOF || mat==STONE || mat==STAIR){
        outgoing+=glint*vec3(3.74,2.71,1.52)*beam*(.67+seed);
    }
    outgoing+=gloss*mix(vec3(spec+(.9-spec)*fresnel*(1.-rough)),color,metal);
    gl_FragColor=vec4(film(atmosphere(p,eye,outgoing)*.88),1.);
}`;
export const valleyVertex = `
varying vec3 p, n;
void main(){
    p=position;
    n=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
export const valleyFragment =
    lit +
    `
uniform sampler2D forest;
uniform float forestLoaded;
varying vec3 p,n;
void main(){
    vec3 eye=normalize(p-cameraPosition);
    vec3 N=normalize(n);
    vec3 a=texture2D(forest,p.xz/315.).rgb;
    vec3 b=texture2D(forest,mat2(.71,-.71,.71,.71)*p.xz/647.).rgb;
    // Use the same two octaves for canopy and scree so the transition
    // between the forest and the rock follows the disturbed slope.
    vec2 outcrop=p.xz+vec2(.28,-.56)*p.y;
    vec3 crag=texture2D(forest,outcrop/1310.).rgb;
    float scar=(crag.g-.29)*.69+(a.r-.29)*.36;
    float cold=smoothstep(385.,694.,p.y+scar*342.);
    float stony=smoothstep(.043,.29,1.-N.y+scar*.61)+cold;
    float mottling=clamp((a.g*.6+b.g*.4)-.26,-.28,.56);
    vec3 forestColor=mix(vec3(.079,.094,.026),mix(a*a,b*b,.31),forestLoaded);
    forestColor*=vec3(.63,.53,.59);
    vec3 stone=vec3(.196,.192,.19)*(.71+1.47*mottling+.82*scar);
    float crust=smoothstep(638.,821.,p.y+scar*457.+(N.y-.85)*430.);
    float drift=smoothstep(.21,.54,crag.g+.21*a.r+.19*b.g);
    stone=mix(stone,vec3(.677,.749,.822),crust*drift);
    vec3 mountain=mix(forestColor,stone,min(1.,stony));
    float r=length(p.xz);
    bool crosswise=abs(p.x)>abs(p.z);
    float side=crosswise?p.z:p.x;
    float phase=crosswise?sign(p.x)*2.1:sign(p.z)*.87;
    float t=max(0.,r-1050.);
    float bend=smoothstep(0.,370.,t)*(73.*sin(t*.007+phase)+126.*sin(t*.0027+phase));
    float width=mix(13.,5.2,smoothstep(1020.,1790.,r));
    float delta=abs(side-bend);
    float path=1.-smoothstep(width-1.,width+1.5,delta);
    float road=path*(1.-smoothstep(1640.,3070.,r));
    vec3 dust=mix(vec3(.41,.332,.24),vec3(.22,.18,.132),smoothstep(1060.,1850.,r));
    dust*=.82+.43*a.g+.24*b.g-.11*smoothstep(.09,.78,delta/width);
    mountain=mix(mountain,dust,road);
    float beam=sunVisibility(p,N)*mix(.66,1.,smoothstep(.05,.68,dot(N,sun)));
    float lightCloud=smoothstep(.155,.51,texture2D(forest,p.xz/4160.).g);
    vec3 color=mountain*directLight(N,beam*(.4+.61*lightCloud),.79);
    color+=cold*mountain*(.047+.679*max(0.,dot(N,sun)*beam))*vec3(.85,.9,1.);
    color+=(.012+scar*.041)*vec3(.486,.549,.69)*smoothstep(980.,3200.,r);
    color*=.52+.48*smoothstep(920.,966.,r);
    color*=mix(vec3(1.),vec3(.33,.54,.64),dusk);
    gl_FragColor=vec4(film(atmosphere(p,eye,color)*.9),1.);
}`;

// One depth-writing cutout per crown. Lift the top towards the zenith
// for overhead views while the foot stays rooted at its original position.
export const treeVertex = `
uniform vec3 sun;
uniform sampler2D canopyHeight;
attribute vec4 origin;
attribute vec4 volume;
varying vec2 st;
varying vec3 center, p;
varying float factor,dapple,exposure;
flat varying float kind;
void main(){
    kind=volume.y;
    center=origin.xyz+vec3(0.,origin.w*(kind>3.5?.5:.66),0.);
    vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
    vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec3 axis=mix(vec3(0,1,0),up,smoothstep(.16,.85,abs(viewMatrix[1][2])));
    vec3 offset=axis*(position.y*origin.w)+right*position.x*volume.x;
    p=origin.xyz+offset+vec3(0.,origin.w*.5,0.);
    float outer=smoothstep(924.,938.,length(center.xz));
    p+=right*outer*volume.x*position.y*(volume.z-.5)*.34;
    exposure=1.;
    if(outer>0.){
        vec2 extent=vec2(textureSize(canopyHeight,0))*6.;
        float rise=-32.;
        for(int i=0;i<9;i++){
            vec3 point=origin.xyz+sun*(9.+6.*float(i));
            float h=textureLod(canopyHeight,.5+point.xz/extent,0.).r;
            rise=max(rise,h-point.y-origin.w);
        }
        exposure-=outer*.88*smoothstep(-5.,4.,rise);
    }
    st=vec2(volume.w<.5?uv.x:1.-uv.x,uv.y);
    if (kind<3.5)
        st=clamp(st,.017,.983)*.5+vec2(mod(kind,2.),1.-floor(kind*.5))*.5;
    factor=volume.z;
    dapple=.47+.31*sin(.0093*center.x+.011*center.z)+
        .20*cos(.0372*center.z-.027*center.x)+.12*sin(.079*center.x-.12*center.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const leaves = `
uniform sampler2D profiles;
uniform sampler2D ash;
uniform float treesLoaded, ashLoaded;
flat varying float kind;
varying vec2 st;
vec4 canopy(vec2 uv){
    if((kind>3.5?ashLoaded:treesLoaded)<.5)
        return vec4(.24,.32,.135,1.-step(.408,length(uv-vec2(.5,.56))));
    return kind>3.5 ? texture2D(ash,uv,-.48):texture2D(profiles,st,-.87);
}
`;
export const treeFragment =
    lit +
    leaves +
    `
varying vec3 center,p;
varying float factor,dapple,exposure;
void main(){
    vec2 uv=kind>3.5?st:fract(st*2.);
    vec4 leaf=canopy(uv);
    if(leaf.a<.47) discard;
    vec3 eye=normalize(p-cameraPosition);
    float light=sunVisibility(center,vec3(0.,1.,0.))*exposure;
    light*=1.-dusk*smoothstep(920.,1042.,length(center.xz));
    vec3 n=normalize(p-center-eye*4.);
    float d=max(0.,dot(sun,n));
    float rim=pow(max(0.,dot(sun,eye)),6.);
    float tint=smoothstep(.0,.6,uv.y);
    vec3 color=leaf.rgb*leaf.rgb;
    color*=mix(vec3(.56,.55,.47),vec3(1.,.84,.68),factor);
    color*=mix(kind>3.5?.58:.19,.97,tint);
    if(kind>3.5) color*=vec3(1.51,1.09,.73)*mix(.83,1.43,factor);
    if(kind>4.5){
        float flower=smoothstep(.34,.51,leaf.g)*smoothstep(.46,.84,hash(floor(uv*39.)));
        vec3 petal=mix(vec3(.67,.092,.051),vec3(.98,.85,.66),step(.43,factor));
        color=mix(color,petal,flower);
    }
    float wild=smoothstep(920.,1042.,length(center.xz));
    float displayLight=(.16+d+.52*rim)*mix(1.,.92+dapple*1.5,wild);
    color*=vec3(.2,.238,.32)+vec3(.75,.53,.39)*light*displayLight;
    float rimEdge=smoothstep(.46,.96,uv.y)*light*rim;
    float detail=smoothstep(.18,.571,leaf.g);
    float rimTint=mix(.98,.22+detail*1.26,wild);
    color+=vec3(.365,.29,.091)*rimEdge*rimEdge*mix(.36,1.3,factor)*rimTint;
    color=mix(color,vec3(luma(color)),wild*.18);
    color*=mix(vec3(1.),vec3(.046,.083,.15),dusk);
    gl_FragColor=vec4(film(atmosphere(p,eye,color)*.94),1.);
}`;
export const treeShadow =
    leaves +
    `
void main(){
    if(canopy(kind>3.5?st:fract(st*2.)).a<.55) discard;
    gl_FragColor=vec4(1.);
}`;
