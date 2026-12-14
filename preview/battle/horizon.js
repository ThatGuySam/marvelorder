import * as T from "three";

// A belt of small, depth-tested patches behind the terrain. All sites share the
// same weather cycle. No render targets, per-frame geometry or light changes.
export function horizon(group) {
    const mesh = new T.InstancedMesh(
        new T.PlaneGeometry(52, 56),
        new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { time: { value: 0 } },
            vertexShader: /* glsl */ `
                varying vec2 point;
                varying float sector;
                void main(){
                    point=uv-vec2(.5,0.);
                    sector=float(gl_InstanceID);
                    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
                }`,
            fragmentShader: /* glsl */ `
                varying vec2 point;
                varying float sector;
                uniform float time;
                float hash(float v){
                    return fract(sin(v*53.73)*2173.73);
                }
                float knot(float y){
                    return mix(hash(floor(y)),hash(floor(y)+1.),fract(y))-.5;
                }
                float bolt(vec2 p,float seed){
                    float x=p.x+.105*knot(p.y*11.+seed)+.035*knot(p.y*36.+seed)
                            +.019*knot(p.y*83.+seed)+.008*knot(p.y*176.+seed);
                    return 1.-smoothstep(.001,.006,abs(x));
                }
                void main(){
                    vec2 p=point;
                    float clock=time*(.108+.025*hash(sector)) + sector*.618034 + .18;
                    float t=fract(clock);
                    float mode=mod(sector+floor(clock),3.);
                    float envelope=smoothstep(0.,.12,t)*(1.-smoothstep(.31,.65,t));
                    float edge=(1.-smoothstep(.34,.5,abs(p.x)))*smoothstep(0.,.09,p.y);
                    p.x+=(hash(sector+floor(clock))-.5)*.18;
                    vec3 rgb;
                    float alpha;
                    if(mode<.5){
                        // Anvil, a forked discharge and light scattered in the rain.
                        float y=p.y-.37;
                        float billow=knot(p.x*14.+time*.04+sector)*.038 +
                                     knot(p.x*34.+sector)*.017;
                        float deck=1.-smoothstep(.035,.114,abs(y-billow)+p.x*p.x*.58);
                        float pulse=exp(-abs(t-.18)*48.)+.67*exp(-abs(t-.254)*63.);
                        float seed=floor(clock*14.);
                        float streak=bolt(p,seed)+bolt(vec2(p.x-.51*(.25-p.y),p.y),seed)
                                     *(1.-smoothstep(.16,.25,p.y));
                        // Child channels share the parent offset at the split.
                        float left=max(0.,.29-p.y);
                        float right=max(0.,.19-p.y);
                        streak+=.54*bolt(p+vec2(left*.69,0.),seed)*smoothstep(.0,.026,left);
                        streak+=.34*bolt(p+vec2(-right*1.08,0.),seed)*smoothstep(.0,.014,right);
                        streak+=.27*bolt(p+vec2(left*.69+right*.44,0.),seed)*smoothstep(.0,.014,right);
                        float charge=pulse*(streak*(1.-smoothstep(.31,.37,p.y))
                                     +exp(-length(vec2(p.x,y))*8.));
                        rgb=mix(vec3(.19,.16,.33),vec3(.72,.82,1.),smoothstep(.01,.11,y));
                        rgb+=charge*vec3(.52,.79,1.4);
                        alpha=envelope*(.63*deck+charge);
                    }else if(mode<1.5){
                        float x=abs(p.x-.07*p.y);
                        float core=1.-smoothstep(.002,.008,x);
                        float halo=exp(-x*46.)+.79*exp(-length(vec2(x,p.y-.1))*10.);
                        rgb=mix(vec3(.14,.74,1.),vec3(1.),core);
                        alpha=(core+halo)*envelope*(1.-smoothstep(.23,.98,p.y));
                    }else{
                        // Delayed blooms climb over the ridge before cooling to smoke.
                        float u=clamp((t-.04)*2.,0.,1.);
                        vec2 q=vec2(p.x-.09*u,p.y-.064-.24*u);
                        float r=length(q*vec2(1.,.92));
                        float shell=.042+.17*sqrt(u)+.043*knot(q.x*23.+sector)
                                   +.033*knot(q.y*28.+sector);
                        float heat=1.-smoothstep(.0,shell+.038,r);
                        rgb=mix(vec3(.29,.17,.21),vec3(1.,.37,.09),1.-smoothstep(.33,.86,u));
                        rgb+=heat*vec3(1.,.82,.48)*(1.-u)*2.;
                        alpha=envelope*(.78*(1.-smoothstep(shell-.055,shell+.04,r))
                              +.59*exp(-r*6.));
                    }
                    gl_FragColor=vec4(rgb,edge*min(alpha,1.));
                }`,
        }),
        12
    );
    const patch = new T.Object3D();
    for (let i = 0; i < mesh.count; i++) {
        const yaw = 0.52 + (i * Math.PI) / 6;
        patch.position.set(-106 * Math.sin(yaw), 25, -106 * Math.cos(yaw));
        patch.rotation.y = yaw;
        patch.updateMatrix();
        mesh.setMatrixAt(i, patch.matrix);
    }
    group.add(mesh);
    return (seconds, active) => {
        mesh.visible = active;
        mesh.material.uniforms.time.value = seconds;
    };
}
