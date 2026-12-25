// Local-only reference rig. node compare.cjs <directory of six photos> <output directory>
const { chromium } = require("playwright-core"),
    { build } = require("esbuild");
const fs = require("node:fs"),
    path = require("node:path");
const { poses } = require("./framing.js");
const [yaw, pitch, roll] = poses.tabletop;
const [src, out] = process.argv.slice(2);
// Disc coordinates are in projected radii. These frames use the real shader
// at one instant with no flashes or pins. They contain no reference pixels.
const crops = [
    // name, center, radius in pixels, finish, yaw, pitch
    ["ivory", -0.16, -0.21, 2600, 0],
    ["gilding", 0.253, -0.604, 3850, 0],
    ["clouds", 0.03, 0.55, 2720, 1],
    ["polar-front", -0.319, 0.749, 2010, 1],
    ["ice-pack", -0.641, 0.232, 1840, 1],
    ["basin", -0.255, 0.16, 2680, 1],
    ["strata", -0.115, -0.172, 4850, 1],
    ["west-wall", -0.447, 0.187, 1610, 1, -21, -4],
    ["east-wall", 0.144, 0.211, 1740, 1, 24, -5],
    ["lights", 0.666, 0.006, 3300, 1],
    ["embers", -0.477, -0.672, 4850, 1],
    ["armor", -0.16, 0.29, 2920, 2, yaw, pitch],
    ["pylons", -0.48, 0.118, 2750, 2, yaw, pitch],
    ["curtain", -0.213, 0.4, 4750, 1],
    ["teal", -0.281, -0.045, 4150, 2],
    ["southern", 0.306, -0.431, 5350, 0],
    ["reverse", 0, 0, 2290, 2, 180],
    ["seam", 0, 0, 5350, 1, 180],
    ["pole", 0, 0, 5350, 1, 0, 90],
];
// Photo, crop [x,y,w,h], projected center and radius in ORIGINAL pixels,
// Horizontal orbit, pitch, roll (degrees), material. Centers and scales
// for 2–4 were fitted to photos 5 and 6 using shared luminance features,
// independent of the rendered globe. Use a circular disc for every crop.
const shots = [
    [1, 0, 0, 696, 392, 345, 195, 144, ...poses.ivory, 0],
    [2, 112, 0, 113, 112, 170.52, 74.48, 64.35, yaw, pitch, roll - 1.67, 2],
    [2, 0, 112, 225, 113, 115.23, 174.7, 87.02, 0, 0, 1.48, 1],
    [3, 167, 0, 168, 298, 325.86, 201.26, 177.8, yaw, pitch, roll - 1.13, 2],
    [3, 0, 299, 335, 298, 174.73, 469.52, 236.74, 0, 0, 0.23, 1],
    [4, 11, 75, 468, 314, 251.97, 240.91, 186.7, 0, 0, 0.74, 1],
    [5, 0, 0, 1280, 1280, 639, 655, 607, 0, 0, 0, 1],
    [6, 0, 0, 1210, 774, 642, 571, 564, ...poses.tabletop, 2],
];
async function capture() {
    fs.mkdirSync(out, { recursive: true });
    const errors = [];
    const metrics = [];
    const bundle = await build({
        stdin: {
            resolveDir: __dirname,
            contents: `
import * as T from 'three'
import {surface} from './surface.js'
const renderer=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
const scene=new T.Scene(), view=new T.OrthographicCamera(-1,1,1,-1,.01,12)
view.position.z=4
const u={mode:{value:0},time:{value:0},closeUp:{value:0}}
const loader=new T.TextureLoader()
const low=${fs.existsSync(path.resolve("dist/v2/base.png"))}
window.ready=Promise.all([loader.loadAsync('/plates.png'),low&&loader.loadAsync('/base.png')]).then(([tex,base])=>{
 tex.wrapS=T.RepeatWrapping
 tex.anisotropy=2
 u.fine={value:tex}
 u.refinement={value:0}
 const body=surface(base||tex,u);scene.add(body)
 window.draw=([i,x,y,w,h,cx,cy,r,yaw,pitch,roll,mode])=>{
 renderer.setSize(w,h)
 body.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,roll*Math.PI/180,'ZXY')
 u.mode.value=mode
 u.refinement.value=low&&r>460?1:0
 Object.assign(view,{left:(x-cx)/r,right:(x+w-cx)/r,top:(cy-y)/r,bottom:(cy-y-h)/r})
 view.updateProjectionMatrix()
 renderer.setClearColor(mode===2?0x322f31:mode?0x05080c:0xd8d7d5,1)
 renderer.render(scene,view)
 return renderer.domElement.toDataURL()
 }
 window.profile=(crops)=>{
   const gl=renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info')
   const device=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
   const result={device, size:[720,540], unit:'ms, including a synchronous pixel read'}
   const pixel=new Uint8Array(4)
   for (const [name,radius] of [['orbit',246],['close',2920]]){
     const shot=[0,0,0,720,540,360,270,radius,0,0,0,1]
     const a=window.draw(shot)
     const times=[]
     for(let i=0;i<30;i++){
       const start=performance.now()
       body.rotation.y=Math.sin(i*.25)*.168
       renderer.render(scene,view)
       gl.readPixels(360,270,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
       if(i>=6)times.push(+(performance.now()-start).toFixed(2))
     }
     times.sort((a,b)=>a-b)
     result[name]={median:(times[11]+times[12])/2,p95:times[22],frames:times.length,
          triangles:renderer.info.render.triangles,stable:a===window.draw(shot)}
     if(!result[name].stable)throw Error('Different pixels on return to '+name)
   }
   // Account for the camera shift before comparing pixels. Comparing a one-
   // pixel pan with a two-pixel pan reveals artifacts tied to derivative quads.
   result.pan={}
   const w=546, h=384
   for(const [name,x,y,r,mode,yaw=0,pitch=0] of crops){
     const shot=[0,0,0,w,h,w/2-x*r,h/2+y*r,r,yaw,pitch,0,mode]
     const pixels=dx=>{
       const frame=shot.slice()
       frame[5]-=dx
       window.draw(frame)
       const buffer=new Uint8Array(w*h*4)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
       return buffer
     }
     const first=pixels(0)
     for(const dx of [1,2]) {
       const next=pixels(dx)
       let sum=0
       for(let j=0;j<h;j++)for(let i=2;i<w-2;i++){
         const k=4*(j*w+i)
         for(let c=0;c<3;c++)sum+=Math.abs(first[k+c]-next[k+c-dx*4])
       }
       result.pan[name]??={}
       result.pan[name][dx]=+(sum/((w-4)*h*3)).toFixed(3)
     }
   }
   // At the subdivision threshold, compare both index buffers on the
   // same projection. Newly introduced vertices begin on the parent edges.
   const atRadius=(r,aim)=>{
     view.userData.pixelRadius=r
     window.draw([0,0,0,576,576,288+aim*.25,288+aim*.16,aim,0,0,0,1])
     const pixels=new Uint8Array(576*576*4)
     gl.readPixels(0,0,576,576,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     return pixels
   }
   for (const [key,aim] of [['subdivisionError',282],['closeSubdivisionError',1140]]) {
     const coarse=atRadius(aim,aim),fine=atRadius(aim+.002,aim)
     let delta=0
     for(let i=0;i<coarse.length;i++)if(i%4<3)delta+=Math.abs(coarse[i]-fine[i])
     result[key]=+(delta/(576*576*3)).toFixed(4)
     if (result[key]>1) throw Error("Visible mesh jump at radius "+aim)
   }
   delete view.userData.pixelRadius
   return result
 }
})`,
        },
        write: false,
        bundle: true,
    });
    const b = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: process.env.HARDWARE
            ? ["--no-sandbox", "--enable-gpu", "--use-angle=gl-egl"]
            : [
                  "--no-sandbox",
                  "--use-angle=swiftshader",
                  "--enable-unsafe-swiftshader",
              ],
    });
    try {
        const p = await b.newPage();
        p.on("console", (m) => {
            if (m.type() === "error") errors.push(m.text());
        });
        p.on("pageerror", (e) => errors.push(String(e)));
        await p.route("http://localhost/**", (r) =>
            r.request().url().endsWith(".png")
                ? r.fulfill({
                      path: path.resolve(
                          "dist/v2",
                          path.basename(r.request().url())
                      ),
                  })
                : r.fulfill({ contentType: "text/html", body: "<body></body>" })
        );
        await p.goto("http://localhost/");
        await p.addScriptTag({ content: bundle.outputFiles[0].text });
        await p.evaluate(() => window.ready);
        if (process.env.BENCH) {
            const results = await p.evaluate((c) => window.profile(c), crops);
            console.log(results);
            fs.writeFileSync(
                path.join(out, "profile.json"),
                JSON.stringify(results, null, 2) + "\n"
            );
        }
        for (const [idx, shot] of shots.entries()) {
            if (process.env.BENCH === "only") break;
            if (process.env.PRIMARY && ![0, 6, 7].includes(idx)) continue;
            const [i, x, y, w, h] = shot;
            const photo = fs
                .readFileSync(path.join(src, i + "-Photo-" + i + ".jpg"))
                .toString("base64");
            const data = await p.evaluate((s) => window.draw(s), shot);
            const scale = Math.min(1, 760 / w);
            await p.setViewportSize({
                width: Math.ceil(w * scale * 2),
                height: Math.ceil(h * scale),
            });
            const error = await p.evaluate(
                async ({ x, y, w, h, data, scale, photo, shot }) => {
                    document.body.style =
                        "margin:0;overflow:hidden;background:#05080c";
                    document.body.innerHTML =
                        '<div style="transform-origin:0 0;transform:scale(' +
                        scale +
                        ");display:flex;width:" +
                        w * 2 +
                        'px"><div style="overflow:hidden;width:' +
                        w +
                        "px;height:" +
                        h +
                        'px"><img style="transform:translate(-' +
                        x +
                        "px,-" +
                        y +
                        'px)" src="data:image/jpeg;base64,' +
                        photo +
                        '"></div><img src="' +
                        data +
                        '"></div>';
                    await Promise.all(
                        [...document.images].map((im) => im.decode())
                    );
                    // Compare broad color and lighting on an equal-weight grid.
                    // Ignore the background, silhouette and partial edge tiles.
                    // This does not measure the accuracy of individual cracks.
                    const [, , , , , cx, cy, radius] = shot;
                    const tile = Math.max(1, Math.round(radius / 16));
                    const canvas = document.createElement("canvas");
                    canvas.width = w;
                    canvas.height = h;
                    const c = canvas.getContext("2d", {
                        willReadFrequently: true,
                    });
                    c.drawImage(document.images[0], -x, -y);
                    const a = c.getImageData(0, 0, w, h).data;
                    c.drawImage(document.images[1], 0, 0);
                    const b = c.getImageData(0, 0, w, h).data;
                    let error = 0,
                        channels = 0;
                    for (let j = 0; j + tile <= h; j += tile) {
                        for (let i = 0; i + tile <= w; i += tile) {
                            if (
                                Math.hypot(
                                    x + i + tile / 2 - cx,
                                    y + j + tile / 2 - cy
                                ) >
                                radius * 0.94
                            )
                                continue;
                            const delta = [0, 0, 0];
                            for (let dy = 0; dy < tile; dy++) {
                                for (let dx = 0; dx < tile; dx++) {
                                    const k = 4 * ((j + dy) * w + i + dx);
                                    for (let n = 0; n < 3; n++)
                                        delta[n] += a[k + n] - b[k + n];
                                }
                            }
                            for (const d of delta)
                                error += Math.abs(d) / (tile * tile);
                            channels += 3;
                        }
                    }
                    return +(error / channels).toFixed(2);
                },
                { x, y, w, h, data, scale, photo, shot }
            );
            metrics.push({ pair: idx + 1, photo: i, meanAbsoluteRGB: error });
            fs.writeFileSync(
                path.join(out, "render-" + (idx + 1) + ".png"),
                Buffer.from(data.split(",")[1], "base64")
            );
            await p.screenshot({
                path: path.join(out, "pair-" + (idx + 1) + ".png"),
            });
        }
        if (process.env.DETAIL) {
            for (const [name, x, y, r, mode, yaw = 0, pitch = 0] of crops) {
                const shot = [
                    0,
                    0,
                    0,
                    720,
                    540,
                    360 - x * r,
                    270 + y * r,
                    r,
                    yaw,
                    pitch,
                    0,
                    mode,
                ];
                const data = await p.evaluate((s) => window.draw(s), shot);
                fs.writeFileSync(
                    path.join(out, name + ".png"),
                    Buffer.from(data.split(",")[1], "base64")
                );
            }
        }
        if (errors.length) throw new Error(errors.join("\n"));
        if (!metrics.length) return;
        fs.writeFileSync(
            path.join(out, "metrics.json"),
            JSON.stringify(metrics, null, 2) + "\n"
        );
        console.table(metrics);
    } finally {
        await b.close();
    }
}
capture().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
