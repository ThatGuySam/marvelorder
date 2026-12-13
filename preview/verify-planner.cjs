const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const base=process.argv[2];
(async()=>{
const b=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--disable-gpu"]});
try {
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
p.setDefaultTimeout(10000);
p.on("pageerror",console.error);
await p.goto(base+"/planner/");
await p.waitForSelector("#route .pick");
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.screenshot({path:".artifacts/planner/mobile.png"});
await p.click("#after");
await p.selectOption("#pace","1");
await p.locator("#depth").press("End");
assert.equal(await p.locator("#route > .pick").count(),8);
await p.locator("#route > .pick .logo").first().click();
await p.waitForSelector("#route summary");
assert.equal(await p.locator("#route > .pick").count(),7);
await p.locator("#route summary").first().click();
await p.locator("#route details .pick button:last-child").first().click();
await p.click("#save");
assert.equal(await p.locator("#saved .pick").count(),8);
await p.fill("#search","fantastic four");
assert.match(await p.innerText("#results"),/2005/);
assert.match(await p.innerText("#results"),/2015/);
await p.locator("#results .info").first().click();await p.click("dialog button");
await p.reload();await p.waitForSelector("#saved .pick");
assert.equal(await p.locator("#saved .logo[aria-pressed=true]").count(),1);
await p.goto(base+"/guides/what-can-i-skip-before-avengers-doomsday/");
await p.click(".save button");await p.click(".save a");
await p.waitForSelector("#saved .pick");assert.equal(await p.locator("#saved .pick").count(),8);
await p.click("#exports a");await p.waitForSelector(".workspace .png:enabled");
for(const [hash,n] of [["1.2.8ol3-1.z8pa.169ow.qgcs.8htx.8ol3-2.1z1eg.15kf6.95a7~VisionQuest",9],["1.0.1kki.1kkk.5gw2~X-Men%20rewatch",3],["1.0.jfom.qgcs~Before%20Secret%20Wars",2]]){
await p.goto("about:blank");await p.goto(base+"/#studio="+hash);
await p.waitForSelector(".workspace .png:enabled");
assert((await p.innerText(".selected")).endsWith(String(n)));
assert.equal(await p.isChecked(".dates input"),n!==9);
console.log("PASS",n,"titles",p.url());
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
