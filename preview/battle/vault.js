import { sectionClip } from "./section.js";
import * as T from "three";
import { innerRadius } from "./cavity.js";
import { geology } from "./detail.js";
import { illumination } from "./plasma.js";

// Only the inward-facing rock on the other side of the hollow can
// intercept a ray from the opening. Light in the air has no solid depth.
export function vault(uniforms) {
    const lining = new T.Mesh(
        new T.SphereGeometry(innerRadius, 144, 88),
        new T.ShaderMaterial({
            side: T.BackSide,
            uniforms,
            vertexShader: `
            varying vec3 localP;
            void main(){
                localP=position;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
            fragmentShader:
                sectionClip +
                geology +
                illumination +
                `
            uniform float mode;
            varying vec3 localP;
            vec3 airLight(vec3 q,vec3 eye,float metal){
                // Integrate a thin, broken veil between the two intersections
                // of the sight line with the shell. No screen-space halo.
                float path=sectionPath(q,eye,max(.0,-2.*dot(q,eye)));
                vec3 fog=vec3(0.);
                for(int i=0;i<16;i++){
                    vec3 p=q+eye*((float(i)+.5)/16.*path);
                    float cloud=field3(p*vec3(15.,12.,17.));
                    float plume=field3(basis*p*39.+.82*cloud);
                    float mist=field3(p*vec3(96.,81.,122.)+.97*plume);
                    float n=cloud+.59*plume+.30*mist;
                    vec3 d=p-vec3(-.221,.231,.116);
                    float dust=.22+.813*smoothstep(-.42,.36,n);
                    float jade=exp(-12.*length(d*vec3(1.15,.496,.61)));
                    float amber=exp(-12.*length((p-vec3(-.034,-.077,.196))*vec3(.819,1.12,.677)));
                    float shaft=p.x+.157+.42*p.y-.132*p.z+.083*cloud+.033*plume;
                    float curtain=exp(-38.*abs(shaft))*(1.-smoothstep(.18,.42,abs(p.y-.128)));
                    vec3 green=mix(vec3(.165,.856,.382),vec3(.062,.709,.639),metal);
                    vec3 warm=mix(vec3(1.,.502,.389),vec3(.039,.317,.386),metal);
                    fog+=dust*(green*(jade*1.867+curtain*(.271+1.422*jade))+warm*amber*5.27);
                }
                // A break in the far rock catches amber light in the photo.
                // Keep the source off-axis and behind the inner ledge.
                vec3 at=vec3(-.242,.164,.135)-q;
                float t=dot(at,eye);
                float visibility=smoothstep(0.,.062,min(t,path-t));
                vec3 p=q+eye*t;
                float veil=field3(p*71.)+.66*field3(p*156.);
                float dist=length(p-vec3(-.242,.164,.135));
                float fire=exp(-27.*dist)+.416*exp(-11.*dist);
                float spark=exp(-125.*dist);
                vec3 color=mix(vec3(1.,.796,.388),vec3(.074,.273,.268),metal);
                fog=path*fog/16.+color*visibility*(fire*(1.181+.417*veil)+spark*.91);
                return fog;
            }
            void main(){
                vec3 eye=vec3(normalMatrix[0].z,normalMatrix[1].z,normalMatrix[2].z);
                vec3 q=localP;
                float span=footprint(q);
                if(removed(q))discard;
                Mineral m=mineral(q,span);
                float rift=field3(basis*q*21.+.249*m.chips);
                float basin=field3(q*vec3(27.,127.,32.)+.71*rift);
                float rock=.59+m.chips+.571*rift+.47*m.mottling+.34*basin;
                float sparks=smoothstep(.45,.641,m.mottling*.278+m.chips*.44+basin+rift*.31);
                vec3 farWall;
                if(mode<.5){
                    farWall=vec3(.214,.183,.156)*(1.245+.307*rock);
                    farWall+=vec3(.409,.256,.124)*(.079*rock+.27*sparks);
                    float reflected=exp(-5.3*length(q-vec3(-.221,.176,-.358)));
                    float occlusion=smoothstep(.063,.357,-dot(q,eye));
                    farWall*=.56+.37*occlusion;
                    farWall+=vec3(.206,.168,.117)*reflected*(.719+.36*rock);
                }else{
                    float metal=step(1.5,mode);
                    farWall=mix(vec3(.012,.042,.059),vec3(.027,.053,.117),metal)*(.37+.42*rock);
                    farWall+=vec3(.026,.044,.056)*max(.0,rock-.695);
                    float reflected=exp(-8.*length((q.xy+vec2(.063,.106))*vec2(.835,1.)));
                    farWall+=mix(vec3(.472,.161,.063),vec3(.051,.236,.239),metal)*reflected*(.729+.77*rock);
                    farWall+=mix(vec3(.406,.391,.239),vec3(.123,.73,.55),metal)*sparks;
                    farWall+=airLight(q,eye,metal)*(.69+.31*smoothstep(.0,.37,-dot(q,eye)));
                }
                gl_FragColor=vec4(spill(q,farWall),1.);
            }`,
        })
    );
    lining.name = "Inner face of the shell";
    lining.renderOrder = 1;
    return lining;
}
