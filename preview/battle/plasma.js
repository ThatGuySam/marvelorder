import { lattice, noise } from "./detail.js";

// Local event volumes. Only fragments inside a blast quad march through smoke.
// Style z encodes either strand heat (0..1) or negative normalized blast age. Values above 1 are pressure fronts.
export const plasma =
    noise +
    `
varying vec3 vTint,vStyle;
varying vec2 vP;
uniform highp sampler2D rockDepth;
uniform bool softParticles;
uniform int smokePass;
uniform vec2 smokeTexel;
varying float vLen,depthRadius;
varying float seed;
float field(vec3 p){return field3(p)+.5;}
// The quad sits at the front of a volume. In an orthographic frame
// depth varies linearly. Clip slices behind the rock instead of cutting
// a flat disc at the lobe center when a blast skims a steep slope.
float surfaceHeight(){
 if(!softParticles || depthRadius<=0.)return -2.;
 float rock=smokePass==1 ? texture2D(rockDepth,gl_FragCoord.xy*smokeTexel).r :
                           texelFetch(rockDepth,ivec2(gl_FragCoord.xy),0).r;
 return 1.-(rock-gl_FragCoord.z)/depthRadius;
}
vec4 plume(vec2 uv,float age){
 if(dot(uv,uv)>1.)discard;
 vec3 sum=vec3(0.);
 float trans=1.;
 float floorZ=surfaceHeight();
 vec3 light=normalize(vec3(-.54,.78,.31));
 // Fixed slices in each lobe keep small eddies coherent as the cap rolls.
 for(int i=0;i<10;i++){
   vec3 p=vec3(uv,(4.5-float(i))*.184);
   if(p.z<floorZ-.093)break;
   vec3 q=p*3.46+vec3(seed,-age*1.65,age);
   vec4 cell=textureLod(volume,(q+.5)/64.,0.)-.5;
   float folds=field3(basis*q*2.31+cell.x*1.8);
   float fleck=field3(q*5.57+folds);
   float density=.57*cell.x+.29*folds+.14*fleck;
   float depth=.56-length(p)+density;
   float scatter=smoothstep(-.085,.22,depth)*.59;
   scatter*=smoothstep(-.093,.093,p.z-floorZ);
   float heat=smoothstep(.01,.47,depth+.35*density+.195-.79*age);
   float sun=clamp(.38+dot(light,p-.93*cell.gba)+.47*folds,0.,1.);
   vec3 ash=mix(vec3(.019,.016,.019),vec3(.222,.201,.189),sun*sun);
   vec3 fire=vTint*(.38+heat*1.74)+vec3(1.,.90,.66)*pow(heat,4.);
   sum+=trans*scatter*mix(ash,fire,heat);
   trans*=1.-scatter;
 }
 return vec4(sum/max(.001,1.-trans), (1.-trans)*vStyle.y);
}
void main(){
 if(vStyle.z>1.){
   vec2 p=(vP-vec2(.5*vLen,0.))*.25;
   float phase=vStyle.z;
   float turbulence=field(vec3(p*5.,phase*4.))+.43*field(vec3(p*16.,phase*7.));
   float r=length(p*vec2(1.88,1.))+.13*(turbulence-.72);
   float front=exp(-36.*abs(r-.65));
   float mist=exp(-8.*abs(r-.59));
   float density=smoothstep(.31,1.1,turbulence)*smoothstep(-.55,.23,p.x);
   gl_FragColor=vec4(mix(vTint,vec3(.94),front),vStyle.y*density*(.77*front+.46*mist));
 }else if(vStyle.z<0.){
   gl_FragColor=plume(vP*.25,-vStyle.z);
 }else{
   float d=length(vec2(vP.x-clamp(vP.x,0.,vLen),vP.y));
   float aa=clamp(fwidth(d)*.48,.035,1.35);
   float core=exp(-d*d/(.105+aa*aa))*.33/max(.33,aa);
   float corona=exp(-1.76*d);
   float halo=exp(-.33*d*d)*(1.-smoothstep(3.,4.,d));
   float hot=vStyle.z;
   vec3 rgb=mix(vTint,vec3(1.,.987,.955),hot*core);
   float alpha=mix(.38*halo,core+.51*corona+.105*halo,hot);
   gl_FragColor=vec4(rgb,min(1.,alpha*vStyle.y)*smoothstep(-.68,.68,-surfaceHeight()));
 }
 // The intermediate smoke texture blends over the existing display
 // colors. Match the output transfer used by the direct pass.
 if(smokePass==1)gl_FragColor=sRGBTransferOETF(gl_FragColor);
 #include <colorspace_fragment>
}`;

// The wave crosses the actual mesh, including the exposed walls. Its
// position is the same in the direct and the cached depth pass.
export const eventLimit = 3;
export function flashUniforms(T) {
    const slots = (make) => ({
        value: Array.from({ length: eventLimit }, make),
    });
    return {
        volume: { value: lattice() },
        rockDepth: { value: null },
        softParticles: { value: false },
        smokePass: { value: 0 },
        smokeTexel: { value: new T.Vector2() },
        flash: slots(() => new T.Vector4(0, 0, 0, 0)),
        radiance: slots(() => new T.Color(0)),
        wave: slots(() => new T.Vector4(0, 0, 0, 0)),
        firelight: { value: new T.Vector4(0, 0, 0, 0) },
    };
}

export const illumination = `
uniform vec4 firelight;
uniform vec4 flash[${eventLimit}],wave[${eventLimit}];
uniform vec3 radiance[${eventLimit}];
vec3 pressure(vec3 color, vec3 offset, float d, vec4 pulse){
    float radius=pulse.x;
    float width=pulse.y;
    float delta=d-radius;
    // The leading edge is thin and cold. A broad bank of dust and a
    // weaker second front expand behind it. Both break up over relief.
    float aa=max(.04,fwidth(d)/width);
    if(abs(delta+2.1*width)>7.5*width)return color;
    vec3 p=offset*142.;
    float a=field3(p);
    float b=field3(basis*p*2.27+a);
    float c=field3(p*6.24+b);
    // Dust lags the advancing wall. Roll the fine eddies with the
    // front but keep the ridges that break it up fixed to the rock.
    float roll=field3(p*3.67+vec3(0.,delta*216.,b));
    float billow=smoothstep(-.29,.44,a+.63*roll+.57*b+.33*c);
    float r=delta/width+1.37*a+.61*b+.31*c;
    float detail=clamp(.81+.55*a+.57*b+.73*c,.19,1.31);
    float front=exp(-r*r/(.112+.31*aa*aa))/max(1.,aa*1.28);
    float curtain=exp(-.412*(r+.92)*(r+.92));
    float echo=r+2.48+.83*roll;
    float rear=exp(-4.*echo*echo);
    float wake=exp(-.191*(r+3.26)*(r+3.26));
    vec3 dust=mix(vec3(.678,.418,.238),vec3(.276,.646,.479),pulse.w);
    float light=pulse.z*detail;
    color*=1.-.35*light*exp(-1.78*(r-.72)*(r-.72));
    color=mix(color,dust,light*(.19*wake+.24*curtain)*(.31+1.28*billow));
    color+=light*(vec3(.93,.958,1.)*(.716*front+.213*rear)+dust*(.134+.28*billow)*curtain);
    color+=light*vec3(.165,.163,.139)*wake*billow*billow;
    return color;
}
vec3 spill(vec3 p,vec3 albedo){
 for(int i=0;i<${eventLimit};i++){
   vec3 delta=p-flash[i].xyz;
   float atten=1./(1.+dot(delta,delta)*flash[i].w);
   albedo+=radiance[i]*atten*atten*(.36+.64*albedo);
   if(wave[i].z>.001)albedo=pressure(albedo,delta,length(delta),wave[i]);
 }
 if(firelight.w>0.){
   vec3 d=firelight.xyz-p;
   float falloff=1./(1.+315.*dot(d,d));
   albedo+=vec3(1.,.245,.037)*firelight.w*falloff*falloff*(.27+.73*albedo);
 }
 return albedo;
}`;
