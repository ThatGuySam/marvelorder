const assert = require("node:assert/strict");

// Count live allocations instead of depending on a particular device's
// texture sizes. Use weak references so the test never keeps a mesh alive.
function countResources() {
    const gl = WebGL2RenderingContext.prototype;
    const live = (window.liveHandles = {});
    for (const kind of [
        "Buffer",
        "Texture",
        "VertexArray",
        "Framebuffer",
        "Program",
    ]) {
        live[kind] = 0;
        const handles = new WeakSet();
        const create = gl["create" + kind];
        const release = gl["delete" + kind];
        gl["create" + kind] = function (...args) {
            const handle = create.apply(this, args);
            if (handle) {
                handles.add(handle);
                live[kind]++;
            }
            return handle;
        };
        gl["delete" + kind] = function (handle) {
            if (handles.delete(handle)) live[kind]--;
            return release.call(this, handle);
        };
    }
    window.closedPhotos = 0;
    if (globalThis.ImageBitmap) {
        const close = ImageBitmap.prototype.close;
        ImageBitmap.prototype.close = function () {
            window.closedPhotos++;
            return close.call(this);
        };
    }
}
function compare(before, after) {
    for (const key of Object.keys(before.live)) {
        assert.ok(
            after.live[key] <= before.live[key] + 1,
            key + " allocation count grew between identical visits"
        );
    }
}

// Run separately because this deliberately exercises the 45-second
// phone cache on the real browser clock, with a working WebGL context.
module.exports = async function cache(browser, url, { observe, settle }) {
    const page = await browser.newPage({
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
        viewport: { width: 390, height: 844 },
    });
    async function snapshot(label) {
        const result = await page.evaluate(() => ({
            live: window.liveHandles,
            closed: window.closedPhotos,
            builds: performance.getEntriesByName("doomstadt-prepared").length,
            visits: performance
                .getEntriesByName("doomstadt-handoff")
                .map((m) => Math.round(m.duration)),
        }));
        console.log(label, JSON.stringify(result));
        return result;
    }
    async function visit(i) {
        await page.tap(i === 1 ? "#allow" : "#enterCity");
        await settle(page);
        for (const name of ["court", "garden", "map"]) {
            await page.tap("[data-shot=" + name + "]");
            await settle(page);
        }
        return snapshot("Visit " + i);
    }
    try {
        await observe(page);
        await page.addInitScript(countResources);
        await page.goto(url + "?city=skyline#doomstadt");
        const states = [];
        for (let i = 1; i <= 3; i++) {
            const shown = await visit(i);
            states.push(shown);
            assert.equal(shown.builds, 1);
            await page.tap("#cityBack");
            await page.waitForSelector("#enterCity");
            await page.waitForTimeout(1000);
            const away = await snapshot("Globe " + i);
            assert.ok(away.live.Framebuffer < shown.live.Framebuffer);
        }
        compare(states[1], states[2]);
        await page.waitForTimeout(46000);
        const idle = await snapshot("Idle globe");
        assert.ok(idle.live.Texture < states[2].live.Texture);
        assert.ok(idle.live.Buffer < states[2].live.Buffer);
        const last = await visit(4);
        assert.equal(last.builds, 2);
        assert.equal(last.visits.length, 4);
        compare(states[2], last);
        console.log(
            "PASS three visits share a scene, expiry releases GPU resources and re-entry rebuilds once"
        );
    } finally {
        await page.close();
    }
};
