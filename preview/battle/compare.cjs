// Local-only reference rig. node compare.cjs <directory of six photos> <output directory>
const { chromium } = require("playwright-core"),
    { build } = require("esbuild");
const fs = require("node:fs"),
    path = require("node:path");
const [src, out] = process.argv.slice(2);
// Photo, crop [x,y,w,h], projected center and radius in ORIGINAL pixels,
// horizontal orbit, pitch, roll (degrees), material. Small insets are approximate.
const shots = [
    [1, 0, 0, 696, 392, 345, 195, 144, 0, 0, 0, 0],
    [2, 112, 0, 113, 112, 171, 68, 60, 180, 0, 0, 1],
    [2, 0, 112, 225, 113, 128, 195, 99, 1, -1, 0, 1],
    [3, 167, 0, 168, 298, 334, 174, 177, 180, 0, 0, 1],
    [3, 0, 299, 335, 298, 194, 452, 219, 2, -1, 0, 1],
    [4, 11, 75, 468, 314, 264, 222, 191, -4, 5, 0, 1],
    [5, 0, 0, 1280, 1280, 639, 655, 607, 0, 0, 0, 1],
    [6, 0, 0, 1210, 774, 642, 571, 564, 180, 0, 0, 1],
];
async function capture() {
    fs.mkdirSync(out, { recursive: true });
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
window.ready=new T.TextureLoader().loadAsync('/plates.png').then(tex=>{
 const body=surface(tex,u);scene.add(body)
 window.draw=([i,x,y,w,h,cx,cy,r,yaw,pitch,roll,mode])=>{
 renderer.setSize(w,h)
 body.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,roll*Math.PI/180,'ZXY')
 u.mode.value=mode
 Object.assign(view,{left:(x-cx)/r,right:(x+w-cx)/r,top:(cy-y)/r,bottom:(cy-y-h)/r})
 view.updateProjectionMatrix()
 renderer.setClearColor(mode?0x05080c:0xd8d7d5,1)
 renderer.render(scene,view)
 return renderer.domElement.toDataURL()
 }
})`,
        },
        write: false,
        bundle: true,
    });
    const b = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: [
            "--no-sandbox",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
        ],
    });
    try {
        const p = await b.newPage();
        p.on("console", (m) => {
            if (m.type() === "error") console.error(m.text());
        });
        await p.route("http://localhost/**", (r) =>
            r.request().url().endsWith("plates.png")
                ? r.fulfill({ path: path.resolve("dist/v2/plates.png") })
                : r.fulfill({ contentType: "text/html", body: "<body></body>" })
        );
        await p.goto("http://localhost/");
        await p.addScriptTag({ content: bundle.outputFiles[0].text });
        await p.evaluate(() => window.ready);
        for (const [idx, shot] of shots.entries()) {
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
            await p.evaluate(
                async ({ x, y, w, h, data, scale, photo }) => {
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
                },
                { x, y, w, h, data, scale, photo }
            );
            await p.screenshot({
                path: path.join(out, "pair-" + (idx + 1) + ".png"),
            });
        }
    } finally {
        await b.close();
    }
}
capture().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
