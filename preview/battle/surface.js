import * as T from "three";
export function surface(plates, uniforms) {
    plates.wrapS = T.RepeatWrapping;
    plates.anisotropy = 2;
    const fields = `
 uniform sampler2D plates;
 uniform float mode;
 float fault(vec4 p){return mix(p.x,p.y,mode);}
 float relief(vec4 p){
 float d=fault(p);
 float land=smoothstep(.446,.524,d);
 return .941+.056*land+.018*(p.b-.5)+(.006-.003*land)*(p.a-.5)
 +.006*exp(-abs(d-.526)*95.)-.002*(1.-smoothstep(.19,.34,p.a));
 }`;
    const mesh = new T.Mesh(
        new T.SphereGeometry(1, 640, 320).rotateY(-Math.PI / 2),
        new T.ShaderMaterial({
            uniforms: { plates: { value: plates }, ...uniforms },
            vertexShader:
                fields +
                `
 varying vec2 st; varying vec3 normalV,worldP;
 void main(){
 st=uv;
 normalV=normalMatrix*normal;
 worldP=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position*relief(texture2D(plates,uv)),1.);
 }`,
            fragmentShader:
                fields +
                `
 varying vec2 st; varying vec3 normalV,worldP;
 uniform float time,closeUp;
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
 float dust=fuzz(uv*2.7)-.5;
 float grain=fuzz(uv*.78)+dust*.42-.5;
 float d=fault(p)+.023*grain;
 float a=p.a+.105*grain;
 float h=p.b+.09*grain;
 float land=smoothstep(.45,.521,d);
 float edge=exp(-abs(d-.48)*58.);
 float crack=(1.-smoothstep(.185,.33,a))*smoothstep(.18,.54,h);
 float bump=relief(p)+.00049*grain-.00075*crack;
 vec3 n=normalize(N-vec3(dFdx(bump),dFdy(bump),0.)*min(850.,.205/max(.00001,length(dFdx(N)))));
 vec3 L=normalize(vec3(-.55,.76,mix(.48,-.02,mode)));
 float light=dot(n,L);
 float rim=pow(1.-clamp(N.z,0.,1.),3.);
 float spec=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),24.);
 float occlusion=(.73+.27*smoothstep(.45,.55,d))*(1.-.22*crack);
 vec3 stone=mix(vec3(.58,.57,.56),vec3(1.,.985,.95),.42+h*.56+grain*.08);
 stone*=.71+.255*light+.065*a;
 stone+=.15*rim+.078*spec;
 float fleck=clamp(.36+.34*light+.36*grain+.32*(a-.5)+spec,0.,1.);
 vec3 metal=mix(vec3(.17,.10,.045),vec3(1.,.746,.345),fleck)+smoothstep(.61,.94,fleck)*vec3(.61,.63,.53);
 metal=mix(vec3(.21,.173,.15)+.15*h,metal,smoothstep(.10,.43,d+grain*.08));
 vec3 white=mix(metal,stone,land*(1.-edge*.34)*(1.-crack*.25))*occlusion;
 white+=vec3(1.,.79,.47)*edge*max(0.,grain+.05);
 // Continental shelf, oxidized metal, ice and clouds.
 float belt=P.y+.18*sin(P.x*6.+P.z*3.)+.21*(h-.5);
 vec3 rock=mix(vec3(.72,.31,.28),vec3(.91,.60,.32),smoothstep(.21,.53,h));
 rock=mix(rock,vec3(.12,.38,.19),smoothstep(.46,.68,h));
 rock=mix(rock,vec3(.045,.39,.48),smoothstep(.58,.75,h));
 vec3 ice=vec3(.98,.938,.905);
 rock=mix(rock,ice,smoothstep(.53,.78,abs(belt)+.26*(a-.43)));
 float striation=sin(uv.y*.8+uv.x*.26+12.*h);
 float ribs=smoothstep(.1,.9,sin(uv.y*.63+uv.x*.23+3.*h));
 vec3 bed=mix(vec3(.032,.067,.083),vec3(.12,.61,.56),smoothstep(.34,.76,h));
 bed=mix(bed,vec3(.77,.38,.16),(1.-smoothstep(-.25,.35,P.y))*smoothstep(-.72,-.18,P.x));
 bed*=.62+.26*ribs+.43*a;
 vec3 color=mix(bed,rock,land)*(occlusion+.085*striation);
 vec2 cloudUV=st+vec2(.006*sin(P.y*14.+h*2.)+.00018*time,.0007*striation);
 vec4 clouds=texture2D(plates,cloudUV);
 float veil=smoothstep(.58,.79,clouds.b*.57+clouds.a*.59+.16*abs(P.y)+.08*grain);
 color=mix(color,ice,veil*land*.84);
 float sun=smoothstep(-.29,.44,dot(N,L));
 color*=.082+sun*(.51+.57*max(light,0.));
 color+=vec3(.08,.83,1.)*rim*(.13+sun*1.38)+.10*spec*sun+vec3(.05,.74,1.)*exp(-9.*N.z)*sun;
 float lights=smoothstep(.955,1.,hash(floor(uv*.69)))*smoothstep(.59,.8,p.a)*smoothstep(.47,.62,h);
 color+=vec3(1.,.39,.1)*lights*(1.-sun);
 // Rib cage under the channel and a warm pool at the exposed core.
 float basin=(1.-land)*smoothstep(.4,.9,P.z);
 float radial=length(P.xy-vec2(.04,.29));
 float slat=smoothstep(.42,.55,sin(atan(P.y-.29,P.x-.04)*125.+grain+2.*sin(radial*21.)));
 float band=smoothstep(.41,.455,radial)*(1.-smoothstep(.51,.56,radial));
 vec3 inner=mix(vec3(.075,.22,.19),vec3(.91,.49,.22),1.-smoothstep(-.17,.34,P.y+grain*.085));
 color=mix(color,inner*(.43+.53*h+.34*a+.27*grain),basin*(1.-smoothstep(.4,.54,radial)));
 color=mix(color,vec3(.125,.16,.145)*(.51+slat+.4*a),basin*band);
 
 color+=vec3(1.,.69,.23)*basin*exp(-9.*length(P.xy-vec2(-.27,.164)));
 color+=vec3(.01,.37,.41)*basin*exp(-7.*length(P.xy-vec2(-.43,.35)));
 
// Local storm cells stay attached to the rotating shell. Sparse, staggered events.
 vec3 result=mix(white,color,mode);
 if(closeUp>0.){
   vec2 tile=st*vec2(48.,24.);
   vec2 cell=floor(tile);
   float seed=hash(cell);
   vec2 q=fract(tile)-.5+.35*vec2(seed-.5,hash(cell+32.)-.5);
   float t=mod(time+seed*11.,8.);
   float distanceToCenter=length(q);
   float halo=exp(-72.*distanceToCenter*distanceToCenter);
   if(seed<.45){
     float flash=smoothstep(.03,.14,t)*(1.-smoothstep(.15,.55,t))+.6*exp(-abs(t-.64)*18.);
     float bolt=abs(q.x+.25*q.y+.069*(fuzz(vec2(q.y*23.,seed))-.5)+.027*(fuzz(vec2(q.y*75.,seed))-.5));
     float branch=abs(q.x-.39*q.y+.035*(fuzz(vec2(q.y*40.,seed))-.5));
     result+=vec3(.31,.58,1.)*flash*closeUp*halo*(.47+2.7*exp(-bolt*173.)+step(q.y,0.)*exp(-branch*195.));
   }else{
     float streak=abs(q.y+(.72-seed)*q.x*2.);
     float beam=smoothstep(.0,.14,t)*(1.-smoothstep(.17,.58,t))*exp(-streak*164.)*smoothstep(-.27,-.21,q.x)*(1.-smoothstep(.01,.02,q.x));
     float age=max(0.,t-.19);
     float blast=smoothstep(.15,.24,t)*exp(-age*4.)*(halo+exp(-abs(distanceToCenter-age*.16)*115.));
     result+=closeUp*(beam*vec3(1.8,.055,.012)+blast*vec3(1.4,.55,.09));
   }
 }
 gl_FragColor=vec4(result,1.);
 }`,
        })
    );
    return mesh;
}
