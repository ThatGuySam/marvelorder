// Run against the isolated /timeline mount with Playwright on NODE_PATH.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2];
const url = base + "/phase-three/";
(async () => {
    const browser = await chromium.launch({executablePath: "/usr/bin/chromium",
        args:["--no-sandbox","--disable-gpu"]});
    try {
        const mobile = {viewport:{width:390,height:844},hasTouch:true,isMobile:true};
        const plain = await browser.newPage({...mobile,javaScriptEnabled:false});
        await plain.goto(url);
        assert(await plain.isVisible("#directory h1"));
        const guides = await plain.locator('a[href*="/guides/"]').evaluateAll(a => a.map(l => l.href));
        assert.equal(guides.length,6);
        for (const [i, guide] of guides.entries()) {
            await plain.goto(guide);
            const data = JSON.parse(await plain.textContent('script[type="application/ld+json"]'));
            const issue = new URL(await plain.locator('a[href*="/issues/new"]').getAttribute("href"));
            assert.equal(issue.origin,"https://github.com");
            assert(issue.searchParams.get("body").includes(data.url));
            assert.equal(data.url,"https://marvelorder.com"+new URL(guide).pathname);
            assert.equal(await plain.locator("ol li").count(), [5,38,14,7,5,3][i]);
            assert(await plain.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
            await plain.screenshot({path:".artifacts/guide"+i+".png"});
        }
        console.log("PASS static directory, six guide lists, schema and mobile widths");
        const fail = await browser.newPage(mobile);
        await fail.route("**/main.js",r=>r.abort());
        await fail.goto(url);
        await fail.waitForSelector("#directory h1",{timeout:5000});
        console.log("PASS failed module fallback");
        for (const query of ["", "?scroll=legacy", "?scroll=native"]) {
            const native = query !== "?scroll=legacy";
            const p=await browser.newPage(mobile);
            p.setDefaultTimeout(8000);
            const errors=[];
            p.on("pageerror",e=>errors.push(e.message));
            let release;
            const blocked=new Promise(resolve=>release=resolve);
            await p.route("**/data.json",async r=>{await blocked;await r.continue()});
            await p.goto(url+query,{waitUntil:"domcontentloaded"});
            await p.waitForTimeout(350);
            assert(!await p.isVisible("#directory"));
            release();
            await p.waitForSelector("body.ready");
            assert(!await p.isVisible("#directory"));
            assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector("#rail")).touchAction),native?"pan-y":"none");
            const c=await p.context().newCDPSession(p);
            const touch=(type,y)=>c.send("Input.dispatchTouchEvent",{type,touchPoints:y?[{x:120,y}]:[]});
            const start=await p.evaluate(()=>scrollY);
            await touch("touchStart",620);
            for(let y=600;y>=340;y-=20) await touch("touchMove",y);
            await touch("touchEnd");
            await p.waitForTimeout(500);
            const distance=await p.evaluate(()=>scrollY)-start;
            assert(distance>160);
            assert(!await p.isVisible("dialog"));
            await p.click("#find");
            await p.fill("input[type=search]","Doomsday");
            await p.press("input[type=search]","Enter");
            await p.waitForSelector("dialog.details");
            assert.equal(new URL(p.url()).search,query);
            const report = new URL(await p.locator('dialog a[href*="/issues/new"]').getAttribute("href"));
            assert(report.searchParams.get("body").includes("https://marvelorder.com" + new URL(p.url()).pathname));
            await p.click("#close");
            await p.click("#settings");
            await p.getByText("Browse the text index").click();
            assert(await p.isVisible("#directory"));
            await p.getByText("Back to timeline").click();
            assert(!await p.isVisible("#directory"));
            await p.click("#out");
            await p.waitForTimeout(900);
            assert.equal(await p.textContent("#reset"),"75%");
            await p.setViewportSize({width:844,height:390});
            await p.waitForTimeout(350);
            assert.equal(new URL(p.url()).search,query);
            assert.deepEqual(errors,[]);
            console.log("PASS",query || "default native","swipe travel",distance,"search, close, text mode, zoom, rotate");
        }
    } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
