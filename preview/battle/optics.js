import * as T from "three";

// One tile shared by sky, stone and cladding. Generate periodic, filtered
// octaves once instead of evaluating turbulence for every pixel every frame.
function weatherMap() {
    const size = 256,
        data = new Uint8Array(size * size);
    let seed = 576;
    for (let n = 4; n <= size; n *= 2) {
        const table = Float32Array.from(
            { length: n * n },
            () => (seed = (seed * 16807) % 2147483647) / 2147483647
        );
        const at = (x, y) => table[(y % n) * n + (x % n)];
        const smooth = (t) => t * t * (3 - 2 * t),
            mix = T.MathUtils.lerp;
        for (let j = 0; j < size; j++)
            for (let i = 0; i < size; i++) {
                const x = (i * n) / size,
                    y = (j * n) / size,
                    a = Math.floor(x),
                    b = Math.floor(y),
                    s = smooth(x - a);
                data[j * size + i] +=
                    mix(
                        mix(at(a, b), at(a + 1, b), s),
                        mix(at(a, b + 1), at(a + 1, b + 1), s),
                        smooth(y - b)
                    ) *
                    100 *
                    (4 / n) ** 0.7;
            }
    }
    const tile = new T.DataTexture(data, size, size, T.RedFormat);
    tile.wrapS = tile.wrapT = T.RepeatWrapping;
    tile.generateMipmaps = true;
    tile.minFilter = T.LinearMipMapLinearFilter;
    tile.magFilter = T.LinearFilter;
    tile.needsUpdate = true;
    return tile;
}
const noise = { value: weatherMap() };
// Only compile the extra surface treatment for sites that need it.
function finish(slug) {
    switch (slug) {
        case "swamp":
        case "weirdworld":
            return `
 float moss=texture2D(bwNoise,stone*1.32).r;
 diffuseColor.rgb*=.6+.85*moss;
 if(abs(bwPos.y-.0675)<.004 && abs(face.y)>.99){
    vec2 creek=bwPos.xz*.145;
    float chop=texture2D(bwNoise,creek+vec2(.019,-.036)*bwClock).r;
    float wave=texture2D(bwNoise,creek*vec2(1.25,4.8)+chop*.64+.017*bwClock).r;
    float rim=pow(1.-abs(normalize(cameraPosition-bwPos).y),3.);
    diffuseColor.rgb=mix(vec3(.008,.105,.105),vec3(.045,.58,.59),smoothstep(.25,.64,wave)*.73);
    diffuseColor.rgb+=vec3(.49,.92,.91)*(rim*.48+smoothstep(.64,.79,wave));
 }`;
        case "shield":
        case "valley-doom":
        case "twisted-plains":
            return `
 float layer=bwPos.y*2.65+detail*1.15;
 float lip=1.-smoothstep(.012,.12,abs(fract(layer)-.5));
 float runoff=texture2D(bwNoise,vec2(dot(bwPos.xz,vec2(.53,.47)),bwPos.y*.034)).r;
 diffuseColor.rgb*=.66+.61*runoff+.19*smoothstep(.25,.76,fract(layer))-.35*lip*(1.-smoothstep(.1,.53,fwidth(layer)));
 diffuseColor.rgb*=mix(.59,1.,smoothstep(-.2,2.,bwPos.y));`;
        case "attilan":
        case "magneto":
            return `
 vec3 gaze=normalize(cameraPosition-bwPos);
 float edge=pow(1.-clamp(abs(dot(face,gaze)),0.,1.),3.);
 float glint=pow(max(0.,dot(reflect(-gaze,face),normalize(vec3(.42,.68,.53)))),24.);
 float brush=texture2D(bwNoise,stone*vec2(.14,2.8)).r;
 diffuseColor.rgb+=smoothstep(1.6,3.,bwPos.y)*vec3(.32,.65,.91)*(.36*edge+glint)*(.45+brush);`;
        default:
            return "";
    }
}
export function atmosphere(scene, model, color, slug) {
    const treatment = finish(slug);
    const clock = { value: 0 },
        focus = { value: 0 };
    const sky = new T.Mesh(
        new T.SphereGeometry(200, 32, 16),
        new T.ShaderMaterial({
            side: T.BackSide,
            depthWrite: false,
            uniforms: {
                skyColor: { value: new T.Color(color) },
                weather: noise,
                clock,
            },
            vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: `varying vec3 ray;
 uniform vec3 skyColor;
 uniform sampler2D weather;
 uniform float clock;
 float cloud(vec2 p){
 return texture2D(weather,p).r*.72+texture2D(weather,p*3.73+.24).r*.28;
 }
 void main(){
 vec3 d=normalize(ray);
 float sun=max(0.,dot(d,normalize(vec3(-.65,.21,-.73))));
 vec3 light=vec3(1.,.74,.46);
 vec3 high=mix(skyColor*.12,vec3(.025,.065,.16),.42);
 vec3 sky=mix(skyColor,high,1.-exp(-max(d.y,0.)*5.));
 vec2 uv=.12*d.xz/max(.03,d.y+.045)+vec2(clock*.002,0.);
 float density=cloud(uv), rim=cloud(uv+vec2(.013,.01));
 vec3 vapor=mix(skyColor*.235,skyColor*.95+.26,clamp(.75-3.*(density-rim),0.,1.));
 vapor+=light*pow(sun,5.)*max(0.,rim-density+.03)*3.;
 float cover=smoothstep(.32,.55,density)*smoothstep(-.032,.067,d.y);
 sky=mix(sky,vapor,cover);
 sky+=light*(.55*pow(sun,8.)+3.*pow(sun,670.))*(1.-cover*.93);
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`,
        })
    );
    scene.add(sky);
    const materials = new Set();
    model.traverse((o) => {
        const mat = o.material;
        if (
            !mat ||
            materials.has(mat) ||
            !(mat.isMeshBasicMaterial || mat.isMeshStandardMaterial)
        )
            return;
        materials.add(mat);
        const original = mat.onBeforeCompile,
            key = mat.customProgramCacheKey();
        mat.customProgramCacheKey = () => key + "-cutaway" + treatment;
        mat.onBeforeCompile = function (s, r) {
            original.call(this, s, r);
            s.uniforms.bwFocus = focus;
            s.uniforms.bwClock = clock;
            s.uniforms.bwNoise = noise;
            const varying = "varying vec3 bwEye; varying vec3 bwPos;\n";
            s.vertexShader =
                varying +
                s.vertexShader.replace(
                    "#include <project_vertex>",
                    `#include <project_vertex>
 bwEye=mvPosition.xyz;
 bwPos=(vec4(bwEye,0.)*viewMatrix).xyz+cameraPosition;`
                );
            s.fragmentShader =
                varying +
                "uniform float bwClock;uniform float bwFocus;uniform sampler2D bwNoise;\n" +
                s.fragmentShader.replace(
                    "#include <clipping_planes_fragment>",
                    `#include <clipping_planes_fragment>
 // Cut only the near part of the view cone. A stippled edge avoids
 // sorting thousands of transparent windows, including instanced facades.
 float depth=-bwEye.z/max(.01,bwFocus);
 float margin=length(bwEye.xy)/max(.01,-bwEye.z);
 float bwMask=max(1.-smoothstep(.13,.28,depth),
 (1.-smoothstep(.59,.79,depth))*(1.-smoothstep(.18,.34,margin)));
 if(bwMask>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
 `
                );
            if (slug === "doombase" && mat.isMeshBasicMaterial)
                s.fragmentShader = s.fragmentShader.replace(
                    "#include <color_fragment>",
                    `#include <color_fragment>
 if(abs(bwPos.y+.29)<.003){
    vec2 uvFlow=bwPos.xz*.064;
    float basalt=texture2D(bwNoise,uvFlow+vec2(.003,.009)*bwClock).r;
    float vein=texture2D(bwNoise,uvFlow*4.+.19*basalt-bwClock*.004).r;
    float heat=smoothstep(.31,.55,basalt*.52+vein*.48);
    diffuseColor.rgb=mix(vec3(.065,.017,.013),vec3(1.,.155,.008),heat)+vec3(.7,.51,.064)*pow(heat,6.);
 }`
                );
            if (mat.isMeshStandardMaterial)
                s.fragmentShader = s.fragmentShader.replace(
                    "#include <color_fragment>",
                    `#include <color_fragment>
 vec2 stone=bwPos.xz+bwPos.y*vec2(.37,.91);
 float detail=texture2D(bwNoise,stone*.46).r+texture2D(bwNoise,stone*.051).r;
 diffuseColor.rgb*=.48+.59*detail;
 // Mortar and weathering on walls. Fade away before courses become subpixel.
 vec3 face = normalize(cross(dFdx(bwPos),dFdy(bwPos)));
 float rise=bwPos.y*6.;
 float widthAA=fwidth(rise);
 float side=(1.-smoothstep(.1,.66,abs(face.y)))*(1.-smoothstep(.22,.75,widthAA));
 vec2 joints=abs(fract(vec2(dot(bwPos.xz,vec2(1.91,2.03))+.5*floor(rise),rise))-.5);
 float mortar=smoothstep(.425,.5,max(joints.x,joints.y));
 ${treatment || "diffuseColor.rgb*=1.-.32*side*mortar;"}
 `
                );
        };
    });
    return (seconds, camera, target) => {
        clock.value = seconds;
        sky.position.copy(camera.position);
        focus.value =
            camera.position.distanceTo(target) *
            (/^(technopolis|manhattan|2099)$/.test(slug) ? 1 : 0.64);
    };
}
