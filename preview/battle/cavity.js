// The raised edges shelter a single chamber beneath the long fracture.
// Cut along the axis of the matched photograph. A radial scale would
// shrink the opening and displace the visible rim, even looking head-on.
export const maxDrop = 0.284;
// Both lateral axes use a weighted unit direction and t*(1-t) <= .25.
const width = 0.153,
    fluting = 0.013;
export const overhang = (width + fluting) / 4;
export const cutWindow = {
    west: -0.57,
    east: 0.51,
    south: -0.56,
    north: 0.71,
    back: 0.55,
};

export function nearCut({ min, max }) {
    return (
        max.z >= cutWindow.back &&
        max.x >= cutWindow.west &&
        min.x <= cutWindow.east &&
        max.y >= cutWindow.south &&
        min.y <= cutWindow.north
    );
}

export const excavation = `
// The continuous ridge breaks into a rock shelf at the lower bend.
float shelfEdge(float a){
    float ridge=1.-smoothstep(.014,.223,abs(a-.28));
    float chip=sin(56.*a+1.319*sin(8.*a));
    return .428-.027*ridge-.024*smoothstep(.495,.94,a)+.009*chip+.002*sin(174.*a);
}
vec4 recess(vec3 p,vec2 uv,float mip) {
    if(p.z<${cutWindow.back} || p.y<${cutWindow.south} || p.y>${cutWindow.north}
        || p.x<${cutWindow.west} || p.x>${cutWindow.east}) return vec4(0.);
    // Read a coarser level of the geometric field, independent of 4K arrival.
    vec4 d=textureLod(plates,uv,mip+2.);
    vec2 q=p.xy*.88;
    float gate=smoothstep(${cutWindow.back},.71,p.z)*smoothstep(${cutWindow.south},-.36,p.y)*(1.-smoothstep(.52,${cutWindow.north},p.y));
    // Turn the inner wall under the ribbed western shelf. Keep a thinner
    // partition beneath the broken eastern ledge.
    vec2 arc=q-vec2(.068,.258);
    float a=atan(-arc.y,-arc.x+.000001);
    float west=.498-length(arc)-.041*(1.-smoothstep(.19,1.19,a));
    vec2 corner=q-vec2(.148,.239);
    float bend=smoothstep(-.006,.062,q.y);
    float right=mix(.114-.151*q.y-q.x,length(corner)-.226,bend);
    float north=.612-q.y-3.52*(q.x+.216)*(q.x+.216);
    float south=q.y+.238;
    float offset=.031*(d.z-.48)+.023*(d.w-.43);
    float bank=min(min(west,right),min(north,south));
    float pool=smoothstep(-.004,.071,bank+offset)*(1.-smoothstep(.429,.509,d.g));
    float vault=.966-.257*smoothstep(.169,.504,length(q-vec2(-.179,.121)));
    vault=clamp(vault+.107*(.51-d.z)+.058*(.46-d.w),0.,1.);
    float bankAngle=smoothstep(-.32,.075,a)*(1.-smoothstep(.966,1.23,a));
    float shelf=smoothstep(-.035,.012,length(arc)-shelfEdge(a)-offset);
    vault-=.157*shelf*bankAngle;
    float seam=(1.-smoothstep(.174,.374,d.r))*smoothstep(-.395,-.238,p.x)*(1.-smoothstep(.243,.484,p.x));
    float t=pool*gate;
    // Return the rock beneath the lip, so only an oblique view reveals
    // the underside. Blend directions at the bends to avoid jagged corners.
    vec4 weight=1.-smoothstep(vec4(0.),vec4(.059),vec4(west,right,north,south)-bank);
    vec2 outer=arc/max(.001,length(arc));
    vec2 inner=mix(vec2(.986,.154),-corner/max(.001,length(corner)),bend);
    vec2 normal=(outer*weight.x+inner*weight.y+vec2(0.,weight.z-weight.w))/dot(weight,vec4(1.));
    float ribs=cos(128.*a+3.62*sin(a*37.)+offset*219.)*${fluting}*weight.x;
    float ledge=smoothstep(.461,.607,t)*(1.-smoothstep(.656,.836,t));
    float width=t*(1.-t)*(${width}+ribs)-.014*ledge;
    // Leave the narrow diagonal seam open as it joins the deeper cut.
    width*=1.-.839*seam;
    float cut=gate*mix(.568*seam,vault,pool);
    // The mineral seam continues beyond the exposed chamber. Only the
    // shading weight differs between finishes, never the vertex position.
    return vec4(normal*width,${maxDrop}*cut,mix(cut,t*vault,mode));
}
`;

export const inside = `
// Turn the same stone under the rim. Sample the cut faces in 3D, across
// the depth of the opening, to avoid pulling streaks off the surface map.
vec3 innerWall(vec3 base,vec3 q,vec4 map,Mineral m,float span,float depth) {
    float reveal=smoothstep(.001,.103,depth);
    float rust=field3(q*vec3(23.,29.,39.)+.613*m.chips);
    float flutes=field3(q*vec3(143.,173.,17.)+.39*rust);
    float shale=field3(q*vec3(64.,57.,177.)+.89*rust+.73*flutes);
    float nearView=1.-smoothstep(.0011,.0062,span);
    float seam=field3(q*vec3(181.,189.,228.)+.75*shale)*nearView;
    float grain=.88*shale+.456*rust+.483*seam+.34*m.mottling+.423*m.chips;
    // Finer crystals and erosion detail appear only as they resolve.
    float glint=0.;
    if(span<.0022){
        float fleck=field3(q*vec3(328.,573.,441.)+.95*flutes+.516*seam);
        float dust=field3(basis*q*951.+.894*fleck);
        float sparkle=fleck+.638*dust*(1.-smoothstep(.00042,.0011,span));
        glint=smoothstep(.297,.471,sparkle+.218*grain)*(1.-smoothstep(.00074,.0022,span));
        grain+=.322*sparkle*(1.-smoothstep(.00071,.0022,span));
    }
    float stratum=q.z-.176*q.x-.059*q.y+.007*rust+.002*seam;
    float face=smoothstep(-.103,.382,grain);
    float top=exp(-114.*abs(stratum-.726));
    float edge=exp(-216.*abs(stratum-.611));
    float seamLight=exp(-116.*abs(stratum-.623));
    float slot=1.-smoothstep(.003,.018,abs(stratum-.714));

    float floorDepth=smoothstep(.621,.894,depth+.062*rust+.038*m.chips);
    if(mode<.5){
        float pale=1.-smoothstep(.293,.451,map.r+.019*m.chips);
        float flare=field3(vec3(q.x-q.y*.71,q.y*.146,q.z-.266*q.y)*183.+.836*rust);
        // A cool, shadowed recess interrupted by veins in the cut gold.
        float vein=smoothstep(.163,.409,grain+.469*flare);
        float chamber=smoothstep(.063,.403,depth);
        vec3 metal=vec3(.297,.265,.241)*(1.354+.213*flutes+.272*shale);
        metal+=vec3(.652,.499,.272)*vein*(.228+.212*top+.136*edge+.094*seam);
        metal*=1.-.07*chamber;
        metal+=vec3(.038,.042,.037)*grain;
        float fissure=exp(-84.*abs(stratum-.681+.022*flutes));
        metal+=vec3(.114,.071,.037)*fissure*vein+vec3(.335,.257,.123)*glint*vein;
        float bounce=.041-.032*smoothstep(.01,.32,depth)*(1.-floorDepth);
        float side=smoothstep(.117,.381,depth)*(1.-floorDepth);
        float sideLight=smoothstep(-.142,.412,flutes+.476*rust+.361*shale);
        vec3 stone=base*(1.+bounce*reveal-side*(.075-.12*sideLight-.043*grain));
        stone+=vec3(.092,.064,.03)*side*(glint+top*vein);
        return mix(stone,metal,reveal*pale*.67);
    }

    float y=q.y+.063*m.mottling;
    float warm=1.-smoothstep(-.087,.401,y);
    vec3 light=mix(vec3(.217,.573,.652),vec3(1.,.516,.182),warm);

    vec2 delta=q.xy-vec2(.068,.258);
    float arc=atan(-delta.y,-delta.x+.00001);
    float r=length(delta)+.048*(1.-smoothstep(.19,1.19,arc));
    float west=smoothstep(.33,.45,r)*(1.-smoothstep(1.337,1.57,arc));
    west*=smoothstep(-.47,-.18,arc);
    float worn=smoothstep(-.063,.305,flutes+.53*rust+.414*shale);
    float occlusion=1.-smoothstep(.657,.859,depth+.073*flutes+.062*rust+.024*seam);
    vec3 basalt=vec3(0.);
    if(occlusion>0.){
        basalt=mix(vec3(.036,.078,.081),vec3(.194,.13,.099),warm);
        basalt*=.637+.563*face+.358*flutes;
        basalt+=vec3(.299,.242,.217)*max(.0,grain-.064)*(.622+depth);
        basalt*=1.-.594*slot;
        float edgeGlow=(.122*seamLight+.35*edge+.397*top)*(.263+.82*face+.277*shale);
        basalt+=light*edgeGlow+vec3(.142,.107,.068)*top;
        basalt+=light*(.586+.171*rust)*depth*depth;
        basalt+=light*.263*smoothstep(.358,.639,grain+.39*flutes);
        // Slender supports descend into shadow beside the ribbed shelf.
        float phase=arc*31.+.196*sin(arc*21.)+.054*rust+(q.z-.77)*1.428;
        float stripe=fract(phase);
        float facet=1.-smoothstep(.151,.215,abs(stripe-.52));
        float wear=field3(vec3(phase*5.,q.z*12.,8.9));
        float chip=exp(-42.*abs(stripe-.316))*(1.-smoothstep(.001,.011,span));
        basalt*=1.+west*(.579*facet+.535*wear-.368);
        basalt+=vec3(.275,.201,.167)*west*chip*(.683+worn);
        float lower=exp(-121.*abs(depth-.655+.137*rust+.041*seam));
        float fillet=exp(-84.*abs(depth-.519+.137*rust+.047*seam));
        basalt*=1.-.617*fillet;
        basalt+=light*lower*(.132+.574*worn);
        basalt*=1.05+.174*wear+.387*worn;
        float crevice=exp(-43.*abs(stratum-.771-.071*flutes));
        basalt*=1.-.44*crevice;
    }
    // The floor receives reflected amber light under the opening. The
    // inner face of the cliff cuts in front of the little chain of vents.
    vec2 o=q.xy-vec2(-.282,.16);
    float fire=exp(-21.*length(o*vec2(1.,.873)));
    vec3 air=mix(vec3(.013,.146,.166),vec3(.384,.222,.134),warm);
    float channel=field3(vec3(q.xy*vec2(19.,51.),q.z*17.)+.46*rust+.18*seam);
    float bend=q.x+.081+.048*cos(14.*q.y)+.046*rust+.109*channel;
    float jade=exp(-16.*abs(bend));
    vec3 farColor=mix(vec3(.046,.289,.216),vec3(.677,.372,.223),warm);
    farColor*=1.3+.181*channel+.111*grain;
    vec3 floor=mix(base*vec3(.952,.97,.91),farColor,.132);
    floor+=.261*air;
    floor=mix(floor,vec3(.098,.417,.296)*(.956+.16*rust),.55*jade);
    floor+=vec3(1.,.904,.551)*fire*(.271+.541*shale+.161*seam);
    float flareLine=exp(-126.*abs(o.y+.019*rust-.153*o.x));
    floor+=vec3(.512,.387,.178)*fire*flareLine;
    // Trace the sight line through a backlit layer above the floor. This
    // moves more slowly than the rim, but faster than the bed behind it.
    vec3 eye=vec3(normalMatrix[0].z,normalMatrix[1].z,normalMatrix[2].z);
    float airDepth=.738-q.z;
    float clearance=smoothstep(.004,.109,airDepth)*smoothstep(.303,.727,eye.z);
    vec3 point=q+eye*(max(0.,airDepth)/max(.272,eye.z));
    float curl=field3(point*vec3(15.,17.,31.));
    float veil=field3(vec3(point.x+.29*point.y,point.y+.034*curl,point.z)*vec3(35.,112.,15.));
    float vapour=smoothstep(-.281,.316,.756*curl+.413*veil);
    float pillar=exp(-21.*abs(point.x+.178-.211*point.y+.094*curl));
    vec3 mist=mix(vec3(.113,.354,.356),vec3(.854,.658,.469),warm);
    mist+=vec3(.051,.206,.076)*pillar;
    floor=mix(floor,mist,clearance*(.084+.062*vapour));
    floor+=vec3(.181,.153,.118)*vapour*clearance*fire;
    // Green mineral vapour gives way to a copper bed below the hot point.
    float ember=1.-smoothstep(-.143,.164,q.y+.069*rust+.027*flutes);
    float copper=smoothstep(.045,.237,channel+.569*rust+.379*shale);
    floor=mix(floor,vec3(.788,.374,.276)*(.91+.51*channel+.12*grain),.526*ember*copper);
    float green=smoothstep(.207,.413,q.y)*(1.-smoothstep(.378,.491,q.y));
    float reed=exp(-41.*abs(q.y-.443-.836*q.x+.027*rust));
    floor=mix(floor,vec3(.166,.489,.292)*(.886+.354*shale),green*(.162+.352*reed));
    floor+=vec3(.562,.353,.291)*exp(-32.*abs(q.x+.121+.304*(q.y-.119)+.043*rust))*
        (1.-smoothstep(.136,.31,abs(q.y-.157)))*(.157+.36*shale);
    float ashen=r+.019*m.mottling+.015*rust+.014*grain;
    float scarp=smoothstep(.414,.447,ashen)*(1.-smoothstep(1.057,1.346,arc));
    floor*=1.-.149*scarp;
    floor+=light*.104*scarp*smoothstep(.078,.147,grain+.23*channel);
    floor*=.55+.45*(1.-smoothstep(.35,.617,q.y+.043*rust));
    floor+=vec3(.141,.103,.083)*smoothstep(.45,.774,grain+.41*channel);
    // Broken steps vanish in the shadow below the uppermost shelf.
    float bench=length(delta)+.039*(1.-smoothstep(.125,1.31,arc))+.019*channel+.023*rust+.023*shale;
    float rock=smoothstep(.359,.421,bench)*(1.-smoothstep(.978,1.37,arc));
    float toe=exp(-74.*abs(bench-.414+.016*flutes));
    floor*=1.-.154*rock;
    floor+=vec3(.277,.237,.138)*toe*worn;
    vec3 chamber=mix(floor,basalt,.751*occlusion);
    // Jagged bedrock interrupts the rows of supports near the pool.
    float crest=length(delta)-shelfEdge(arc)+.021*shale+.029*rust+.011*m.chips;
    float shelf=smoothstep(-.016,.019,crest)*(1.-smoothstep(.021,.113,crest));
    shelf*=smoothstep(-.31,.163,arc)*(1.-smoothstep(1.04,1.322,arc));
    float reflected=exp(-94.*abs(crest+.006));
    float spillover=exp(-21.*abs(arc-.814));
    vec3 ash=mix(vec3(.018,.063,.087),vec3(.201,.134,.102),warm);
    ash*=.941+.69*grain+.489*rust;
    ash+=light*(.116+.244*grain+.274*face+.181*flutes);
    ash+=vec3(.924,.762,.47)*reflected*(.132+.581*worn);
    ash+=light*spillover*(.573+.361*flutes);
    chamber=mix(chamber,ash,.411*shelf);
    chamber+=mix(light,vec3(.916,.843,.681),.47)*glint*(.048+.317*occlusion);
    return mix(base,chamber,reveal);
}
`;
