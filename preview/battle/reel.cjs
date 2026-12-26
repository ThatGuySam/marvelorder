// Offline proof using production geometry and the same procedural effects.
const { chromium } = require("playwright-core"),
    { build } = require("esbuild");
const fs = require("node:fs"),
    path = require("node:path");
const root = process.argv[2];
async function capture() {
    fs.mkdirSync(root, { recursive: true });
    const js = await build({
        stdin: {
            resolveDir: __dirname,
            contents: `
import * as T from 'three'
import {surface} from './surface.js'
import {backdrop} from './backdrop.js'
import {chooseSite} from './sites.js'
import {createEvents,durations as seconds} from './events.js'
const world=new T.Scene(),camera=new T.OrthographicCamera(.558,.792,.077,-.157,.01,12)
camera.position.z=4
const render=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
render.setSize(576,576)
const out=document.createElement('canvas')
out.width=576;out.height=640
const c=out.getContext('2d')
const u={mode:{value:0},time:{value:0},closeUp:{value:1}}
const labels=['Blue strike','Violet storm','Golden braid','Green shockwave','Fireball','Sonic pressure','Optic beam','Firebird']
window.ready=new T.TextureLoader().loadAsync('/plates.png').then(tex=>{
 const planet=surface(tex,u)
 world.add(planet)
 const fx=new T.Group()
 world.add(fx)
 const draw=backdrop(render,world,camera,planet,fx,u)
 let last=-1, update
 const aim={x:.648,y:-.052}
 window.frame=(i,j)=>{
 u.mode.value=i===3 || i===4 || i===7 ? 1 : i%2
 const start=last!==i
 if(start){
    update?.dispose()
    // The beam's seed chooses a low incoming hit, so its front is visible.
    let seed=i===6 ? 87440 : 87432+i
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    update=createEvents(fx,u,random)
    last=i
 }
 // Use the same visible depth as the live page. A synthetic mark on the
 // outside of the sphere could put the wave in empty space above a valley.
 draw(true,false,start,pick=>{
    const site=()=>[chooseSite(pick(),camera,null,null,aim)]
    if(start)update(0,9,true,i,camera,site)
    // Sample the short approach more often, then follow the ground
    // wave that keeps travelling after the projectile disappears.
    const ground=i===0||i===5||i===6
    const burst=i===3||i===4||i===7
    const t=ground && j>=9 ?
      .77*seconds[i]+(j-9)/14*15 :
      j/(ground?9:24)*seconds[i]*(burst ? .999 : .77)
    if(j)update(t,9,true,i,camera,site)
    if(ground && j===20 && !(u.wave.value[0].x>.1))throw Error("Missing ground shock")
 })
 c.fillStyle='#12171b';c.fillRect(0,0,576,640)
 c.drawImage(render.domElement,0,0)
 c.fillStyle='#ffdda8';c.font='bold 19px sans-serif';c.fillText('0'+(i+1)+'   '+labels[i],24,615)
 c.fillStyle='#b1bbc4';c.font='15px sans-serif';c.fillText('BATTLEWORLD     /     9×',374,615)
 return out.toDataURL('image/jpeg',.94).split(',')[1]
 }
})`,
        },
        bundle: true,
        write: false,
    });
    const b = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: [
            "--no-sandbox",
            ...(process.env.HARDWARE
                ? ["--use-angle=gl-egl", "--enable-gpu"]
                : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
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
        await p.addScriptTag({ content: js.outputFiles[0].text });
        await p.evaluate(() => window.ready);
        for (let i = 0; i < 192; i += Number(process.env.REEL_STEP || 1)) {
            const data = await p.evaluate(
                (i) => window.frame(Math.floor(i / 24), i % 24),
                i
            );
            fs.writeFileSync(
                path.join(root, String(i).padStart(3, "0") + ".jpg"),
                Buffer.from(data, "base64")
            );
        }
    } finally {
        await b.close();
    }
}
capture().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
