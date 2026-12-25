// All lengths are in radii. The crust is 27.5% of a diameter thick.
// There is no center mesh. The far wall is seen through the open cut.
export const innerRadius = 0.45;
export const openingDepth = 0.935;
const width = 0.147,
    fluting = 0.014;
export const overhang = (width + fluting) * 0.25;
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
vec4 excavate(vec3 point,vec3 p,vec2 uv,float mip) {
    if(p.z<${cutWindow.back} || p.y<${cutWindow.south} || p.y>${cutWindow.north}
        || p.x<${cutWindow.west} || p.x>${cutWindow.east}) return vec4(point,0.);
    // The same mip drives geometry in the base and refined atlases.
    vec4 d=textureLod(plates,uv,mip+1.7);
    vec2 q=p.xy*.88;
    float gate=smoothstep(${cutWindow.back},.71,p.z)*smoothstep(${cutWindow.south},-.36,p.y)*(1.-smoothstep(.512,${cutWindow.north},p.y));
    vec2 arc=q-vec2(.068,.258);
    float a=atan(-arc.y,-arc.x+.000001);
    float west=.498-length(arc)-.041*(1.-smoothstep(.19,1.19,a));
    vec2 corner=q-vec2(.148,.239);
    float bend=smoothstep(.006,.068,q.y);
    float right=mix(.118-.151*q.y-q.x,length(corner)-.226,bend);
    float north=.612-q.y-3.52*(q.x+.216)*(q.x+.216);
    float south=q.y+.238;
    float offset=.032*(d.z-.48)+.029*(d.w-.43);
    float bank=min(min(west,right),min(north,south));
    float pool=smoothstep(-.016,.056,bank+offset)*(1.-smoothstep(.438,.506,d.g));
    float t=pool*gate;
    if(t<.0001)return vec4(point,0.);
    // Roll the walls under the lip. Move the deepest part of each column
    // onto the lining. The cut ends there, leaving the center open.
    vec4 weight=1.-smoothstep(vec4(0.),vec4(.059),vec4(west,right,north,south)-bank);
    vec2 outer=arc/max(.001,length(arc));
    vec2 inner=mix(vec2(.986,.154),-corner/max(.001,length(corner)),bend);
    vec2 normal=(outer*weight.x+inner*weight.y+vec2(0.,weight.z-weight.w))/dot(weight,vec4(1.));
    float ribs=cos(128.*a+3.62*sin(a*37.)+offset*219.)*${fluting}*weight.x;
    float stepIn=smoothstep(.382,.494,t)*(1.-smoothstep(.566,.691,t));
    float lip=t*(1.-t)*(${width}+ribs)-.019*stepIn;
    vec2 wall=point.xy+normal*lip;
    // Bend toward the axis only where the outer lip overhangs the
    // inner sphere. The exit must lie entirely inside its silhouette.
    float inward=pow(1.+pow(length(wall)/.423,12.),-1./12.);
    vec2 foot=wall*inward;
    float bottom=sqrt(max(.001,${innerRadius}*${innerRadius}-dot(foot,foot)));
    point.xy=mix(wall,foot,smoothstep(.32,.901,t));
    point.z=mix(point.z,bottom,smoothstep(.0,.918,t));
    return vec4(point,t);
}
`;

// Solid walls have their own rock texture in XYZ, including the return
// under a projecting ledge. They stop at the opening in all three finishes.
export const inside = `
vec3 innerWall(vec3 base,vec3 q,Mineral m,float span,float depth) {
    float reveal=smoothstep(.002,.117,depth);
    float rust=field3(q*vec3(23.,29.,39.)+.613*m.chips);
    float distant=1.-smoothstep(.0021,.019,span);
    float flutes=field3(q*vec3(143.,173.,17.)+.39*rust)*distant;
    float shale=field3(q*vec3(64.,57.,177.)+.89*rust+.73*flutes)*distant;
    float seam=field3(q*vec3(181.,189.,228.)+.75*shale)*(1.-smoothstep(.0011,.0062,span));
    float grain=.88*shale+.456*rust+.483*seam+.34*m.mottling+.423*m.chips;
    float glint=0.;
    if(span<.0022){
        float fleck=field3(q*vec3(328.,573.,441.)+.95*flutes+.516*seam);
        float dust=field3(basis*q*951.+.894*fleck);
        float sparkle=fleck+.638*dust*(1.-smoothstep(.00042,.0011,span));
        glint=smoothstep(.297,.471,sparkle+.218*grain)*(1.-smoothstep(.00074,.0022,span));
        grain+=.322*sparkle*(1.-smoothstep(.00071,.0022,span));
    }
    float stratum=q.z-.176*q.x+.118*q.y+.028*rust+.009*seam;
    float face=smoothstep(-.103,.382,grain);
    float top=exp(-119.*abs(stratum-.818));
    float lower=exp(-166.*abs(stratum-.627));
    float slot=1.-smoothstep(.003,.019,abs(stratum-.789));
    float fold=field3(vec3(44.*q.xy,stratum*54.)+.61*rust)*(.114+.886*distant);
    float ledge=smoothstep(.086,.372,fold+.614*grain);
    float hot=exp(-8.7*length((q-vec3(-.025,-.117,.492))*vec3(.81,1.,.64)));
    float shade=(1.-.607*slot)*(.42+.483*face+.34*fold+.217*ledge);
    float fade=1.-.77*smoothstep(.322,.954,depth);
    if(mode<.5){
        vec3 bronze=mix(vec3(.202,.173,.153),vec3(.537,.389,.203),.34+grain*.41);
        float vein=smoothstep(.147,.391,grain+.469*fold);
        bronze+=vec3(.619,.453,.196)*(vein*.301+.249*top+.336*lower+.542*glint);
        return mix(base,bronze*(.69+.31*shade)*(.668+.726*fade),reveal);
    }
    float metal=step(1.5,mode);
    vec3 basalt=mix(vec3(.083,.137,.147),vec3(.268,.151,.109),1.-smoothstep(-.12,.32,q.y));
    vec3 stone=mix(basalt,vec3(.107,.164,.241),metal);
    stone*=shade*fade*(.731+.267*shale);
    stone+=vec3(.378,.327,.278)*max(0.,grain-.102)*fade;
    vec3 light=mix(vec3(.118,.746,.402),vec3(.116,.528,.673),metal);
    light=mix(light,vec3(1.,.501,.208),hot*(1.-metal));
    float dim=smoothstep(.054,.435,depth)*(.43+.47*face+.54*fold);
    stone+=light*dim*(.038+.223*lower+.283*top+.267*glint+.132*ledge);
    stone+=vec3(.56,.717,.76)*(top*.129+lower*.122)*shade;
    stone+=mix(vec3(.947,.408,.179),vec3(.129,.551,.527),metal)*hot*(.494+.413*face+.22*grain);
    stone*=.419+.581*distant;
    return mix(base,stone,reveal);
}
`;
