import { illumination, flashUniforms } from "./plasma.js";
import { shards, plateShadows } from "./shards.js";
import * as T from "three";
export function surface(plates, uniforms) {
    if (!uniforms.flash) Object.assign(uniforms, flashUniforms(T));
    plates.wrapS = T.RepeatWrapping;
    plates.anisotropy = 2;
    const fields = `
 uniform sampler2D plates;
 uniform float mode;
 // Both finishes use the same physical cuts, even in close views.
 float fault(vec4 p){return min(p.y,p.x);}
 float hollow(vec3 q){
 return smoothstep(.34,.66,q.z)*(1.-smoothstep(.78,1.12,length((q.xy-vec2(-.54,-.06))/vec2(.222,.302))));
 }
 float relief(vec4 p,vec3 q){
 float d=fault(p);
 float land=smoothstep(.428,.536,d);
 float lip=exp(-abs(d-.527)*57.);
 float block=.009+.011*smoothstep(.44,.56,p.b)+.015*(p.b-.5);
 float broken=.022*sin(7.*q.y+4.*q.x)*cos(6.*q.x-2.*q.z)+.009*sin(14.*q.z-3.*q.x);
 return .845+.137*land+block+broken+.009*(p.a-.5)+.017*lip
 -.060*hollow(q)-.011*(1.-smoothstep(.17,.32,p.a));
 }`;
    const mesh = new T.Mesh(
        new T.SphereGeometry(1, 896, 448).rotateY(-Math.PI / 2),
        new T.ShaderMaterial({
            uniforms: {
                shadowAtlas: { value: plateShadows() },
                plates: { value: plates },
                ...uniforms,
            },
            vertexShader:
                fields +
                `
 varying vec2 st; varying vec3 normalV,worldP;
 void main(){
 st=uv;
 normalV=normalMatrix*normal;
 worldP=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position*relief(texture2D(plates,uv),position),1.);
 }`,
            fragmentShader:
                fields +
                `
 varying vec2 st; varying vec3 normalV,worldP;
 uniform float time,closeUp;
 uniform sampler2D shadowAtlas;
 ${illumination}
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float fuzz(vec2 p){
 vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
 }
 void main(){
 vec4 p=texture2D(plates,st);
 vec3 N=normalize(normalV);
 vec3 P=normalize(worldP);
 vec2 uv=st*vec2(4096,2048);
 float dust=(fuzz(uv*2.7)-.5)*(1.-smoothstep(.15,1.,length(fwidth(uv))));
 float grain=fuzz(uv*.78)+dust*.42-.5;
 float d=fault(p)+.023*grain;
 float a=p.a+.105*grain;
 float h=p.b+.09*grain;
 float land=smoothstep(.45,.521,d);
 float edge=exp(-abs(d-.48)*58.);
 float crack=(1.-smoothstep(.185,.33,a))*smoothstep(.18,.54,h);
 float bump=.022*land+.005*p.b+.002*p.a+.00028*grain-.00075*crack;
 vec3 n=normalize(N-vec3(dFdx(bump),dFdy(bump),0.)*min(850.,.205/max(.00001,length(dFdx(N)))));
 vec3 L=normalize(vec3(-.55,.76,mix(.48,-.02,mode)));
 float light=dot(n,L);
 float rim=pow(1.-clamp(N.z,0.,1.),3.);
 float spec=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),24.);
 vec2 shadowUV=vec2(P.z>0.?.25:.75,.5)+vec2(P.z>0.?P.x:-P.x,P.y)*vec2(.25,.5)*relief(p,P);
 float contact=texture2D(shadowAtlas,shadowUV).r;
 float occlusion=(.73+.27*smoothstep(.45,.55,d))*(1.-.22*crack);
 vec3 stone=mix(vec3(.58,.57,.56),vec3(1.,.985,.95),.42+h*.56+grain*.08);
 stone*=.71+.255*light+.065*a;
 stone+=.15*rim+.078*spec;
 float fleck=clamp(.36+.34*light+.36*grain+.32*(a-.5)+spec,0.,1.);
 vec3 metal=mix(vec3(.17,.10,.045),vec3(1.,.746,.345),fleck)+smoothstep(.61,.94,fleck)*vec3(.61,.63,.53);
 metal=mix(vec3(.21,.173,.15)+.15*h,metal,smoothstep(.10,.43,d+grain*.08));
 vec3 white=mix(metal,stone,land*(1.-edge*.34)*(1.-crack*.25))*occlusion;
 float depression=hollow(P);
 float front=smoothstep(.15,.75,P.z);
 float lower=1.-smoothstep(-.64,-.43,P.y-.39*P.x);
 float pocket=1.-smoothstep(.06,.22,length(P.xy-vec2(-.22,-.37)));
 float wall=1.-smoothstep(.36,.522,d);
 vec3 taupe=vec3(.223,.198,.174)+.175*h+.045*grain;
 white=mix(white,taupe,wall*(1.-lower)*(1.-pocket)*front*.94);
 white=mix(white,stone*(.83-.31*edge-.23*wall),depression);
 white*=1.-.23*exp(-abs(d-.537)*31.)-.125*sin(3.14159*depression);
 white+=vec3(1.,.79,.47)*edge*max(0.,grain+.105)*(1.-depression);

 // Porcelain continues down the walls of the broader exposed basin.
 float shellCover=smoothstep(.466,.54,p.x+.015*grain)*front;
 white=mix(white,stone*(.84+.16*land-.13*edge-.19*depression+.02*grain),shellCover*.94);
 white*=.98-.155*crack-.13*(1.-smoothstep(.48,.565,d));
 white+=.08*vec3(1.,.992,.985)*smoothstep(.02,.85,N.y);
 // Continental shelf, oxidized metal, ice and clouds.
 float belt=P.y+.18*sin(P.x*6.+P.z*3.)+.21*(h-.5);
 vec3 rock=mix(vec3(.56,.33,.35),vec3(.81,.69,.57),smoothstep(.21,.53,h));
 rock=mix(rock,vec3(.12,.38,.19),smoothstep(.46,.68,h));
 rock=mix(rock,vec3(.045,.39,.48),smoothstep(.58,.75,h));
 vec3 ice=vec3(.98,.938,.905);
 rock=mix(rock,ice,smoothstep(.53,.78,abs(belt)+.26*(a-.43)));
 float striation=sin(uv.y*.42+uv.x*.13+14.*h);
 float ribs=smoothstep(.1,.9,sin(uv.y*.63+uv.x*.23+3.*h));
 vec3 bed=mix(vec3(.032,.067,.083),vec3(.12,.61,.56),smoothstep(.34,.76,h));
 bed=mix(bed,vec3(.77,.38,.16),(1.-smoothstep(-.25,.35,P.y))*smoothstep(-.72,-.18,P.x));
 bed*=.62+.26*ribs+.43*a;
 vec3 color=mix(bed,rock,land)*(occlusion+.023*striation);
 vec2 cloudUV=st+vec2(.006*sin(P.y*14.+h*2.),.0007*striation);
 vec4 clouds=texture2D(plates,cloudUV);
 float veil=smoothstep(.58,.79,clouds.b*.57+clouds.a*.59+.16*abs(P.y)+.08*grain);
 color=mix(color,ice,veil*land*.84);
 float ocean=1.-smoothstep(.037,.116,abs(P.x+.795-.13*P.y*P.y+.061*(h-.5)));
 color=mix(color,vec3(.023,.63,.73)+.23*vec3(a),ocean*front*land*.89);
 float sun=smoothstep(-.16,.40,dot(N,L));
 color*=.082+sun*(.47+.48*max(light,0.));
 color+=vec3(.08,.83,1.)*rim*(.038+sun*.24)+.10*spec*sun+vec3(.05,.74,1.)*exp(-9.*N.z)*sun;
 float lights=smoothstep(.955,1.,hash(floor(uv*.69)))*smoothstep(.59,.8,p.a)*smoothstep(.47,.62,h);
 color+=vec3(1.,.39,.1)*lights*(1.-sun);
 // Rib cage under the channel and a warm pool at the exposed core.
 float basin=(1.-land)*smoothstep(.43,.82,P.z);
 vec2 delta=P.xy-vec2(.04,.29);
 float radial=length(delta)+.023*(a-.5)+.009*grain;
 float slat=smoothstep(.42,.55,sin(atan(P.y-.29,P.x-.04)*125.+grain+2.*sin(radial*21.)));
 float band=smoothstep(.40,.426,radial)*(1.-smoothstep(.49,.512,radial))*smoothstep(.04,.41,h)*smoothstep(-.48,.07,-P.y);
 vec3 inner=mix(vec3(.075,.22,.19),vec3(.72,.42,.23),1.-smoothstep(-.17,.34,P.y+grain*.085));
 color=mix(color,inner*(.51+.52*h+.39*a+.35*grain),basin*(1.-smoothstep(.4,.54,radial)));
 color=mix(color,vec3(.116,.148,.14)*(.22+slat*1.27+.5*a),basin*band);

 // Sediment ridges and mineral veins in the recessed floor.
 float ore=fuzz(uv*.12+5.*h)+.5*fuzz(uv*.57)+.2*grain;
 color*=1.+basin*(.52*(ore-.72)+.34*(a-.5));
 color*=1.-basin*.68*smoothstep(.32,.65,P.y);
 color+=vec3(1.,.69,.23)*basin*exp(-22.*length(P.xy-vec2(-.27,.164)));
 color+=vec3(.01,.37,.41)*basin*exp(-7.*length(P.xy-vec2(-.43,.35)));


 float west=front*smoothstep(.50,.75,-P.x);
 float strip=length(vec2((P.x+.47)*.94,(P.y-.165)*.70));
 color*=1.-.52*exp(-68.*abs(strip-.198))*front*smoothstep(.44,.54,-P.x);
 color=mix(color,vec3(.047,.195,.164)*(.4+a),west*(1.-ocean)*.62);
 float filaments=texture2D(plates,vec2(1.58*st.x,st.y*6.+.076*sin(27.*st.x+3.*h))).a;
 color+=sun*land*smoothstep(.34,.73,filaments)*vec3(.15,.145,.16)*(1.-rim);
 // The rift casts a broad shadow on the recessed shell.
 color*=1.-.53*exp(-abs(d-.46)*21.);
 float rear=smoothstep(.23,.65,-P.z);
 vec3 plating=mix(vec3(.39,.47,.51),vec3(.87,.737,.45),smoothstep(.47,.6,P.y+.09*(h-.5)));
 float lamps=step(.98,hash(floor(uv/5.)))*smoothstep(.34,.6,h);
 vec3 turquoise=mix(vec3(.035,.056,.103),vec3(.026,.47,.433),smoothstep(.15,.49,P.x-.16*P.y)*smoothstep(-.26,.22,P.y));
 turquoise+=lamps*vec3(.24,.92,.54);
 turquoise*=1.-.66*smoothstep(.52,.66,P.x);turquoise+=vec3(.028,.12,.11)*smoothstep(.22,.41,P.x);
 color=mix(color,mix(turquoise,plating*(.49+.51*h+.15*a+.36*light),land),rear);
 float emberLine=1.-smoothstep(.001,.012,abs(d-.503));
 float embers=smoothstep(.53,.66,h)*emberLine*step(.82,hash(floor(uv*.33)))*smoothstep(.34,.52,p.a);
 color+=vec3(1.35,.31,.074)*embers*(1.-sun)*smoothstep(.14,.65,-P.y);
 white=mix(white,vec3(.82,.635,.34)*(.82+.21*a+.47*grain),.54*lower*wall*front);
 color+=vec3(.10,.115,.136)*sun*smoothstep(.45,.64,filaments)*land;
 color*=1.-.47*front*(1.-land)*smoothstep(.43,.55,radial);
 color+=vec3(.008,.175,.052)*west*exp(-abs(P.x+.9)*18.)*(.53+a);
 // The visible basin is a deep opening, with strata wrapping into its throat.
 vec2 xy=P.xy*relief(p,P);
 float neck=abs(xy.x-(-.315+.325*smoothstep(.52,.86,xy.y)+.035*sin(xy.y*17.)+.04*grain));
 float cleft=(1.-smoothstep(.028,.069,neck))*smoothstep(.51,.67,xy.y)*(1.-smoothstep(.855,.91,xy.y))*front;
 float groove=abs(xy.x+.82-.26*xy.y*xy.y+.03*(h-.5));
 vec3 surf=mix(vec3(.015,.42,.42),vec3(.90,.98,.98),smoothstep(.34,.7,filaments+.3*grain));
 color=mix(color,surf,west*sun*(1.-smoothstep(.018,.105,groove))*.84);
 color+=vec3(.24,.17,.095)*basin*(.4+ore)*smoothstep(-.2,.14,xy.y)*(1.-smoothstep(.1,.48,xy.y));
 color+=vec3(.36,.18,.065)*basin*exp(-11.*length(xy-vec2(-.022,-.105)))*(.45+ore);
 color=mix(color,vec3(.027,.04,.045)*(.7+a),cleft);
 color+=front*(1.-sun)*vec3(.042,.046,.017)*(.67+.49*h);
 color=mix(color,vec3(.14,.18,.26)+.45*color,rear*.47);
 white=mix(white,vec3(.88,.85,.82)*(.88+.16*h+.09*light),front*shellCover*.32);
 vec3 reflected=reflect(vec3(0.,0.,-1.),normalize(mix(N,n,.27)));
 float windowLight=pow(max(0.,dot(reflected,normalize(vec3(-.54,.81,.22)))),6.);
 color+=rear*land*vec3(1.,.85,.58)*(.145+.52*windowLight);
 color+=front*west*vec3(.13,.32,.25)*smoothstep(.26,.72,filaments)*sun;
 white+=vec3(.145,.107,.052)*wall*lower*front*(.67+a);
 vec3 result=mix(white*(.84+.16*contact),color*(.34+.66*contact),mode);
 gl_FragColor=vec4(spill(P,result),1.);
 }`,
        })
    );
    mesh.add(shards(plates, uniforms));
    const air = new T.Mesh(
        new T.SphereGeometry(1.052, 192, 112),
        new T.ShaderMaterial({
            uniforms: { ...uniforms, plates: { value: plates } },
            transparent: true,
            depthWrite: false,
            vertexShader: `varying vec3 N; varying vec2 coord;
      void main(){N=normalMatrix*normal;coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: `uniform float mode; uniform sampler2D plates;
      varying vec3 N;varying vec2 coord;
      void main(){
        if(mode<.5)discard;
        vec3 n=normalize(N);
        float sun=smoothstep(-.17,.67,dot(n,normalize(vec3(-.68,.7,.02))));
        float rim=exp(-abs(n.z-.332)*22.)*sun;
        vec2 w=coord*vec2(1.,3.8);
        w.y+=.07*sin(17.*coord.x+sin(8.*coord.y))+.012*texture2D(plates,coord).b;
        vec4 f=texture2D(plates,w);
        float sheet=texture2D(plates,vec2(w.x*2.,w.y*2.4+.026*f.b)).a;
        float cloud=smoothstep(.52,.87,f.a*.48+f.b*.42+.29*sheet)*sun*.73;
        cloud*=smoothstep(.12,.45,n.z);
        vec3 glow=mix(vec3(.025,.78,.49),vec3(.09,.88,1.),smoothstep(-.32,.34,n.y));
        gl_FragColor=vec4(mix(vec3(.94,.956,.956),glow,rim),cloud+rim*.29);
      }`,
        })
    );
    mesh.add(air);
    return mesh;
}
