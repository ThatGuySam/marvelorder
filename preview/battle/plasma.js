// Local event volumes. Only fragments inside a blast quad march through smoke.
// Style z encodes either strand heat (0..1) or negative normalized blast age. Values above 1 are pressure fronts.
export const plasma = `
varying vec3 vTint,vStyle;
varying vec2 vP;
varying float vLen;
varying float seed;
float hash3(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yxz+19.19);
 return fract((p.x+p.y)*p.z);
}
float field(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
 return mix(mix(mix(hash3(i),hash3(i+x),f.x),mix(hash3(i+y),hash3(i+x+y),f.x),f.y),
            mix(mix(hash3(i+z),hash3(i+x+z),f.x),mix(hash3(i+y+z),hash3(i+1.),f.x),f.y),f.z);
}
vec4 plume(vec2 uv,float age){
 if(dot(uv,uv)>1.)discard;
 vec3 sum=vec3(0.);
 float trans=1.;
 float jitter=hash3(vec3(floor(gl_FragCoord.xy),seed))-.5;
 for(int i=0;i<13;i++){
   vec3 p=vec3(uv,(6.-float(i)+jitter*.55)*.15);
   vec3 q=3.4*p+vec3(seed,-age*1.65,age);
   float curl=field(q);
   float folds=field(q*2.27+curl*1.8);
   float density=.54*curl+.29*folds+.17*field(q*5.7+folds);
   float depth=.56-length(p)+1.02*(density-.5);
   float scatter=smoothstep(-.055,.18,depth)*.5;
   float heat=smoothstep(.01,.47,depth+.38*density-.68*age);
   vec3 ash=vec3(.105,.092,.085)*(.48+folds+.38*p.z);
   vec3 fire=vTint*(.46+heat*1.8)+vec3(1.,.90,.66)*pow(heat,4.);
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
   gl_FragColor=vec4(rgb,min(1.,alpha*vStyle.y));
 }
 #include <colorspace_fragment>
}`;

// Object-space lights stay anchored while the camera orbits.
export function flashUniforms(T) {
    return {
        flash: { value: [new T.Vector4(), new T.Vector4()] },
        radiance: { value: [new T.Color(0), new T.Color(0)] },
    };
}
export const illumination = `
uniform vec4 flash[2];
uniform vec3 radiance[2];
vec3 spill(vec3 p,vec3 albedo){
 for(int i=0;i<2;i++){
   vec3 delta=p-flash[i].xyz;
   float atten=1./(1.+dot(delta,delta)*flash[i].w);
   albedo+=radiance[i]*atten*atten*(.36+.64*albedo);
 }
 return albedo;
}`;
