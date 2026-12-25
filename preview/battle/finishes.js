// The maps carry one distance to a break (green) and one light field
// (red). A raised plate covers the incision beneath it. Its own rim and
// return faces still catch gilding or polished steel at the same depth.
export const finishes = `
vec3 porcelain(vec3 p,vec3 n,vec3 radial,vec4 map,Mineral m,float wall,float opening) {
    float grain=.021*m.mottling+.023*m.chips;
    float d=opening+grain;
    float chip=field3(p*vec3(139.,46.,115.)+.63*m.mottling);
    float edge=exp(-32.*abs(d-.53));
    float hair=1.-smoothstep(.108,.296,map.a+grain);
    float old=1.-smoothstep(.139,.345,length((p.xy-vec2(-.529,-.044))*vec2(.91,.83)));
    vec3 key=normalize(vec3(-.57,.79,.45));
    float fill=clamp(.5+.5*dot(radial,key),0.,1.);
    float facing=clamp(radial.z,0.,1.);
    float luster=pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),20.);
    float face=1.-smoothstep(.23,.93,length(radial.xy-vec2(-.032,-.131)));
    float low=.586+.282*fill+.147*pow(1.-facing,2.)+.078*luster;
    low+=.053*(map.b-.56)+grain-.097*edge-.138*hair-.018*m.vein;
    low-=.133*face+.117*old*smoothstep(.21,.67,p.z);
    vec3 bone=mix(vec3(.942,.966,1.),vec3(1.,.984,.965),fill)*low;
    float polish=smoothstep(.113,.854,.358+.215*dot(n,key)+.351*m.mottling+
                        .539*m.chips+.287*(map.a-.45)+.24*luster+.393*chip);
    vec3 gold=mix(vec3(.251,.156,.069),vec3(.942,.784,.514),polish);
    gold+=vec3(.334,.311,.284)*smoothstep(.781,1.,polish);
    // Color the cut lips most strongly. The untouched top stays chalky.
    float grit=exp(-44.*abs(d-.506+.033*chip));
    float cut=1.-smoothstep(.47,.525,d);
    float gilt=clamp(cut+grit*(.41+.97*chip+.386*m.chips),0.,1.);
    float mouth=smoothstep(-.44,-.33,p.y)*(1.-smoothstep(.096,.262,p.x));
    float deep=(1.-smoothstep(.291,.465,d))*mouth;
    vec3 bronze=vec3(.19,.163,.14)+.045*map.b+.038*chip+grain;
    vec3 metal=mix(gold,bronze,deep);
    metal+=vec3(.094,.073,.056)*grit;
    bone*=1.-.27*wall;
    return mix(bone,metal,max(gilt,wall*(.39+.24*chip)));
}

// Broad softboxes roll over the casting in view space. Hammering, oxidation,
// brushed grooves and joins stay on the object while it turns underneath.
vec3 casting(vec3 p,vec3 normalV,vec3 n,vec4 map,Mineral m,float span,
             float opening,float side,float copper,float bevel,float glint) {
    float stain=field3(p*vec3(21.,27.,19.)+.48*m.mottling);
    float dent=field3(p*vec3(45.,148.,67.)+.42*stain);
    float tooth=field3(p*vec3(174.,86.,127.)+.57*m.chips);
    float scratch=0.;
    if(span<.0028){
        vec3 v=vec3(p.x,p.y-.118*p.x+.21*p.z,p.z);
        scratch=field3(v*vec3(26.,489.,132.)+.19*dent)*(1.-smoothstep(.00076,.0028,span));
        scratch+=.72*field3(v*vec3(72.,1161.,257.))*(1.-smoothstep(.0003,.00104,span));
    }
    float mold=opening+.017*m.mottling+.007*tooth;
    float line=exp(-63.*abs(mold-.527));
    float split=1.-smoothstep(.432,.526,mold);
    float rough=.139*dent+.131*tooth+.115*m.chips+.135*scratch;
    vec3 N=normalize(mix(normalV,n,.111+.213*side+.226*line)+.013*m.gradient);
    vec3 R=reflect(vec3(0.,0.,-1.),N);
    float incidence=clamp(N.z,.0,1.);
    float grazing=pow(1.-incidence,3.);
    vec3 key=normalize(vec3(-.53,.694,.548));
    float fill=clamp(.5+.5*dot(N,key),0.,1.);
    float cap=smoothstep(.405,.66,p.y+.068*stain-.1*p.x);
    float bronze=max(copper,cap*smoothstep(.11,.583,.478+.29*m.mottling-.11*p.x+.337*stain));
    float tarnish=smoothstep(.28,.62,stain+.289*m.chips+.237*m.mottling+.31*dent);
    vec3 steel=mix(vec3(.32,.412,.519),vec3(.683,.692,.645),.114+.441*fill+.08*stain);
    vec3 brass=mix(vec3(.695,.501,.407),vec3(.843,.739,.514),cap);
    vec3 pigment=mix(steel,brass,bronze);
    pigment=mix(pigment,vec3(.143,.293,.278),.31*tarnish);
    float patina=.042*m.mottling+.174*(map.b-.56);
    vec3 body=pigment*(.309+.691*fill+rough*.343+patina*.327);
    // An overhead window, lit walls to the left and cool bounce below.
    float pane=dot(R,normalize(vec3(-.32,.895,.31)));
    float skylight=smoothstep(.73,.97,pane+.071*rough);
    float window=pow(max(0.,dot(R,normalize(vec3(-.673,.533,.436)))),32.);
    float band=exp(-27.*abs(R.y-.718-.158*R.x+.058*rough));
    float strip=exp(-38.*abs(R.x+.686-.164*R.y+.113*rough));
    float soft=pow(max(0.,dot(R,normalize(vec3(.612,.28,.82)))),11.);
    vec3 light=vec3(1.,.886,.637)*(.402*skylight+.507*window+.275*band+.162*strip);
    light+=vec3(.596,.897,.872)*(.225*soft+.17*grazing+.067*smoothstep(.433,.781,R.x));
    float seam=1.-smoothstep(.097,.236,map.a+rough*.131);
    body+=light*(.935+rough-.33*tarnish);
    body*=1.-.31*seam-.226*line-.22*bevel;
    body+=vec3(.677,.662,.596)*exp(-89.*abs(mold-.544))*(.079+.184*tooth+.164*dent);
    body+=vec3(.982,.926,.831)*(.081*bevel+glint)*(.68+.276*fill+.532*rough);
    vec3 edge=vec3(.117,.173,.299)*(.367+.857*fill+.476*rough);
    edge+=light*(.15+.42*dent)+vec3(.63,.76,.74)*glint;
    vec3 trench=vec3(.053,.093,.173)*(.71+fill+rough);
    trench+=vec3(.071,.153,.139)*max(.0,dent+tooth-.064);
    // Variation in oxide remains on the same plate at every angle.
    float shadow=1.-smoothstep(-.19,.16,normalV.y-.081*normalV.x+.066*stain);
    body*=1.-.481*shadow;
    body+=vec3(.017,.037,.096)*shadow;
    body+=vec3(.061,.054,.026)*max(.0,normalV.y);
    // Two parallel rebates cross the long plate beside the gap. Their
    // bevels catch light at the same latitude from either side of the join.
    float stripArea=smoothstep(.224,.536,p.z)*smoothstep(-.131,-.082,p.x)*
                    (1.-smoothstep(.408,.484,p.x));
    if(stripArea>0.){
        float fold=.007*stain+.002*dent;
        float bandA=p.y+.054*p.x-.317+fold;
        float bandB=p.y-.007*p.x-.231+fold;
        float channel=min(abs(bandA),abs(bandB)+.122*(1.-smoothstep(.087,.142,p.x)));
        float under=1.-smoothstep(.004,.018+span,channel);
        float line=exp(-abs(bandA-.009)*192.)+exp(-abs(bandB-.008)*214.)*smoothstep(.123,.143,p.x);
        body*=1.-stripArea*under*.64;
        body+=vec3(.902,.808,.667)*line*stripArea*(.827+rough);
    }
    // Roll bright reflections off gradually without losing the silver.
    vec3 hot=max(vec3(0.),body-.847);
    body+=hot/(1.+5.31*hot)-hot;
    return mix(mix(body,trench,split),edge,side);
}

// Emerald light leaks through breaks and grazes the nearby rock. Its broad
// falloff and the much finer filaments resolve separately during a zoom.
vec3 current(vec3 p,vec4 map,Mineral m,float span,float opening,float wall,float metal) {
    float energy=map.r;
    if(energy<.032)return vec3(0.);
    float veil=field3(p*vec3(27.,41.,31.)+.38*m.mottling);
    float fold=field3(basis*p*99.+.928*veil);
    float fine=field3(p*311.+.474*fold)*(1.-smoothstep(.001,.0042,span));
    float clarity=smoothstep(.196,.778,.521+.729*veil+.357*fold+.161*fine);
    float vein=smoothstep(.598,.917,energy+.135*veil+.059*fold);
    float core=smoothstep(.827,.973,energy+.157*veil+.056*fine);
    float gap=1.-smoothstep(.453,.538,opening);
    float exposure=.351+.487*gap+.181*wall;
    float flare=energy*energy*(.211+.23*clarity)+vein*(.219+.217*clarity);
    float strand=core*(.172+.648*clarity)*(.703+.788*fine);
    vec3 jade=vec3(.119,.961,.243)*flare+vec3(.448,1.,.209)*strand;
    vec3 teal=vec3(.058,.621,.562)*flare+vec3(.341,.968,.732)*strand;
    return mix(jade,teal*.47,metal)*exposure;
}
`;
