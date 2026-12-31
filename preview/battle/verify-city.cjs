const assert = require("node:assert/strict");
const path = require("node:path");
const { readFile } = require("node:fs/promises");
const out = process.env.CITY_SHOTS;
async function inspect(page, name) {
    if (out) await page.screenshot({ path: path.join(out, name + ".png") });
}
// A material ID that was perspective-interpolated looked correct in
// Chromium but sparkled in WebKit. Inspect the actual stone, not just GL.
async function checkMarble(page) {
    const clip = { x: 482, y: 307, width: 52, height: 84 };
    const bytes = await page.screenshot({ clip });
    const stats = await page.evaluate(async (encoded) => {
        const photo = new Image();
        photo.src = "data:image/png;base64," + encoded;
        await photo.decode();
        const work = document.createElement("canvas");
        const w = (work.width = photo.width),
            h = (work.height = photo.height);
        const ctx = work.getContext("2d");
        ctx.drawImage(photo, 0, 0);
        const { data } = ctx.getImageData(0, 0, w, h);
        let variation = 0,
            total = 0;
        for (let i = w; i < w * h; i++) {
            total += data[4 * i];
            variation += Math.abs(data[i * 4] - data[(i - w) * 4]);
        }
        return {
            brightness: total / (w * (h - 1)),
            variation: variation / (w * (h - 1)),
        };
    }, bytes.toString("base64"));
    console.log("Crown", stats);
    assert.ok(stats.brightness > 110 && stats.brightness < 245);
    assert.ok(stats.variation < 8);
}
const errors = [];
async function observe(page) {
    await require("./verify-spoilers.cjs").beforeCutoff(page);
    await page.addInitScript(() => {
        window.visits = [];
        let active = false;
        const gl = WebGL2RenderingContext.prototype;
        const fence = gl.fenceSync,
            wait = gl.clientWaitSync;
        let first;
        gl.fenceSync = function (...args) {
            const f = fence.apply(this, args);
            if (document.querySelector("#stage")?.dataset.phase === "city") {
                if (!active) {
                    active = true;
                    first = f;
                    visits.push({ frames: [], submit: performance.now() });
                }
                visits.at(-1).frames.push(Math.round(performance.now()));
            } else active = false;
            return f;
        };
        gl.clientWaitSync = function (f, ...args) {
            const status = wait.call(this, f, ...args);
            if (first && first === f && status !== this.TIMEOUT_EXPIRED) {
                visits.at(-1).ready = performance.now();
                first = null;
            }
            return status;
        };
    });
    page.on("pageerror", (e) => {
        errors.push(String(e));
        console.error(String(e));
    });
    page.on("console", (m) => {
        if (
            m.type() === "error" ||
            /GL_INVALID|WebGL:|Doomstadt could not/i.test(m.text())
        ) {
            errors.push(m.text());
            console.error(m.text());
        }
    });
}
async function settle(page) {
    await page.waitForSelector('[data-phase="city"]:not([aria-busy])');
    await page.waitForFunction(
        () => document.querySelector("#cityBack").getAnimations().length === 0
    );
    await page.waitForTimeout(1200);
}
async function timings(page) {
    return await page.evaluate(() => ({
        marks: performance
            .getEntriesByType("mark")
            .filter((m) => m.name.startsWith("doomstadt"))
            .map((e) => [e.name, Math.round(e.startTime)]),
        handoff: performance
            .getEntriesByName("doomstadt-handoff")
            .map((e) => Math.round(e.duration)),
        gpu: visits.map((v) => ({
            lag: Math.round(v.ready - v.submit),
            firstSecond: v.frames
                .filter((t) => t - v.submit < 1000)
                .map((t) => Math.round(t - v.submit)),
        })),
    }));
}
async function files(page) {
    await page.click("#cityInfo");
    const links = page.locator(".cityFiles a[download]");
    assert.equal(await links.count(), 3);
    const auto = await page.evaluate(
        () =>
            performance
                .getEntriesByType("resource")
                .filter((request) =>
                    new URL(request.name).pathname.endsWith(".glb")
                ).length
    );
    assert.equal(auto, 0, "Visiting the city should never fetch its downloads");
    await links.first().scrollIntoViewIfNeeded();
    await inspect(page, "city-files");
    for (const file of [
        "doomstadt.glb",
        "doomstadt-tower.glb",
        "throne-room.glb",
    ]) {
        const [download] = await Promise.all([
            page.waitForEvent("download", { timeout: 18000 }),
            page.click('.cityFiles a[href="' + file + '"]'),
        ]);
        assert.equal(download.suggestedFilename(), file);
        const bytes = await readFile(await download.path());
        assert.equal(bytes.toString("ascii", 0, 4), "glTF");
        assert.equal(bytes.readUInt32LE(4), 2);
        assert.equal(bytes.readUInt32LE(8), bytes.length);
        await download.delete();
    }
    await page.click("#dismiss");
    console.log("PASS no eager GLB fetch and three complete binary downloads");
}
async function visit(browser, url) {
    const page = await browser.newPage({
        viewport: { width: 1366, height: 768 },
    });
    await observe(page);
    await page.addInitScript(() => {
        const gl = WebGL2RenderingContext.prototype;
        const locate = gl.getUniformLocation;
        const names = new WeakMap();
        window.lightProbe = {};
        window.sweep = [];
        gl.getUniformLocation = function (program, name) {
            const location = locate.call(this, program, name);
            if (location && ["sun", "sunMatrix"].includes(name))
                names.set(location, name);
            return location;
        };
        for (const method of ["uniform3f", "uniformMatrix4fv"]) {
            const upload = gl[method];
            gl[method] = function (location, ...args) {
                const name = names.get(location);
                if (name)
                    lightProbe[name] = method === "uniform3f" ? args : Array.from(args[1]);
                if (name === "sunMatrix" && lightProbe.sun)
                    sweep.push({ ...lightProbe });
                return upload.call(this, location, ...args);
            };
        }
    });
    try {
        await page.goto(url);
        await page.waitForSelector("[data-phase=orbit]");
        const pin = page.getByRole("button", {
            name: "Doomstadt",
            exact: true,
        });
        await pin.click();
        await page.waitForTimeout(680);
        await inspect(page, "pin");
        await page.click("#enterCity");
        await page.waitForSelector("#allow");
        // The warning stays open until the visitor decides, even after warmup.
        await page.waitForTimeout(2100);
        assert.ok(await page.isVisible("#allow"));
        assert.ok(await page.isHidden("#city"));
        await page.click("#avoid");
        assert.ok(await page.isVisible("#detail"));
        assert.ok(await page.isHidden("#city"));
        await page.click("#enterCity");
        await page.click("#allow");
        await settle(page);
        const play = page.locator("#cityOrbit");
        const selected = () => page.locator("[data-shot][aria-pressed=true]").getAttribute("data-shot");
        assert.equal(await play.getAttribute("aria-pressed"), "true");
        assert.equal(await selected(), "skyline");
        await play.click();
        await settle(page);
        assert.equal(await selected(), "skyline");
        await inspect(page, "skyline");
        console.log("Handoff", JSON.stringify(await timings(page)));
        const day = await page.evaluate(() => lightProbe);
        assert.ok(day.sun[0] > 0);
        await page.evaluate(() => sweep.length = 0);
        await page.click("#cityDusk");
        await page.waitForFunction(() => lightProbe.sun[1] < .028);
        await settle(page);
        const samples = await page.evaluate(() => sweep);
        assert.ok(samples.some(({ sun }) => Math.abs(sun[0]) < .65));
        for (const { sun, sunMatrix: m } of [day, ...samples]) {
            // The depth row of an orthographic projection points away from the light.
            const length = Math.hypot(m[2], m[6], m[10]);
            sun.forEach((v, i) => assert.ok(Math.abs(v + m[2 + 4*i] / length) < 1e-5));
        }
        console.log("PASS aligned solar and shadow directions", samples.length);
        await inspect(page, "dusk-skyline");
        const dusk = await page.evaluate(() => lightProbe);
        assert.ok(dusk.sun[0] < 0 && dusk.sun[1] < day.sun[1]);
        assert.equal(dusk.sunMatrix.length, 16);
        assert.notDeepEqual(dusk.sunMatrix, day.sunMatrix);
        await page.click("#cityDusk");
        await page.waitForFunction(y => lightProbe.sun[1] === y, day.sun[1]);
        await settle(page);
        assert.deepEqual(await page.evaluate(() => lightProbe), day);
        console.log("PASS western dusk, shadow projection and daylight return");
        for (const name of [
            "gate",
            "crown",
            "court",
            "garden",
            "market",
            "arena",
            "map",
        ]) {
            await page.click('[data-shot="' + name + '"]');
            await settle(page);
            await inspect(page, "view-" + name);
            if (name === "gate" || name === "crown") {
                if (name === "crown") await checkMarble(page);
                await page.click("#cityDusk");
                await page.waitForFunction(() => lightProbe.sun[1] < .028);
                await settle(page);
                await inspect(page, "dusk-" + name);
                assert.equal(
                    new URL(page.url()).searchParams.get("tower"),
                    "dark"
                );
                assert.ok(await page.isVisible("#cityStudy"));
                if (name === "gate") {
                    await page.click("#cityShare");
                    assert.match(
                        await page.inputValue("#code"),
                        /city=gate&tower=dark#doomstadt/
                    );
                    assert.match(
                        await page.textContent("#caption"),
                        /Latverian/
                    );
                    await page.waitForSelector("#download");
                    await page.click("#dismiss");
                }
                await page.click("#cityDusk");
                await page.waitForFunction(
                    () => !location.search.includes("tower=")
                );
                assert.ok(await page.isHidden("#cityStudy"));
            }
            if (name === "court") assert.ok(await page.isHidden("#cityDusk"));
            assert.ok(page.url().includes("city=" + name));
        }
        await files(page);
        await page.click("#cityBack");
        await page.waitForSelector("#enterCity");
        assert.ok(!page.url().includes("city="));
        await page.goForward();
        await settle(page);
        assert.ok(page.url().includes("city=map"));
        console.log("History", JSON.stringify(await timings(page)));
        assert.equal(await page.locator("[data-shot]").last().getAttribute("data-shot"), "court");
        assert.equal(await play.getAttribute("aria-pressed"), "true");
        for (const name of ["tower", "jewel", "gate", "court", "garden"]) {
            await page.click("[data-shot=" + name + "]");
            assert.equal(await play.getAttribute("aria-pressed"), "true");
            assert.equal(await selected(), name);
            await settle(page);
            assert.equal(await selected(), name);
            assert.equal(await play.getAttribute("aria-pressed"), "true");
        }
        await page.click("#cityDusk");
        assert.equal(await play.getAttribute("aria-pressed"), "true");
        await play.click();
        await page.waitForFunction(() => location.search.includes("328,") || location.search.includes("328%2C"));
        const garden = new URL(page.url()).searchParams.get("city").split(",").map(Number);
        assert.ok(garden[0] > -2.637 && garden[2] === 328);
        assert.equal(await selected(), "garden");
        await page.click('[data-shot="jewel"]');
        assert.equal(await selected(), "jewel");
        assert.equal(await play.getAttribute("aria-pressed"), "false");
        assert.equal(await page.getAttribute("#cityDusk", "aria-pressed"), "true");
        console.log("PASS orbit through flight, throne, exterior and lighting change");
    } finally {
        await page.close();
    }
    assert.deepEqual(errors, []);
}
async function phone(browser, url) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 2,
        reducedMotion: "reduce",
    });
    await observe(page);
    try {
        await page.goto(url + "?city=skyline#doomstadt");
        await page.waitForSelector("#allow");
        await page.click("#allow");
        await settle(page);
        await inspect(page, "phone");
        await page.tap('[data-shot="tower"]');
        assert.equal(await page.getAttribute("#cityOrbit", "aria-pressed"), "false");
        console.log("Phone handoff", JSON.stringify(await timings(page)));
        await page.click('[data-shot="court"]');
        await settle(page);
        await inspect(page, "court-phone");
        assert.ok(await page.isHidden("#cityDusk"));
        await page.click('[data-shot="market"]');
        await settle(page);
        await inspect(page, "market-phone");
        await page.click('[data-shot="arena"]');
        await settle(page);
        await inspect(page, "arena-phone");
        await page.click('[data-shot="map"]');
        await settle(page);
        await inspect(page, "map-phone");
        await page.click("#cityBack");
        await page.waitForSelector("#enterCity");
        await inspect(page, "phone-pin");
    } finally {
        await page.close();
    }
    assert.deepEqual(errors, []);
}
module.exports = async function verifyCity(browser, url) {
    if (process.argv.includes("--cache")) {
        await require("./verify-city-cache.cjs")(browser, url, {
            observe,
            settle,
        });
        assert.deepEqual(errors, []);
        return;
    }
    if (process.argv.includes("--loading")) {
        await require("./verify-city-loading.cjs")(browser, url, {
            observe,
            settle,
            inspect,
            checkMarble,
        });
        assert.deepEqual(errors, []);
        return;
    }
    if (process.argv.includes("--inputs")) {
        await require("./verify-city-inputs.cjs")(browser, url, {
            observe,
            inspect,
        });
        assert.deepEqual(errors, []);
        return;
    }
    await visit(browser, url);
    await phone(browser, url);
    console.log(
        "PASS city entry, spoiler controls, ten views, history and mobile"
    );
};
module.exports.settle = settle;
