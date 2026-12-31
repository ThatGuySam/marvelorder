import * as T from "three";
import { finish, hall } from "./hall.js";

const types = Object.entries(finish)
    .map(([name, id]) => "const float " + name.toUpperCase() + "=" + id + ".;")
    .join("\n");
const vertex = `
attribute float finish;
flat varying float mat;
varying vec3 p,n;
varying vec4 clip;
void main(){
    mat=finish;
    p=position;
    n=normal;
    clip=projectionMatrix*viewMatrix*vec4(position,1.);
    gl_Position=clip;
}`;
const room =
    types +
    `
flat varying float mat;
varying vec3 p,n;
varying vec4 clip;
uniform sampler2D marble;
uniform float marbleMix;
uniform sampler2D mirror;
uniform highp sampler2D shadowMap;
uniform mat4 shadowMatrix;
uniform float tap;
uniform vec3 key;
float hash(vec2 a){
    vec3 p=fract(a.xyx*vec3(.1031,.0973,.11369));
    p+=dot(p,p.yzx+31.32);
    return fract((p.x+p.y)*p.z);
}
float edge(float d,float width) {
    float dx=max(.000035,fwidth(d));
    return 1.-smoothstep(width-.67*dx,width+.67*dx,abs(d));
}
float repeatLine(float d,float width){
    return edge(fract(d+.5)-.5,width)*(1.-smoothstep(.29,.7,fwidth(d)));
}
vec3 veining(vec2 uv){
    vec3 chalk=texture2D(marble,uv).rgb;
    return mix(vec3(.91),chalk*chalk,marbleMix);
}
float sunlight(vec3 N){
    vec3 q=(shadowMatrix*vec4(p+N*.016,1.)).xyz*.5+.5;
    if(max(abs(q.x-.5),abs(q.y-.5))>.495)return 1.;
    float s=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        float z=texture2D(shadowMap,q.xy+vec2(float(i),float(j))*tap*1.22).r;
        s+=smoothstep(-.0003,.00026,z-q.z+.00041);
    }
    return s/9.;
}
// Analytic reflection of the great lights and slender piers in rubbed
// metal. Use a second camera for the marble floor, where overlap matters.
vec3 reflected(vec3 r,float rough) {
    vec3 hit=vec3(r.x>0.?10.3:-10.3,r.y>0.?12.:0.,r.z>0.?26.:-2.74);
    vec3 dd=(hit-p)/(r+vec3(.00001));
    float t=max(0.,min(dd.x,min(dd.y,dd.z)));
    vec3 at=p+r*t;
    float side=step(dd.x,dd.z);
    float x=mix(abs(at.x)-3.98,at.z-.36,side);
    float u=abs(fract(x/mix(4.24,4.669,side)+.5)-.5);
    float window=1.-smoothstep(.009,.113+rough*.306,u);
    float frame=smoothstep(.147,.385+rough*.31,u);
    vec3 lights=vec3(.055,.046,.038)+vec3(1.71,1.48,1.16)*(window+.44*frame);
    if(dd.y<=min(dd.x,dd.z)){
        lights=r.y>0.?vec3(.733,.62,.491):vec3(.186,.165,.153);
        float stepLine=abs(fract(at.z*2.39)-.5);
        if(r.y<0. && at.z<4.2 && abs(at.x)<4.31)lights*=.42+.91*stepLine;
    }
    lights*=mix(1.,.22,1.-smoothstep(.69,4.55,at.y));
    lights=mix(lights,vec3(.41,.349,.268),rough*.98);
    lights+=vec3(6.,4.2,2.2)*pow(max(0.,dot(r,key)),mix(220.,14.,rough));
    return lights;
}
vec3 pane(vec2 pos,bool detail,bool central) {
    vec2 uv=pos*vec2(.82,.97);
    float v=uv.y+abs(uv.x);
    float w=uv.y-abs(uv.x);
    float fine=repeatLine(v*3.,.012)+repeatLine(w*3.,.021);
    float lead=max(repeatLine(v,.019),repeatLine(w-.4,.009));
    lead=max(lead,repeatLine(uv.x*1.24,.018));
    lead=max(lead,repeatLine(uv.y-abs(fract(.52*uv.x)-.5)*1.9,.018));
    float band=fract(w+.094);
    float honey=smoothstep(.32,.36,band)*(1.-smoothstep(.43,.49,band));
    float dust=hash(floor(vec2(v,w)*3.));
    vec3 rock=veining(uv*.42+vec2(.3,.5));
    vec3 glass=central?mix(vec3(.686,.158,.039),vec3(2.06,.981,.237),dust):
        mix(vec3(.98,.397,.156),vec3(2.62,1.86,1.47),.47+dust*.53);
    if(detail){
        float local=abs(p.x)>9. ?
            fract((uv.x/.82-.36)/4.669+.5)-.5 :
            (abs(uv.x/.82)-mix(3.98,8.22,step(6.,abs(uv.x/.82))))/4.24;
        vec2 tile=vec2(local*8.31,uv.y*1.57);
        float lozenge=abs(tile.x)+abs(fract(tile.y+.5)-.5);
        float weave=abs(tile.x)+abs(fract(tile.y)-.5)*.72;
        lead=max(max(edge(lozenge-.386,.037),edge(weave-.338,.033)),edge(abs(tile.x)-.434,.022));
        lead=max(lead,edge(abs(lozenge-.21)-.12,.021));
        glass=vec3(2.23,1.41,.833)*1.25;
        fine=0.;honey=0.;
    }
    float sun=1.+.47*smoothstep(.6,5.6,uv.y);
    if(central) sun*=.85+1.6*smoothstep(0.,3.9,abs(uv.x));
    glass*=sun*rock*rock*(1.-.23*fine)*(1.-.458*honey);
    return mix(glass,vec3(.317,.111,.013)+vec3(.134,.078,.047)*dust,lead);
}
// Brass inlay carries the diamond of the chair down the length of the nave.
float ornament(vec2 uv) {
    float x=abs(uv.x), z=uv.y;
    float y=abs(mod(z-4.75,4.9)-2.45);
    float center=abs(x)+y;
    float rim=abs(x-3.57)+y;
    float bands=edge(x-4.55,.062)+edge(x-4.77,.03)+edge(x-8.79,.113);
    float frame=max(edge(rim-1.86,.039),edge(rim-1.57,.065))*step(x,4.55);
    float diamonds=max(edge(center-2.35,.063),edge(center-1.83,.033));
    float seal=max(edge(center-.672,.076),edge(center-.394,.031));
    float broken=max(edge(x,.047)*step(.64,y),edge(y,.04)*step(.674,x)*step(x,2.53));
    float turn=abs(x-7.16)+y;
    float outer=max(edge(turn-1.28,.042),edge(turn-1.52,.061));
    // The paired rails mark the change from the vestibule to the aisle.
    float threshold=abs(z-14.55);
    float rail=edge(threshold-.168,.046)+edge(threshold-.101,.012);
    float panel=seal+diamonds+frame+outer+broken;
    return min(1.,bands+(z<14.35?panel:rail));
}
void main(){
    vec3 N=normalize(n);
    if(!gl_FrontFacing)N=-N;
    vec3 view=normalize(cameraPosition-p);
    float up=abs(N.y);
    vec2 plane=up>.7?p.xz:abs(N.z)>=abs(N.x)?p.xy:p.zy;
    vec3 R=reflect(-view,N);
    float cosV=max(0.,dot(N,view));
    float shine=pow(max(0.,1.-cosV),4.);
    float line=0.;
    float ao=.91+.09*smoothstep(0.,1.62,p.y);
    float base=1.-smoothstep(.02,.98,p.y);
    ao*=1.-.42*base*(1.-up);
    float lower=1.-smoothstep(1.23,2.61,p.y);
    float crown=1.-smoothstep(.94,2.93,abs(p.x));
    if(p.z<.5) ao*=1.-.33*lower*crown;
    vec3 V=veining(plane*.243+.04);
    vec3 rock=V*vec3(1.,.978,.921);
    // The surround is figured more heavily than the upright wall panels.
    if(mat==MARBLE && p.z<.1 && abs(p.x)<2.4) {
        vec3 detail=veining(plane*.399-vec2(.9,.43));
        float fault=1.-smoothstep(.35,.79,detail.r);
        rock*=1.-.46*fault;
        rock=mix(rock,rock*vec3(.837,.905,.983),.62);
        float iron=smoothstep(.039,.19,detail.r-detail.b);
        rock+=vec3(.153,.039,.012)*fault*iron;
    }
    float rough=.319;
    bool metal=mat==GOLD||mat==BRASS;
    if(mat==LIGHT || mat==AMBER || mat==MOSAIC || mat==SCREEN){
        vec3 light=mat==LIGHT?vec3(2.46,1.98,1.42):pane(plane,mat==SCREEN,mat==MOSAIC);
        gl_FragColor=vec4(sqrt(max(vec3(0.),light)/7.),1.);
        return;
    }
    if(metal){
        rock=mat==GOLD?vec3(.935,.556,.249):vec3(.536,.272,.094);
        rough=mat==GOLD?.19:.52;
        rock*=.84+.19*V.r;
    }else if(mat==ALABASTER || mat==STONE){
        rock=mix(rock,vec3(.961,.914,.779),.695);
    }else if(mat==VELVET || mat==LINEN){
        rock=mat==LINEN?vec3(.923,.866,.784):vec3(.741,.674,.576);
        rough=.822;
        rock*=.981+.019*cos(plane.x*293.);
    }else if(mat==REVEAL){
        rock=vec3(.062,.021,.005);
    }else if(mat==FLOOR){
        line=ornament(plane);
        vec3 tile=veining(plane*.118);
        rock=mix(rock,tile,.49);
        float grout=max(repeatLine(plane.x*.82,.00187),repeatLine(plane.y*.842,.00274));
        rock*=1.-.295*grout;
        float cut=edge(abs(p.z-14.55),.078);
        rock*=1.-.73*cut*repeatLine(p.x/.271,.098);
        float stepDistance=max(p.z-4.4+.098*abs(p.x),abs(p.x)-4.34);
        float edgeDist=min(10.-abs(p.x),p.z+1.79);
        ao*=1.-.62*exp(-max(min(stepDistance,edgeDist),0.)*2.39);
        rough=.31;
    }
    float beam=max(0.,dot(N,key))*sunlight(N);
    float drape=mat==LINEN?1.:0.;
    float axis=abs(p.x);
    float sheen=pow(max(0.,1.-cosV),2.);
    float bounce=.381+.225*max(0.,N.y)+.066*max(0.,N.z);
    // Soft contact shade under the seat and between the treads. Shield
    // light from the high side windows at the back of the steps.
    if(p.y>=1.2 && p.z>-1.21 && p.z<1.8 && axis<2.1) {
        float d=max(axis-.73,abs(p.z)-.61);
        ao*=1.-.69*exp(-max(d,0.)*3.61)*exp(-abs(p.y-1.216)*6.4);
    }
    if(p.z<4.4 && p.y<1.211 && axis<4.6)ao*=.72+.27*smoothstep(0.,.29,fract(p.y/.173+.018));
    if(mat==LINEN){
        ao*=.68+.36*max(0.,N.z);
    }
    float sideLight=.075+.178*(1.-smoothstep(0.,4.,p.z))+.096*smoothstep(5.,10.,axis);
    vec3 light=bounce*vec3(.693,.717,.804)*ao;
    light+=vec3(1.,.673,.371)*sideLight*(.19+.81*abs(N.x))*ao;
    light+=vec3(1.76,1.21,.773)*beam;
    light+=vec3(.176,.11,.074)*pow(max(0.,dot(N,normalize(vec3(.45,.316,-.82)))),3.);
    light+=vec3(.146,.12,.096)*smoothstep(1.3,6.4,p.y);
    vec3 glint=reflected(R,rough);
    vec3 color=rock*light;
    if(metal) {
        float occlusion=1.-.49*exp(-6.*abs(p.y-1.214));
        vec3 satin=mix(glint,vec3(.281,.225,.197)+light*.274,step(.32,rough)*.56);
        color=(rock*(satin*.84+light*.17)+satin*.014)*occlusion;
    }else if(mat==FLOOR){
        vec2 q=clip.xy/clip.w*.5+.5;
        q.y=1.-q.y;
        vec2 warp=(veining(plane*.56).rg-.82)*.005;
        vec3 echo=textureLod(mirror,q+warp,.63).rgb;
        echo=echo*echo*7.;
        vec3 brass=vec3(.703,.319,.079)*(glint*.58+.16+light*.31);
        color=mix(color,brass,line);
        color=mix(color,echo*(1.-.46*line),min(.56,.152+shine*.495));
    }else{
        color+=glint*(.041+shine*(.408-.36*rough));
        color+=drape*(vec3(.349,.246,.185)*(.192+.59*sheen+.63*pow(max(-dot(key,N),0.),2.)));
    }
    gl_FragColor=vec4(sqrt(max(vec3(.00001),color)/7.),1.);
}`;
export function createCourt(renderer, camera, stone, small) {
    const space = new T.Scene(),
        reflected = new T.PerspectiveCamera();
    const size = small ? 1024 : 2048;
    const depth = new T.DepthTexture(size, size, T.UnsignedShortType);
    const shadow = new T.WebGLRenderTarget(size, size, {
        depthTexture: depth,
        format: T.RedFormat,
    });
    const mirror = new T.WebGLRenderTarget(1, 1, {
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
    });
    const lamp = new T.OrthographicCamera(-18, 18, 12, -12, 0.06, 64);
    const key = new T.Vector3(-0.79, 0.531, -0.52).normalize();
    lamp.position
        .copy(key)
        .multiplyScalar(31)
        .add(new T.Vector3(0, 2.4, 9.25));
    lamp.lookAt(0, 2.4, 9.25);
    lamp.updateMatrixWorld();
    const uniforms = {
        key: { value: key },
        marble: stone.marble,
        marbleMix: stone.marbleMix,
        tap: { value: 1 / size },
        shadowMap: { value: depth },
        shadowMatrix: {
            value: new T.Matrix4().multiplyMatrices(
                lamp.projectionMatrix,
                lamp.matrixWorldInverse
            ),
        },
        mirror: { value: null },
    };
    const material = new T.ShaderMaterial({
        uniforms,
        vertexShader: vertex,
        fragmentShader: room,
        side: T.DoubleSide,
    });
    const shadowMaterial = new T.ShaderMaterial({
        vertexShader: vertex,
        side: T.DoubleSide,
        fragmentShader:
            types +
            `
            flat varying float mat;
            void main(){
                if(mat==LIGHT || mat==AMBER || mat==MOSAIC || mat==SCREEN)discard;
                gl_FragColor=vec4(1.);
            }`,
    });
    const data = hall();
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(data.positions, 3));
    geo.setAttribute("finish", new T.BufferAttribute(data.finish, 1));
    geo.setIndex(new T.BufferAttribute(data.indices, 1));
    geo.computeVertexNormals();
    const architecture = new T.Mesh(geo, material);
    const slab = new T.PlaneGeometry(22, 30)
        .rotateX(-Math.PI / 2)
        .translate(0, 0, 11.5);
    slab.setAttribute(
        "finish",
        new T.Float32BufferAttribute(Array(4).fill(finish.floor), 1)
    );
    const floor = new T.Mesh(slab, material);
    space.add(architecture, floor);
    const pixels = new T.Vector2();
    let dirty = true;
    function illuminate() {
        const saved = renderer.getRenderTarget();
        floor.visible = false;
        try {
            if (dirty) {
                space.overrideMaterial = shadowMaterial;
                renderer.setRenderTarget(shadow);
                renderer.render(space, lamp);
                space.overrideMaterial = null;
                dirty = false;
            }
            // Mirror the camera across y=0. Keep the reflected camera
            // right-handed, then flip its image vertically in the floor.
            reflected.copy(camera);
            reflected.position.y *= -1;
            reflected.quaternion.x *= -1;
            reflected.quaternion.z *= -1;
            reflected.updateMatrixWorld();
            renderer.getDrawingBufferSize(pixels);
            const ratio = Math.min(0.625, 1096 / Math.max(pixels.x, pixels.y));
            mirror.setSize(
                Math.max(1, Math.floor(pixels.x * ratio)),
                Math.max(1, Math.floor(pixels.y * ratio))
            );
            uniforms.mirror.value = null;
            renderer.setRenderTarget(mirror);
            renderer.render(space, reflected);
        } finally {
            renderer.setRenderTarget(saved);
            uniforms.mirror.value = mirror.texture;
            space.overrideMaterial = null;
            floor.visible = true;
        }
    }
    return {
        space,
        illuminate,
        restore() {
            dirty = true;
        },
        release() {
            mirror.setSize(1, 1);
        },
        dispose() {
            geo.dispose();
            slab.dispose();
            material.dispose();
            shadowMaterial.dispose();
            shadow.dispose();
            mirror.dispose();
        },
    };
}
