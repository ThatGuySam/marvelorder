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
    vec2 west=p.xy-vec2(-.533,.088);
    vec2 edgeDir=abs(vec2(west.x+.182*west.y,west.y-.19*west.x));
    float basin=max(max(edgeDir.x,edgeDir.y*.806),.678*edgeDir.x+.558*edgeDir.y)+.057*m.mottling+.018*chip;
    float old=1.-smoothstep(.121,.332,basin);
    float border=exp(-76.*abs(basin-.239));
    vec3 key=normalize(vec3(-.57,.79,.45));
    float fill=clamp(.5+.5*dot(radial,key),0.,1.);
    float facing=clamp(radial.z,0.,1.);
    float luster=pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),33.385);
    float face=1.-smoothstep(.23,.93,length(radial.xy-vec2(-.032,-.131)));
    float low=.609+.282*fill+.223*pow(1.-facing,2.)+.041*luster;
    low+=.011*(map.b-.56)+grain-.051*edge-.121*hair-.049*m.vein;
    low-=.156*face+(.102*old+.255*border)*smoothstep(.21,.67,p.z);
    vec3 bone=mix(vec3(.942,.966,1.),vec3(1.,.984,.965),fill)*low;
    float polish=smoothstep(.084,.943,.485+.173*dot(n,key)+.221*m.mottling+
                        .288*m.chips+.152*(map.a-.45)+.27*luster+.153*chip);
    vec3 gold=mix(vec3(.287,.179,.081),vec3(.942,.784,.514),polish);
    float foil=field3(p*vec3(55.,87.,103.)+m.chips*.527);
    vec3 R=reflect(vec3(0.,0.,-1.),normalize(mix(radial,n,.36)));
    float band=R.y-.317*R.x+.29*foil;
    float shine=exp(-8.*abs(band-.792))+.6*exp(-11.*abs(band+.518));
    gold+=vec3(.531,.357,.351)*(shine*.451+smoothstep(.63,.872,polish+.131*foil));
    // Tall reflected windows travel over the broken foil as it turns.
    // A polished ridge on either side stays attached to the rock.
    vec3 bevelN=normalize(mix(radial,n,.281)+.033*m.gradient);
    vec3 reflected=reflect(vec3(0.,0.,-1.),bevelN);
    float crease=reflected.x+.469*reflected.y+.078*foil-.041*chip;
    float sheet=smoothstep(.408,.469,crease)-smoothstep(.546,.626,crease);
    float rim=exp(-54.*abs(crease-.711))+exp(-31.*abs(crease-.219));
    float reflection=smoothstep(.663,.958,abs(reflected.y+.29*reflected.x));
    float edgeFlash=exp(-87.*abs(d-.464+.029*foil));
    float shadow=exp(-42.*abs(d-.419+.027*foil));
    float metalLight=.427*sheet+.49*rim+.083*reflection;
    gold*=.621+.16*polish-.106*shadow;
    gold+=vec3(1.,.919,.706)*(metalLight*(.885+.231*foil+.114*chip)+edgeFlash*(.194+.354*foil+.373*m.chips));
    // The lower face catches a second, narrower light source.
    float glint=reflected.x+.097*reflected.z+.074*foil+.055*chip;
    float flag=exp(-26.*abs(glint-.134))+exp(-64.*abs(glint-.269));
    float silver=smoothstep(.605,.864,-reflected.y);
    gold+=vec3(1.,.867,.589)*silver*(.238*rim+.764*flag)*(.714+foil+.712*chip);
    vec3 bright=max(gold-.868,0.);
    gold+=bright/(1.+5.6*bright)-bright;
    // Color the cut lips most strongly. The untouched top stays chalky.
    float grit=exp(-44.*abs(d-.506+.033*chip));
    float cut=1.-smoothstep(.47,.525,d);
    float gilt=clamp(cut+grit*(.41+.97*chip+.386*m.chips),0.,1.);
    float mouth=smoothstep(-.44,-.33,p.y)*(1.-smoothstep(.096,.262,p.x));
    float deep=(1.-smoothstep(.291,.465,d))*mouth;
    vec3 bronze=vec3(.193,.18,.147)+.045*map.b+.038*chip+grain;
    // Broken gold along the upper lip frames the shadow beneath.
    float neck=mouth*smoothstep(.363,.556,p.y)*smoothstep(.19,.46,p.z);
    deep=max(deep,(1.-smoothstep(.386,.504,d+.023*chip))*neck);
    // The wall to the west has a thin line of gilt in worn chalk.
    float westRim=smoothstep(.127,.312,-p.x)*smoothstep(-.32,-.051,p.y);
    gold=mix(gold,mix(vec3(.181,.151,.126),gold,polish),.53*westRim);
    // Most of the yellow metal sits in the two broad cuts. The little
    // western fractures reveal battered white stone with fine gilt edges.
    float wear=smoothstep(.303,.56,-p.x-.216*p.y)*(1.-smoothstep(.381,.693,p.y));
    vec3 chalk=bone*(.877+.203*chip+.268*m.chips);
    gold=mix(gold,chalk,wear*(.959-.32*polish*polish));
    vec3 metal=mix(gold,bronze,deep);
    metal+=vec3(.094,.073,.056)*grit;
    bone*=1.-.133*wall;
    return mix(bone,metal,max(gilt,wall*(.212+.24*chip)));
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
    float rear=1.-smoothstep(-.327,.032,p.z);
    float split=1.-smoothstep(.432,.526,mold);
    float rough=.139*dent+.131*tooth+.115*m.chips+.135*scratch;
    vec3 N=normalize(mix(normalV,n,.146+.233*side+.297*line)+.013*m.gradient);
    vec3 R=reflect(vec3(0.,0.,-1.),N);
    float incidence=clamp(N.z,.0,1.);
    float grazing=pow(1.-incidence,3.);
    vec3 key=normalize(vec3(-.53,.694,.548));
    float fill=clamp(.5+.5*dot(N,key),0.,1.);
    float cap=smoothstep(.568,.695,p.y+.079*stain-.086*p.x);
    float bronze=max(copper,cap*smoothstep(.11,.583,.478+.29*m.mottling-.11*p.x+.337*stain));
    float tarnish=smoothstep(.28,.62,stain+.289*m.chips+.237*m.mottling+.31*dent);
    vec3 steel=mix(vec3(.32,.412,.519),vec3(.683,.692,.645),.114+.382*fill+.08*stain);
    vec3 brass=mix(vec3(.684,.501,.407),vec3(.843,.739,.514),cap);
    vec3 pigment=mix(steel,brass,bronze);
    pigment=mix(pigment,vec3(.143,.293,.278),.178*tarnish);
    float patina=.042*m.mottling+.174*(map.b-.56);
    vec3 body=pigment*(.351+.633*fill+rough*.236+patina*.289);
    // An overhead window, lit walls to the left and cool bounce below.
    float pane=dot(R,normalize(vec3(-.287,.918,-.075)));
    float skylight=smoothstep(.843,.982,pane+.093*rough);
    float window=pow(max(0.,dot(R,normalize(vec3(-.673,.533,.436)))),32.);
    float band=exp(-27.*abs(R.y-.718-.158*R.x+.058*rough));
    float strip=exp(-38.*abs(R.x+.686-.164*R.y+.113*rough));
    float soft=pow(max(0.,dot(R,normalize(vec3(.612,.28,.82)))),11.);
    vec3 light=vec3(1.,.886,.637)*(.434*skylight+.254*window+.13*band+.099*strip);
    light+=vec3(.596,.897,.872)*(.188*soft+.17*grazing+.067*smoothstep(.433,.781,R.x));
    float roof=smoothstep(.186,.344,R.y)-smoothstep(.348,.421,R.y);
    float lamp=smoothstep(.886,.996,dot(R,normalize(vec3(-.887,.034,-.327)))+.083*rough);
    light+=vec3(1.,.913,.664)*lamp*.371+vec3(.761,.928,.886)*roof*.098;
    light+=vec3(.659,.919,.793)*.166*exp(-18.*abs(R.x-.882-.3*R.y));
    // The broad top window catches the crown of the casting. Small
    // dents break its edges. It stays above the viewer as the shell turns.
    float crown=dot(R,normalize(vec3(-.18,.98,-.079)));
    float x=abs(R.x+.046+.094*dent);
    float y=abs(R.z+.166+.085*stain+.105*dent);
    float panel=(1.-smoothstep(.473,.682,x))*(1.-smoothstep(.108,.312,y))*smoothstep(.537,.823,crown);
    light+=vec3(1.,.932,.733)*panel*.282;
    // The inset above the scored bands has a shadowed overlap with
    // the crown. Softer reflected light rolls across its upper edge.
    float join=p.y-.507+.064*p.x-.019*stain-.009*dent;
    float lock=smoothstep(.268,.604,p.z)*smoothstep(-.193,-.093,p.x)*(1.-smoothstep(.328,.564,p.x));
    float scarf=exp(-52.*abs(join))*lock;
    float rim=exp(-83.*abs(join-.032))*lock;
    float topLight=smoothstep(.53,.634,p.y)*smoothstep(.4,.79,normalV.y);
    light+=vec3(.195,.173,.166)*topLight*(.622+.584*rough)+vec3(.36,.263,.153)*rim;
    float seam=1.-smoothstep(.097,.236,map.a+rough*.131);
    body+=light*(.935+rough-.33*tarnish);
    body*=1.-.379*seam-.338*line-.21*bevel;
    float hammered=smoothstep(.453,.632,p.y)*smoothstep(.397,.617,p.z);
    float collar=exp(-28.*abs(p.y+.096*p.x-.521+stain*.13+.027*tooth));
    body*=1.-.421*collar*hammered;
    body=mix(body,vec3(.081,.122,.197)*(.998+.326*dent),.567*scarf);
    body+=copper*(vec3(.102,.065,.021)*(.6+.623*stain+dent)-vec3(.19,.112,.094)*tarnish);
    body+=vec3(.677,.662,.596)*exp(-89.*abs(mold-.544))*(.079+.184*tooth+.164*dent);
    body+=vec3(.982,.926,.831)*(.081*bevel+glint)*(.68+.276*fill+.532*rough);
    vec3 edge=vec3(.227,.173,.299)*(.367+.857*fill+.476*rough);
    edge+=light*(.15+.42*dent)+vec3(.63,.76,.74)*glint;
    vec3 trench=vec3(.071,.114,.221)*(.71+fill+rough);
    trench+=vec3(.071,.153,.139)*max(.0,dent+tooth-.064);
    // Variation in oxide remains on the same plate at every angle.
    float shadow=1.-smoothstep(-.19,.16,normalV.y-.081*normalV.x+.066*stain);
    body*=1.-.313*shadow;
    body+=vec3(.025,.049,.087)*shadow;
    body+=vec3(.069,.048,.014)*max(.0,normalV.y);
    float spillway=smoothstep(.236,.55,p.x)*smoothstep(.077,.184,p.y)*(1.-smoothstep(.461,.579,p.y))*
                  smoothstep(.141,.481,p.z);
    // A shadow beneath the overhanging silver shelf. It follows the
    // exposed bed and leaves the copper facing and the shelf untouched.
    float spall=smoothstep(.249,.541,stain*.46+.797*tooth+.743*dent);
    vec3 recess=vec3(.14,.196,.296)*(.834+fill*.346+.621*rough+.174*stain)+vec3(.168,.206,.244)*spall;
    body=mix(body,recess,spillway*(1.-smoothstep(.642,.777,opening)));
    float facing=smoothstep(.183,.411,p.z)*smoothstep(.402,.588,p.x);
    float throat=facing*smoothstep(-.26,-.098,p.y)*(1.-smoothstep(.039,.148,p.y));
    trench+=throat*vec3(.212,.361,.237)*(.932+.683*stain+.237*dent);
    float bounce=smoothstep(.31,.421,p.x)*(1.-smoothstep(.71,.921,p.x))*exp(-9.*abs(p.y-.076));
    body+=vec3(.094,.186,.122)*bounce*smoothstep(.21,.55,p.z);
    body+=copper*vec3(-.119,-.028,.027)*(.619+.337*stain);
    float salt=smoothstep(.3,.65,p.z)*(1.-smoothstep(.107,.322,p.x))*(1.-smoothstep(.33,.747,p.y));
    float bandLight=1.-smoothstep(.08,.276,abs(p.y-.061));
    body+=vec3(.01,.046,.034)*bandLight*(.694+.64*dent)*smoothstep(.182,.671,p.x);
    body+=vec3(.093,.1,.179)*salt*(1.-smoothstep(.038,.334,p.y));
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
        body+=vec3(.902,.808,.667)*line*stripArea*(1.13+rough);
    }
    // The overhead reflection moves across dents in the cast crown.
    float crownRough=.122*dent+.09*tooth+.178*stain;
    float skylightY=R.z+.302+crownRough;
    float skylightX=abs(R.x+.203+crownRough);
    float windowEdge=max(skylightX-.415,abs(skylightY)-.094);
    float bright=1.-smoothstep(-.066,.083,windowEdge);
    float facets=smoothstep(-.193,.293,stain+.89*dent+.349*tooth);
    float arch=smoothstep(.369,.561,p.y)*smoothstep(.29,.59,p.z);
    float reflection=bright*smoothstep(.61,.883,R.y);
    float incut=exp(-29.*abs(p.y-.56+.164*p.x-.084*stain-.039*dent));
    body*=1.-arch*(.011+.276*incut)*(1.-facets);
    body+=vec3(.829,.689,.412)*arch*facets*(.136+.505*incut);
    body+=vec3(.784,.803,.687)*reflection*(.703+.302*facets);
    // The western undercut reflects the blue interior. The edge of
    // the opposite slab catches a narrow amber reflection.
    float inner=smoothstep(.301,.549,p.z)*(1.-smoothstep(.539,.779,p.y));
    float hollow=inner*smoothstep(-.632,-.381,p.x)*(1.-smoothstep(-.28,-.132,p.x));
    float rimShade=hollow*smoothstep(-.026,.096,p.y+.046*dent);
    vec3 shade=vec3(.049,.111,.138)+vec3(.093,.129,.189)*facets;
    body=mix(body,shade,rimShade*(1.-.219*bevel));
    float upright=exp(-16.*abs(R.x+.533+.049*stain+.022*dent));
    float uprightMask=smoothstep(-.497,-.21,p.x)*(1.-smoothstep(.054,.321,p.x));
    float glimmer=inner*uprightMask*upright*smoothstep(.247,.31,p.y)*(1.-smoothstep(.387,.493,p.y));
    body+=vec3(.889,.621,.324)*glimmer*(.785+.241*dent);
    // Reflected light from the open channel fades below the stepped
    // panel and turns to a narrow edge at the foot of the copper plate.
    float apron=smoothstep(.192,.394,p.z)*smoothstep(.191,.379,p.x);
    float stepY=p.y+.142*p.x+.022*stain+.008*dent;
    float lower=apron*(1.-smoothstep(.054,.188,stepY))*smoothstep(-.17,-.069,stepY);
    vec3 skirt=vec3(.439,.549,.568)*(.909+.107*dent+.147*stain);
    body=mix(body,skirt,.922*lower*(1.-.511*bevel)*(1.-copper));
    trench=mix(trench,skirt,.377*lower);
    float dusk=apron*smoothstep(-.265,-.134,p.y)*(1.-smoothstep(-.118,.033,p.y));
    float stripRim=smoothstep(.278,.515,p.x)*smoothstep(-.213,-.039,p.y);
    body+=vec3(.124,.167,.129)*dusk*(.267+.463*facets);
    body+=vec3(.989,.946,.811)*stripRim*glint*.31;
    float west=smoothstep(.306,.614,p.z)*(1.-smoothstep(-.638,-.553,p.x+.072*dent))*smoothstep(-.803,-.697,p.x);
    body+=vec3(.277,.417,.227)*west*smoothstep(-.189,.211,p.y)*(1.023-.324*tooth);
    float bottom=smoothstep(.416,.791,p.z)*(1.-smoothstep(-.307,-.153,p.y));
    body=mix(body,vec3(.058,.069,.148)+vec3(.094,.11,.108)*facets,.673*bottom);
    // Roll bright reflections off gradually without losing the silver.
    float edgeLight=exp(-86.*abs(mold-.532))*smoothstep(.095,.461,map.r);
    body+=vec3(.751,.892,.921)*rear*edgeLight*(.16+.25*fill+.36*rough);
    body+=vec3(.06,.082,.084)*rear*max(0.,tooth+m.mottling-.091);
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
    float rear=1.-smoothstep(-.224,.138,p.z);
    float exposure=.256+.551*gap+.194*wall+rear*(.392+.287*gap);
    float flare=energy*energy*(.211+.23*clarity)+vein*(.219+.217*clarity);
    float strand=core*(.172+.648*clarity)*(.703+.788*fine);
    vec3 jade=vec3(.142,.924,.201)*flare+vec3(.448,1.,.209)*strand;
    vec3 teal=vec3(.058,.621,.562)*flare+vec3(.341,.968,.732)*strand;
    // The long rear faults receive light from below, strongest at
    // their broken edges. The distance map also drives the displacement.
    float seam=exp(-27.*abs(opening-.46+.018*fold));
    float leak=rear*(.32+.797*seam)*smoothstep(.246,.678,energy+.22*veil);
    jade+=vec3(.096,.348,.107)*leak*(.442+clarity);
    teal+=vec3(.054,.462,.391)*leak*(.459+clarity);
    float source=mix(.787,1.371,rear);
    return mix(jade,teal*.625,metal)*exposure*source;
}
`;
