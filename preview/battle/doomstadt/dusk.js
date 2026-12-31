import { GUARDS, SILL, ROSE } from "./dimensions.js";

// A comparison with the dark tower on the Latveria posters. Relight
// exactly the same geometry, from the visitor's current position.
export const duskSky = `
vec3 twilight(vec3 d, vec3 radiance) {
    float altitude=smoothstep(-.05,.34,d.y);
    float toward=pow(max(dot(d,sun),0.),4.);
    float cloud=luma(radiance);
    vec3 sky=mix(radiance,vec3(cloud),.58)*vec3(.055,.058,.057);
    vec3 horizon=mix(vec3(.122,.134,.147),vec3(.966,.558,.241),toward);
    float warmth=(1.-altitude*.76)*(.52+.48*smoothstep(.058,.96,cloud));
    horizon+=vec3(.107,.128,.092)*(.29+toward)*(1.-altitude);
    return sky+warmth*horizon*min(1.,cloud*1.07+.024);
}`;
export const cityLights = `
// Distances to real pairs of lamps, with symmetry across the four walks.
// Falloff is evaluated in world metres at the fragment. No light per draw.
vec3 illumination(vec3 p,vec3 n,float mat) {
    vec2 q=abs(p.xz);
    float u=min(q.x,q.y),v=max(q.x,q.y);
    vec3 light=vec3(0.);
    vec3 ivory=vec3(.684,.872,1.);
    if(v>278. && v<858. && u<51. && p.y<27.) {
        float side=(p.z>q.x)?24.:16.5;
        vec3 delta=vec3(u-side,p.y-6.8,mod(v-311.+40.5,81.)-40.5);
        light+=vec3(1.,.61,.212)*118./(32.+dot(delta,delta));
    }
    if(p.z>195. && p.z<309. && p.y<8. && u<32.) {
        // Cool pools of light cross the foot of the principal stair.
        float d=mod(p.z-209.+12.,24.)-12.;
        vec3 strut=vec3(u-21.9,p.y-3.6,d);
        float spread=exp2(-.043*d*d);
        light+=ivory*(62./(20.+dot(strut,strut))+spread*.62)
               *(1.-smoothstep(19.,32.,u));
    }
    if(v>136. && v<242. && p.y<56.) {
        // Lamps on six stair landings and the bank of lights washing
        // the foot of the podium. The projected beam broadens as it rises.
        float stepIndex=clamp(floor((198.-v)/15.214),0.,2.);
        vec3 delta=vec3(u-28.,p.y-(13.5+stepIndex*12.),v-188.+stepIndex*16.);
        light+=ivory*mix(1.,.41,abs(n.z))*133./(12.8+dot(delta,delta));
        if(u<25. && v>152. && v<199.){
            float stair=abs(mod(v-153.,7.6)-3.8);
            light+=ivory*(.21+exp(-stair*1.3)*(.52+.39*u/25.));
        }
        vec3 wash=vec3(mod(u-44.+6.,12.)-6.,max(p.y-2.,0.),v-157.);
        float cone=1.-smoothstep(.42,1.,abs(wash.x)/(1.1+.32*wash.y));
        float beam=cone*62./(10.+dot(wash,wash));
        light+=ivory*beam*smoothstep(35.,43.,u)*(1.-smoothstep(116.,127.,u));
    }
    if(v<170. && p.y>35. && p.y<${SILL}.) {
        vec2 anchor=p.z>0.?vec2(${GUARDS[0].x}.,${GUARDS[0].z}.):vec2(${GUARDS[1].x}.,${GUARDS[1].z}.);
        vec3 plinth=vec3(q.x-anchor.x,p.y-36.,p.z-anchor.y);
        light+=ivory*155./(27.+dot(plinth,plinth));
        // Grazing light picks out the stone figures above the dark roofs.
        if (min(q.x,q.y)>100. && p.y>41.) {
            float edge=1.-smoothstep(12.,21.,length(plinth.xz));
            float rim=pow(1.-abs(n.z),1.9)+.63*max(0.,n.y);
            light+=edge*(vec3(.134,.21,.247)+vec3(3.28,2.66,1.33)*rim);
        }
        float front=abs(q.x*.38+p.z-133.);
        float edge=exp2(-front*.086-abs(p.y-36.)*.077);
        light+=ivory*edge*1.71*smoothstep(8.,24.,q.x)*max(n.y,.21);
        // Recessed floods along the leading curve of each slab. Their
        // diffuse beams spread across the upturned stone before dying out.
        float wash=exp2(-max(0.,p.y-41.)*.102)*smoothstep(26.,92.,q.x);
        if(mat==PALACE)light+=ivory*wash*17.*smoothstep(53.,87.,p.z+.42*q.x)*max(n.y,.0);
        vec3 portal=vec3(q.x,p.y-38.,p.z-45.);
        light+=vec3(.8,1.,.83)*247./(21.+dot(portal,portal));
    }
    if(p.z>20. && p.z<62. && q.x<46. && p.y>95.) {
        float r=length(vec2(p.x,p.y-${ROSE}.));
        float shell=exp2(-abs(r-19.)*.091);
        float bevel=smoothstep(18.,25.5,r)*(1.-smoothstep(25.5,30.,r));
        light+=vec3(.42,1.,.742)*.24*shell;
        light+=vec3(1.,.761,.48)*bevel*(.27+.21*n.y);
        float spill=length(vec3(p.x,p.y-${SILL}.,p.z-38.));
        light+=vec3(.74,1.,.83)*42./(10.+spill*spill);
    }
    return light;
}`;
