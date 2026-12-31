const { chromium, webkit } = require("playwright-core");
const fs = require("node:fs");
const server = require("node:http").createServer((req, res) => {
    const file =
        req.url.replace(/^\/(?:battleworld\/)?/, "").split("?")[0] || "index.html";
    if (
        !/^[\w.-]+$/.test(file) ||
        !fs.existsSync(__dirname + "/dist/v2/" + file)
    )
        return res.writeHead(404).end();
    res.setHeader(
        "Content-Type",
        file.endsWith(".glb")
            ? "model/gltf-binary"
            : file.endsWith(".jpg")
            ? "image/jpeg"
            : file.endsWith(".webp")
            ? "image/webp"
            : file.endsWith(".css")
            ? "text/css"
            : file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".png")
            ? "image/png"
            : "text/html"
    );
    if (file.endsWith(".glb"))
        res.setHeader("Content-Disposition", 'attachment; filename="' + file + '"');
    fs.createReadStream(__dirname + "/dist/v2/" + file).pipe(res);
});

// Hold back the big field while zooming, then exercise the real texture
// upload. Read the camera and blend from WebGL, without a debug API in the app.
async function verifyZoom(browser, url, assert) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        reducedMotion: "reduce",
    });
    let release;
    const delayed = new Promise((resolve) => {
        release = resolve;
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
        const seen = [];
        await page.route("**/*.png", async (route) => {
            const file = route.request().url().split("/").pop();
            seen.push(file);
            if (file === "plates.png") await delayed;
            await route.continue();
        });
        await page.addInitScript(() => {
            const gl = WebGL2RenderingContext.prototype;
            const upload = gl.texSubImage2D;
            gl.texSubImage2D = function (...args) {
                if (args.at(-1)?.byteLength === 4096 * 2048 * 4)
                    window.packedMap = true;
                return upload.apply(this, args);
            };
            for (const call of ["drawElements", "drawElementsInstanced"]) {
                const draw = gl[call];
                gl[call] = function (...args) {
                    draw.apply(this, args);
                    const program = this.getParameter(this.CURRENT_PROGRAM);
                    // Read the real alpha channel before the browser composites
                    // the canvas onto the page. An opaque black halo can be
                    // invisible in a comparison rendered on a dark backdrop.
                    if (
                        location.search === "?view=tabletop" &&
                        !this.getParameter(this.DEPTH_WRITEMASK) &&
                        window.frameState
                    ) {
                        const w = this.drawingBufferWidth,
                            h = this.drawingBufferHeight;
                        const rgba = new Uint8Array(w * h * 4);
                        this.readPixels(
                            0,
                            0,
                            w,
                            h,
                            this.RGBA,
                            this.UNSIGNED_BYTE,
                            rgba
                        );
                        const { scale, x, y } = window.frameState;
                        let dark = 0;
                        for (let i = 0; i < rgba.length; i += 4) {
                            if (
                                rgba[i + 3] < 32 ||
                                Math.max(rgba[i], rgba[i + 1], rgba[i + 2]) >
                                    rgba[i + 3] * 0.148
                            )
                                continue;
                            const dx = ((i / 4) % w) - x;
                            const dy = h - Math.floor(i / 4 / w) - y;
                            if (dx * dx + dy * dy > (1.06 * scale) ** 2) dark++;
                        }
                        window.shadowPixels = dark;
                    }
                    const refinement = this.getUniformLocation(
                        program,
                        "refinement"
                    );
                    if (!refinement) return;
                    const matrix = this.getUniform(
                        program,
                        this.getUniformLocation(program, "projectionMatrix")
                    );
                    const pose = this.getUniform(
                        program,
                        this.getUniformLocation(program, "modelViewMatrix")
                    );
                    window.frameState = {
                        facing: pose[0],
                        scale: (matrix[0] * innerWidth) / 2,
                        x: ((1 + matrix[12]) * innerWidth) / 2,
                        y: ((1 - matrix[13]) * innerHeight) / 2,
                        fine: this.getUniform(program, refinement),
                    };
                };
            }
        });
        await page.goto(url + "?color=1&pins=0");
        await page.waitForFunction(() => window.frameState?.scale > 100);
        assert.equal(await page.getAttribute("#color", "aria-pressed"), "true");
        assert.equal(await page.locator(".pin:visible").count(), 0);
        const read = () => page.evaluate(() => window.frameState);
        const first = await read();
        assert.deepEqual(seen, ["base.png"]);
        const site = (px, py, view) => [
            (px - view.x) / view.scale,
            (view.y - py) / view.scale,
        ];
        const anchor = site(323, 431, first);
        await page.mouse.move(323, 431);
        for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -140);
        await page.waitForFunction(() => window.frameState.scale > 475);
        const zoomed = await read();
        const underCursor = site(323, 431, zoomed);
        assert.ok(
            Math.hypot(underCursor[0] - anchor[0], underCursor[1] - anchor[1]) <
                0.0001,
            "Wheel lost its anchor"
        );
        const clip = { x: 70, y: 252, width: 260, height: 300 };
        const low = await page.screenshot({ clip });
        release();
        await page.waitForFunction(() => window.frameState.fine === 1);
        assert.deepEqual(await read(), { ...zoomed, fine: 1 });
        const high = await page.screenshot({ clip });
        assert.ok(!low.equals(high), "No additional relief after upload");
        for (const key of ["ArrowLeft", "ArrowRight"]) {
            await page.keyboard.press(key);
            await page.evaluate(
                () =>
                    new Promise((resolve) =>
                        requestAnimationFrame(() =>
                            requestAnimationFrame(resolve)
                        )
                    )
            );
            const after = await page.screenshot({ clip });
            assert.equal(
                after.equals(high),
                key === "ArrowRight",
                "Terrain drifted after the return pan"
            );
        }
        assert.deepEqual(seen, ["base.png", "plates.png"]);
        await page.click("#reset");
        await page.waitForFunction(() => window.frameState.scale < 180);
        const cdp = await page.context().newCDPSession(page);
        const touch = async (type, points) =>
            cdp.send("Input.dispatchTouchEvent", {
                type,
                touchPoints: points.map(([x, y], id) => ({ x, y, id })),
            });
        await touch("touchStart", [
            [210, 420],
            [290, 420],
        ]);
        await touch("touchMove", [
            [150, 430],
            [310, 430],
        ]);
        await touch("touchEnd", []);
        await page.waitForFunction(() => window.frameState.scale > 300);
        const pinched = await read();
        const a = site(250, 420, first),
            b = site(230, 430, pinched);
        assert.ok(
            Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.003,
            "Pinch midpoint drift"
        );
        assert.ok(Math.abs(pinched.scale / first.scale - 2) < 0.01);
        await touch("touchStart", [
            [150, 430],
            [310, 430],
        ]);
        await touch("touchMove", [
            [127, 459],
            [287, 459],
        ]);
        await touch("touchEnd", []);
        await page.waitForFunction(
            (x) => window.frameState.x < x - 22,
            pinched.x
        );
        const panned = await read();
        const underFingers = site(207, 459, panned);
        assert.ok(Math.abs(pinched.scale - panned.scale) < 0.01);
        assert.ok(
            Math.hypot(b[0] - underFingers[0], b[1] - underFingers[1]) < 0.003,
            "Ground slipped during a two-finger pan"
        );
        assert.deepEqual(seen, ["base.png", "plates.png"]);
        await page.keyboard.press("=");
        await page.click("#reset");
        await page.waitForFunction(() => window.frameState.scale < 180);
        assert.deepEqual(await read(), { ...first, fine: 1 });

        await page.goto(url + "?view=tabletop");
        await page.waitForFunction(
            () =>
                window.frameState?.facing < 0.95 &&
                window.shadowPixels !== undefined
        );
        assert.equal(
            await page.evaluate(() => window.shadowPixels),
            0,
            "Opaque glow outside the shell"
        );
        assert.ok(
            (await read()).facing > 0.92,
            "Unexpected tabletop longitude"
        );
        assert.equal(await page.getAttribute("#metal", "aria-pressed"), "true");
        assert.equal(await page.locator(".pin:visible").count(), 0);
        if (process.env.BATTLE_EVIDENCE)
            await page.screenshot({
                path: process.env.BATTLE_EVIDENCE + "/tabletop.png",
            });
        await page.click("#reset");
        await page.waitForFunction(() => window.frameState?.facing > 0.999);
        assert.deepEqual(await read(), first);
        console.log("PASS fitted tabletop view and reset");

        await page.goto(url + "?view=core");
        await page.waitForFunction(() => window.frameState?.fine === 1);
        const chamber = await read();
        assert.ok(chamber.facing > 0.97 && chamber.facing < 0.99);
        assert.ok(Math.abs(chamber.scale / first.scale - 2.72) < 0.01);
        const [x, y] = site(195, 434, chamber);
        assert.ok(
            Math.hypot(x + 0.338, y - 0.232) < 0.01,
            "Opening missed center"
        );
        assert.equal(await page.getAttribute("#color", "aria-pressed"), "true");
        assert.equal(await page.locator(".pin:visible").count(), 0);
        if (process.env.BATTLE_EVIDENCE)
            await page.screenshot({
                path: process.env.BATTLE_EVIDENCE + "/phone-core.png",
            });
        await page.click("#reset");
        await page.waitForFunction(() => window.frameState.scale < 180);
        assert.deepEqual(await read(), { ...first, fine: 1 });
        // Reset also removes the named shot from the shared URL.
        assert.doesNotMatch(page.url(), /view=core|pose=/);
        await page.setViewportSize({ width: 1150, height: 850 });
        await page.goto(url + "?view=core");
        await page.waitForFunction(() => window.frameState?.fine === 1);
        assert.ok((await read()).scale > 790);
        const detailed = await page.screenshot({
            path: process.env.BATTLE_EVIDENCE
                ? process.env.BATTLE_EVIDENCE + "/core.png"
                : undefined,
        });
        assert.ok(
            await page.evaluate(() => window.packedMap),
            "Missing transfer from the map worker"
        );
        // An old cached worker can still send a full-sized array of
        // altered channels. Reject it and reuse the downloaded PNG.
        let workers = 0;
        await page.route("**/texels.js", (route) => {
            workers++;
            return route.fulfill({
                contentType: "text/javascript",
                body: `onmessage = () => {
                    const width=4096, height=2048;
                    const pixels=new Uint8Array(width*height*4);
                    postMessage({width,height,pixels}, [pixels.buffer]);
                }`,
            });
        });
        for (const reason of ["stale worker", "no decompressor"]) {
            if (reason === "no decompressor") {
                await page.addInitScript(() => {
                    window.DecompressionStream = undefined;
                });
            }
            seen.length = 0;
            await page.reload();
            await page.waitForFunction(() => window.frameState?.fine === 1);
            assert.equal(workers, 1);
            assert.ok(!(await page.evaluate(() => window.packedMap)), reason);
            assert.deepEqual(seen, ["base.png", "plates.png"]);
            assert.ok(
                detailed.equals(await page.screenshot()),
                "Terrain changed with " + reason
            );
        }
        console.log(
            "PASS identical 4K terrain after a stale worker and without decompression, one download per map"
        );
        console.log(
            "PASS core angle and focus, 4K, phone reset and desktop resize"
        );
        assert.deepEqual(errors, []);
        console.log(
            "PASS 1K first frame, delayed 4K, stable pan, cursor zoom and two-finger pinch and pan"
        );
    } finally {
        release();
        await page.close();
    }
}
// Count pixels that actually brighten in the point-light pass. This catches
// lights that exist in memory but have slipped beneath the displaced surface.
async function verifyLights(browser, url, assert) {
    const page = await browser.newPage({
        viewport: { width: 430, height: 932 },
        reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    try {
        let requests = 0;
        await page.route("**/plates.png", (route) => {
            requests++;
            return route.abort();
        });
        await page.addInitScript(() => {
            const gl = WebGL2RenderingContext.prototype;
            const draw = gl.drawArrays;
            gl.drawArrays = function (...args) {
                if (args[0] !== this.POINTS) return draw.apply(this, args);
                const read = () => {
                    const pixels = new Uint8Array(320 * 320 * 4);
                    this.readPixels(
                        55,
                        294,
                        320,
                        320,
                        this.RGBA,
                        this.UNSIGNED_BYTE,
                        pixels
                    );
                    return pixels;
                };
                const before = read();
                draw.apply(this, args);
                const after = read();
                let bright = 0;
                for (let i = 0; i < after.length; i += 4) {
                    if (
                        after[i] - before[i] > 40 &&
                        after[i + 1] - before[i + 1] > 15
                    )
                        bright++;
                }
                window.lamps = bright;
            };
        });
        await page.goto(url + "?view=lights");
        await page.waitForFunction(() => window.lamps !== undefined);
        const first = await page.evaluate(() => window.lamps);
        assert.ok(first > 12, "Missing lights in the close view");
        assert.equal(requests, 1);
        assert.equal(await page.locator(".pin:visible").count(), 0);
        if (process.env.BATTLE_EVIDENCE)
            await page.screenshot({
                path: process.env.BATTLE_EVIDENCE + "/lamp-fallback.png",
            });
        await page.click("#gold");
        await page.waitForFunction(() => window.lamps === 0);
        await page.click("#color");
        await page.waitForFunction(() => window.lamps > 0);
        assert.equal(await page.evaluate(() => window.lamps), first);
        for (let i = 0; i < 3; i++) await page.click("#plus");
        await page.waitForFunction((before) => window.lamps > before, first);
        const close = await page.evaluate(() => window.lamps);
        assert.equal(requests, 1);
        assert.deepEqual(errors, []);
        console.log(
            "PASS failed 4K response, gold hides lights, illuminated pixels at 4× and 12×",
            first,
            close
        );
    } finally {
        await page.close();
    }
}

function observeTerrain(page) {
    return page.addInitScript(() => {
        const gl = WebGL2RenderingContext.prototype;
        const draw = gl.drawElementsInstanced;
        const plain = gl.drawElements;
        window.activity = { terrain: 0, cached: 0, sizes: [], fine: 0 };
        gl.drawElementsInstanced = function (...args) {
            draw.apply(this, args);
            // Context loss may interrupt a draw after it has started.
            if (this.isContextLost()) return;
            const program = this.getParameter(this.CURRENT_PROGRAM);
            const fine = this.getUniformLocation(program, "refinement");
            if (!fine) return;
            window.activity.fine = this.getUniform(program, fine);
            window.activity.terrain++;
            window.activity.sizes.push(this.drawingBufferWidth);
        };
        gl.drawElements = function (...args) {
            plain.apply(this, args);
            // Context loss may interrupt a draw after it has started.
            if (this.isContextLost()) return;
            const program = this.getParameter(this.CURRENT_PROGRAM);
            if (this.getUniformLocation(program, "backdropDepth"))
                window.activity.cached++;
        };
    });
}

// Let the browser present the last WebGL draw before reading the page.
async function settledShot(page, name, scale = "device") {
    await page.evaluate(
        () =>
            new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve))
            )
    );
    return page.screenshot({
        scale,
        path: process.env.BATTLE_EVIDENCE
            ? process.env.BATTLE_EVIDENCE + "/" + name + ".png"
            : undefined,
    });
}

// The fourth byte is a terrain field. An image decoder can multiply the
// other three by it without throwing. Reproduce this on both image routes
// so that a successful upload alone cannot pass the phone regression.
async function verifyFinishes(browser, url, assert) {
    const sharp = require("sharp");
    const page = await browser.newPage({
        viewport: { width: 430, height: 776 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
    });
    let release;
    const held = new Promise((resolve) => {
        release = resolve;
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
        await observeTerrain(page);
        await page.route("**/plates.png", async (route) => {
            await held;
            await route.continue();
        });
        // WebKit exercises its native decode path. Inject the same failure
        // on Chromium so the ordinary test run reproduces it too.
        if (browser.browserType() === chromium) {
            // SwiftShader can take over 45 seconds to present the first
            // high-density phone frame on a shared CPU.
            if (!process.env.HARDWARE) page.setDefaultTimeout(150_000);
            await page.route("**/texels.js", async (route) => {
                const response = await route.fetch();
                const inject = () => {
                    if (typeof VideoFrame === "undefined") return;
                    const copy = VideoFrame.prototype.copyTo;
                    VideoFrame.prototype.copyTo = async function (
                        bytes,
                        ...args
                    ) {
                        const layout = await copy.call(this, bytes, ...args);
                        for (let i = 0; i < bytes.length; i += 4)
                            for (let c = 0; c < 3; c++)
                                bytes[i + c] = Math.round(
                                    (bytes[i + c] * bytes[i + 3]) / 255
                                );
                        return layout;
                    };
                };
                await route.fulfill({
                    response,
                    body: "(" + inject + ")();\n" + (await response.text()),
                });
            });
            await page.addInitScript(() => {
                const bitmap = window.createImageBitmap;
                window.createImageBitmap = (blob, options) =>
                    bitmap(blob, {
                        ...options,
                        premultiplyAlpha: "premultiply",
                    });
            });
        }
        // Compare all four channels at upload, including texels that
        // happen to be on the far side in the captures below.
        await page.addInitScript(() => {
            const gl = WebGL2RenderingContext.prototype;
            const upload = gl.texSubImage2D;
            gl.texSubImage2D = function (...args) {
                const bytes = args.at(-1);
                if (bytes?.byteLength === 4096 * 2048 * 4)
                    window.terrainHash = crypto.subtle
                        .digest("SHA-256", bytes)
                        .then((hash) => Array.from(new Uint8Array(hash)));
                return upload.apply(this, args);
            };
        });
        await page.goto(url + "?pins=0&finish=metal");
        await page.waitForFunction(() => window.activity.terrain > 0);
        const radius = 430 * 0.445;
        let yaw = 0,
            pitch = 0;
        const orbit = async (a, b, zoom = 1) => {
            const scale = (radius * zoom * Math.PI) / 180;
            await page.mouse.move(214, 401);
            await page.mouse.down();
            // A finish or zoom draw can land between mouse-down and the
            // actual drag. Only count frames drawn after the new pose.
            await page.evaluate(() => {
                addEventListener(
                    "pointermove",
                    () => {
                        activity.sizes.length = 0;
                    },
                    { once: true }
                );
            });
            await page.mouse.move(
                214 + scale * (a - yaw),
                401 + scale * (b - pitch)
            );
            await page.mouse.up();
            yaw = a;
            pitch = b;
            await page.waitForFunction(
                () => activity.sizes.at(-1) === innerWidth * 2.5
            );
        };
        const sample = async (name, zoom = 1) => {
            // Average small patches inside the visible disc. Exclude the
            // limb and controls so resizing at rest cannot hide a flood.
            const half = Math.floor(radius * zoom * 0.86);
            const png = await settledShot(page, name, "css");
            const pixels = await sharp(png)
                .extract({
                    left: 215 - half,
                    top: 400 - half,
                    width: 2 * half,
                    height: 2 * half,
                })
                .resize(48, 48)
                .removeAlpha()
                .raw()
                .toBuffer();
            let n = 0,
                ivory = 0,
                blue = 0,
                gold = 0;
            for (let i = 0; i < 48 * 48; i++) {
                if (
                    ((i % 48) - 23.5) ** 2 + (Math.floor(i / 48) - 23.5) ** 2 >
                    24 ** 2
                )
                    continue;
                const r = pixels[i * 3],
                    g = pixels[i * 3 + 1],
                    b = pixels[i * 3 + 2];
                if (
                    Math.min(r, g, b) > 115 &&
                    Math.max(r, g, b) - Math.min(r, g, b) < 20
                )
                    ivory++;
                if (r < 65 && b > r * 1.6 && b > g + 18) blue++;
                if (r > 85 && r > 1.25 * b && r > g + 12) gold++;
                n++;
            }
            const coverage = {
                ivory: ivory / n,
                blue: blue / n,
                gold: gold / n,
            };
            const percent = (fraction) => (100 * fraction).toFixed(1) + "%";
            console.log(
                name,
                "navy",
                percent(coverage.blue),
                "stone",
                percent(coverage.ivory),
                "gold",
                percent(coverage.gold)
            );
            return coverage;
        };
        // Fitted from the three phone views. The 4K map must stay valid
        // after returning to the minimum zoom and changing the finish.
        await orbit(44.85, -16.8);
        const base = await sample("metal-base");
        const request = page.waitForResponse("**/plates.png");
        release();
        await page.waitForFunction(() => activity.fine === 1);
        const metal = await sample("metal-detailed");
        await page.click("#gold");
        await page.click("#minus");
        await orbit(60.5, 20.5, 0.73);
        const front = await sample("gold-front", 0.73);
        await orbit(-72, 17.5, 0.73);
        const back = await sample("gold-rear", 0.73);
        // Healthy renders give about 21% navy, 89% stone and 7–9%
        // gilt. Premultiplication produces 70% navy and up to 87% gilt.
        assert.ok(
            base.blue > 0.08 &&
                base.blue < 0.35 &&
                Math.abs(base.blue - metal.blue) < 0.05,
            "Metal flooded after the detailed map arrived"
        );
        for (const view of [front, back]) {
            assert.ok(
                view.ivory > 0.7 && view.gold > 0.01 && view.gold < 0.22,
                "White stone or gold coverage changed"
            );
        }
        const source = await sharp(await (await request).body())
            .flip()
            .raw()
            .toBuffer();
        const expected = require("node:crypto")
            .createHash("sha256")
            .update(source)
            .digest();
        assert.deepEqual(
            await page.evaluate(() => window.terrainHash),
            Array.from(expected),
            "4K texture channels changed before upload"
        );
        assert.deepEqual(errors, []);
        console.log(
            "PASS phone finish coverage before and after refinement, rotation and zoom-out"
        );
    } finally {
        release();
        await page.close();
    }
}

// Mobile layout can expand to fit an oversized canvas, even when the screen
// is only 430 CSS pixels wide. A desktop viewport with touch hides that bug.
async function verifyPhone(browser, url, assert) {
    const portrait = { width: 430, height: 932 };
    const landscape = { width: 932, height: 430 };
    const page = await browser.newPage({
        viewport: portrait,
        deviceScaleFactor: 3,
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
        await observeTerrain(page);
        await page.goto(url + "?view=lights");
        await page.waitForFunction(() => window.activity?.fine === 1);
        const cdp = await page.context().newCDPSession(page);
        const check = async ({ width, height }, name) => {
            // Stress the space around a camera cutout and the home indicator.
            const insets =
                width < height
                    ? { top: 59, left: 0, right: 0, bottom: 34 }
                    : { top: 0, left: 59, right: 59, bottom: 21 };
            await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
            const layout = await page.evaluate((safe) => {
                const canvas = document.querySelector("canvas");
                const controls = [
                    ...document.querySelectorAll(
                        "nav button, #tools button, footer button, header a"
                    ),
                ];
                const clipped = controls
                    .filter((el) => {
                        const r = el.getBoundingClientRect();
                        return (
                            r.top < safe.top ||
                            r.left < safe.left ||
                            r.right > innerWidth - safe.right ||
                            r.bottom > innerHeight - safe.bottom
                        );
                    })
                    .map((el) => el.id || el.tagName);
                return {
                    viewport: [innerWidth, innerHeight],
                    display: [canvas.clientWidth, canvas.clientHeight],
                    buffer: [canvas.width, canvas.height],
                    scroll: document.documentElement.scrollWidth,
                    clipped,
                };
            }, insets);
            assert.deepEqual(
                layout,
                {
                    viewport: [width, height],
                    display: [width, height],
                    buffer: [width * 2.5, height * 2.5],
                    scroll: width,
                    clipped: [],
                },
                name + " should fit the handset"
            );
            if (process.env.BATTLE_EVIDENCE) {
                // Wait for Chromium's native tap overlay to disappear.
                // It is outside the DOM and has no animationend event.
                if (name === "max" || name === "reset")
                    await page.waitForTimeout(350);
                await page.screenshot({
                    scale: "css",
                    path:
                        process.env.BATTLE_EVIDENCE + "/phone-" + name + ".png",
                });
            }
            // Compare the entire width of the terrain between the controls.
            // Chromium briefly paints a blue highlight on the tapped button.
            if (width < height)
                return page.screenshot({
                    clip: { x: 0, y: 136, width, height: 460 },
                });
        };
        const redraw = async (action) => {
            const draws = await page.evaluate(() => window.activity.terrain);
            await action();
            await page.waitForFunction(
                (n) => window.activity.terrain > n,
                draws
            );
        };
        const first = await check(portrait, "night");
        for (let i = 0; i < 3; i++) await redraw(() => page.tap("#plus"));
        const near = await check(portrait, "max");
        assert.ok(!near.equals(first), "Tap zoom did not change the view");
        await redraw(() => page.setViewportSize(landscape));
        await check(landscape, "landscape");
        await redraw(() => page.setViewportSize(portrait));
        const back = await check(portrait, "return");
        assert.ok(back.equals(near), "Rotation lost the 12× focus");
        await redraw(() => page.tap("#reset"));
        await page.waitForSelector("body:not(.close)");
        await check(portrait, "reset");
        assert.deepEqual(errors, []);
        console.log(
            "PASS 3× mobile viewport, safe areas, tap to 12×, landscape and exact portrait return"
        );
    } finally {
        await page.close();
    }
}

// Check the physical draw size on a dense screen, then stop the camera and
// verify that animated frames reuse depth without leaving stale terrain.
async function verifyClose(browser, url, assert) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
    });
    try {
        await observeTerrain(page);
        await page.goto(url + "?view=lights");
        await page.waitForFunction(() => window.activity?.fine === 1);
        const capture = async (name) =>
            page.screenshot({
                path: process.env.BATTLE_EVIDENCE
                    ? process.env.BATTLE_EVIDENCE + "/" + name + ".png"
                    : undefined,
            });
        // The first complete 4K draw may still be in the GPU queue.
        // Read back its result only once the browser has presented it.
        await page.evaluate(async () => {
            const gl = document.querySelector("canvas").getContext("webgl2");
            const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
            gl.flush();
            const deadline = performance.now() + 12000;
            while (gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED) {
                if (performance.now() > deadline)
                    throw Error("Night view did not finish drawing");
                await new Promise(requestAnimationFrame);
            }
            gl.deleteSync(done);
            await new Promise(requestAnimationFrame);
        });
        const a = await capture("night");
        await page.mouse.move(134, 398);
        await page.mouse.down();
        await page.mouse.move(179, 435, { steps: 6 });
        await page.mouse.up();
        await page.waitForFunction(
            () =>
                window.activity.sizes.some((w) => w < 780) &&
                window.activity.sizes.at(-1) === 780
        );
        assert.ok(!a.equals(await capture("night-pan")));
        await page.click("#plus");
        await page.waitForFunction(() => window.activity.cached >= 3);
        const snapshot = () => page.evaluate(() => window.activity);
        const first = await snapshot();
        await page.waitForFunction(
            (c) => window.activity.cached >= c + 3,
            first.cached
        );
        const later = await snapshot();
        assert.equal(
            first.terrain,
            later.terrain,
            "Expected reuse at a fixed pose"
        );
        await page.click("#gold");
        await page.waitForFunction(
            (c) => window.activity.terrain > c,
            later.terrain
        );
        await page.setViewportSize({ width: 430, height: 932 });
        await page.waitForFunction(() => window.activity.sizes.at(-1) === 860);
        await page.click("#color");
        const restored = await page.evaluate(async () => {
            const canvas = document.querySelector("canvas");
            const ext = canvas
                .getContext("webgl2")
                .getExtension("WEBGL_lose_context");
            if (!ext) return false;
            const refresh = new Promise((resolve) =>
                canvas.addEventListener(
                    "webglcontextrestored",
                    () => resolve(window.activity.terrain),
                    { once: true }
                )
            );
            canvas.addEventListener(
                "webglcontextlost",
                (event) => {
                    event.preventDefault();
                    setTimeout(() => ext.restoreContext(), 100);
                },
                { once: true }
            );
            ext.loseContext();
            return refresh;
        });
        if (restored !== false) {
            await page.waitForFunction(
                (n) =>
                    window.activity.terrain > n && window.activity.fine === 1,
                restored
            );
            const count = (await snapshot()).cached;
            await page.waitForFunction(
                (n) => window.activity.cached > n + 2,
                count
            );
            console.log(
                "PASS 4K terrain and cached depth restored after WebGL context loss"
            );
        }
        await page.click("#reset");
        await page.waitForFunction(() =>
            document.querySelector("body:not(.close)")
        );
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.click("#reset");
        await page.waitForFunction(() => window.activity.sizes.at(-1) === 860);
        assert.deepEqual(errors, []);
        console.log(
            "PASS 2× screen, 4K night, full resolution after drag, depth reuse and refresh on mode and resize"
        );
    } finally {
        await page.close();
    }
}

// Check visible pixels at orbital zoom, where there are no battle effects.
// The glow should travel from the opening to the night side, then settle.
async function verifySurge(browser, url, assert) {
    const page = await browser.newPage({
        viewport: { width: 560, height: 580 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
        await observeTerrain(page);
        await page.addInitScript(() => {
            const gl = WebGL2RenderingContext.prototype;
            const draw = gl.drawElements;
            const schedule = window.requestAnimationFrame.bind(window);
            let clock = 0;
            window.requestAnimationFrame = (fn) =>
                schedule(() => fn(10000 + clock));
            window.advance = async (ms) => {
                while (clock < ms) {
                    clock += 100;
                    await new Promise(requestAnimationFrame);
                }
            };
            window.highlights = [];
            let base;
            gl.drawElements = function (...args) {
                draw.apply(this, args);
                const loc = this.getUniformLocation(
                    this.getParameter(this.CURRENT_PROGRAM),
                    "surge"
                );
                if (!loc) return;
                const t = this.getUniform(
                    this.getParameter(this.CURRENT_PROGRAM),
                    loc
                );
                if (
                    base &&
                    Math.abs(t - 0.3) > 0.011 &&
                    Math.abs(t - 0.68) > 0.011
                )
                    return;
                const w = this.drawingBufferWidth,
                    h = this.drawingBufferHeight;
                const px = new Uint8Array(w * h * 4);
                this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, px);
                if (!base) {
                    base = px;
                    return;
                }
                let x = 0,
                    count = 0;
                for (let i = 0; i < px.length; i += 4) {
                    if (px[i + 1] - base[i + 1] < 19) continue;
                    count++;
                    x += (i / 4) % w;
                }
                window.highlights.push({ x: x / count / w, count });
            };
        });
        await page.goto(url + "?color=1&pins=0");
        await page.waitForFunction(() => window.activity.cached > 0);
        const [early, late] = await page.evaluate(async () => {
            await window.advance(5200);
            return window.highlights;
        });
        assert.ok(early.count > 150 && late.count > 150);
        assert.ok(early.x + 0.2 < late.x);
        const after = await page.evaluate(() => window.activity);
        await page.evaluate(() => window.advance(5900));
        assert.deepEqual(await page.evaluate(() => window.activity), after);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.click("#metal");
        await page.click("#color");
        await page.evaluate(() => window.advance(6600));
        assert.equal(
            await page.evaluate(() => window.activity.cached),
            after.cached
        );
        assert.deepEqual(errors, []);
        console.log(
            "PASS green light travels across the shell, settles and respects reduced motion",
            early,
            late
        );
    } finally {
        await page.close();
    }
}

// Advance the page's animation clock in steps. Probe the actual uniforms
// submitted to the depth composite so a change in the startup view, event
// scheduler or material controls cannot silently cancel the first shock.
async function verifyImpact(browser, url, assert, view) {
    const flight = view === "phoenix";
    const ms = flight ? 30000 : 24000;
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
        await page.addInitScript(() => {
            window.elapsed = 0;
            window.ignition = Infinity;
            window.sections = 0;
            const schedule = window.requestAnimationFrame.bind(window);
            window.requestAnimationFrame = (fn) =>
                schedule(() => {
                    // Simulate a compilation stall after the ignition frame.
                    fn(
                        10000 +
                            window.elapsed +
                            (window.elapsed > window.ignition ? 1500 : 0)
                    );
                });
            const gl = WebGL2RenderingContext.prototype;
            const upload = gl.texSubImage2D;
            gl.texSubImage2D = function (...args) {
                const data = args.at(-1);
                if (
                    data?.width === 4096 ||
                    data?.byteLength === 4096 * 2048 * 4
                )
                    window.mapSent = true;
                return upload.apply(this, args);
            };
            const draw = gl.drawElements;
            gl.drawElements = function (...args) {
                draw.apply(this, args);
                const program = this.getParameter(this.CURRENT_PROGRAM);
                if (!this.getUniformLocation(program, "backdropDepth")) return;
                const read = (name) =>
                    Array.from(
                        this.getUniform(
                            program,
                            this.getUniformLocation(program, name + "[0]")
                        )
                    );
                window.pulse = {
                    time: window.elapsed,
                    center: read("flash").slice(0, 3),
                    light: read("radiance"),
                    wave: read("wave"),
                    glow: this.getUniform(
                        program,
                        this.getUniformLocation(program, "firelight")
                    )[3],
                    feathers: 0,
                };
            };
            const instanced = gl.drawElementsInstanced;
            gl.drawElementsInstanced = function (...args) {
                instanced.apply(this, args);
                const program = this.getParameter(this.CURRENT_PROGRAM);
                if (
                    this.isEnabled(this.SCISSOR_TEST) &&
                    this.getUniformLocation(program, "refinement")
                )
                    window.sections++;
                if (this.getUniformLocation(program, "age") && window.pulse)
                    window.pulse.feathers = args[4];
            };
        });
        // Keep the ordinary shot on the base map through ignition.
        // An unfinished 4K request must not block the first wave.
        let delayedMap;
        if (!flight)
            await page.route("**/plates.png", (route) => {
                delayedMap = route;
            });
        await page.goto(url + "?view=" + view);
        const frameAt = async (time) => {
            await page.evaluate(async (t) => {
                // A new texture may put a draw behind a GPU fence. Count
                // rendered steps, including the very first one under load.
                while (window.elapsed < t) {
                    window.elapsed = Math.min(t, window.elapsed + 100);
                    const deadline = performance.now() + 12000;
                    do {
                        await new Promise(requestAnimationFrame);
                        if (performance.now() > deadline)
                            throw Error(
                                "No impact frame at " + window.elapsed + " ms"
                            );
                    } while (window.pulse?.time !== window.elapsed);
                }
            }, time);
            await page.waitForFunction((t) => window.pulse?.time === t, time);
            return page.evaluate(() => window.pulse);
        };
        let intro = 0;
        let start = await frameAt(0);
        assert.equal(start.wave[0], 0);
        assert.equal(start.glow, 0);
        assert.equal(start.feathers, 0);
        while (start.wave[0] === 0 && intro < 2300) {
            intro += 100;
            start = await frameAt(intro);
        }
        assert.ok(
            intro >= 800 && intro <= 2200 && start.wave[0] > 0,
            "Unexpected delay before ignition at " + intro + "ms"
        );
        if (!flight) assert.ok(delayedMap && intro >= 1600 && intro <= 1700);
        await page.evaluate(() => {
            window.ignition = window.elapsed;
        });
        const sample = (time) => frameAt(intro + time);
        assert.ok(
            Math.min(...start.light) > 1.3 && start.wave[0] < 0.003,
            "Missing ignition"
        );
        const next = await sample(100);
        assert.ok(
            next.wave[0] > start.wave[0] && next.wave[0] < 0.005,
            "Skipped the first second during a slow first paint"
        );
        if (!flight) {
            await delayedMap.continue();
            await page.waitForFunction(() => window.mapSent);
            const detail = await sample(1100);
            assert.deepEqual(detail.center, start.center);
            assert.ok(await page.evaluate(() => window.sections > 0));
            const completed = await page.screenshot();
            // Invalidate the whole cache but keep time, pose and pins fixed.
            await page.evaluate(() => {
                window.pulse = null;
                const pins = document.querySelector("#markers");
                pins.click();
                pins.click();
            });
            await sample(1100);
            assert.ok(
                completed.equals(await page.screenshot()),
                "Partial terrain updates left a seam"
            );
        }
        const early = await sample(ms / 5);
        if (flight) {
            assert.ok(early.feathers > 80 && early.glow > 1);
            if (process.env.BATTLE_EVIDENCE)
                await page.screenshot({
                    path: process.env.BATTLE_EVIDENCE + "/phone-phoenix.png",
                });
        }
        await page.click("#metal");
        if (flight) {
            const silver = await sample(7200);
            assert.ok(silver.feathers > 80 && silver.glow > 1);
            assert.deepEqual(silver.center, start.center);
        }
        const middle = await sample(ms / 2);
        const late = await sample(ms * 0.875);
        assert.equal(late.feathers, 0);
        assert.equal(late.glow, 0);
        for (const frame of [next, early, middle, late]) {
            assert.deepEqual(frame.center, start.center);
            assert.ok(frame.wave[2] > 0.15 && frame.wave[3] === 0);
        }
        const radii = [start, early, middle, late].map((f) => f.wave[0]);
        assert.ok(radii[1] > 0.046 && radii[2] > 0.1 && radii[3] > 0.14);
        const speeds = radii
            .slice(1)
            .map((r, i) => (r - radii[i]) / [0.2, 0.3, 0.375][i]);
        assert.ok(
            speeds[0] > speeds[1] && speeds[1] > speeds[2] && speeds[2] > 0
        );
        const expired = await sample(ms + 100);
        assert.notDeepEqual(
            expired.center,
            start.center,
            JSON.stringify({ view, early, middle, late, expired })
        );
        if (flight) {
            await page.emulateMedia({ reducedMotion: "reduce" });
            await page.evaluate(
                () =>
                    new Promise((r) =>
                        requestAnimationFrame(() => requestAnimationFrame(r))
                    )
            );
            const still = await page.screenshot();
            await page.evaluate(async () => {
                for (let j = 0; j < 6; j++) {
                    window.elapsed += 100;
                    await new Promise(requestAnimationFrame);
                }
            });
            assert.ok(
                still.equals(await page.screenshot()),
                "Motion continued during reduced motion"
            );
            await page.click("#notes");
            assert.deepEqual(
                await page
                    .locator('#journal a[href^="?view="]')
                    .evaluateAll((links) =>
                        links.map((link) => new URL(link.href).search)
                    ),
                ["?view=impact", "?view=phoenix"]
            );
            await page.click("#embed");
            assert.match(
                await page.inputValue("textarea"),
                /view=phoenix&amp;finish=metal&amp;pins=0&amp;embed=1/
            );
            await page.click("#dismiss");
            await page.click("#markers");
            await page.click("#notes");
            await page.click("#embed");
            assert.match(
                await page.inputValue("textarea"),
                /view=phoenix&amp;finish=metal&amp;pins=1&amp;embed=1/
            );
            await page.click("#dismiss");
            await page.click("#reset");
            await page.click("#notes");
            await page.click("#embed");
            assert.doesNotMatch(
                await page.inputValue("textarea"),
                /view=phoenix/
            );
        }
        assert.deepEqual(errors, []);
        console.log(
            "PASS",
            view,
            intro,
            "ms before flash, decelerating wave, expiry after",
            ms / 1000,
            "s",
            radii
        );
    } finally {
        await page.close();
    }
}

async function verifyTerrain(browser, url, assert) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
    });

    try {
        await page.addInitScript(() => {
            const gl = WebGL2RenderingContext.prototype;
            const source = gl.shaderSource;
            window.probes = [];
            // A close-up may cull the gallery, the lining or a plate. Keep
            // only draws from the most recent full depth clear.
            const clear = gl.clear;
            gl.clear = function (mask) {
                if (mask & this.DEPTH_BUFFER_BIT) window.probes.length = 0;
                return clear.call(this, mask);
            };

            gl.shaderSource = function (shader, code) {
                if (
                    this.getShaderParameter(shader, this.SHADER_TYPE) ===
                        this.FRAGMENT_SHADER &&
                    /uniform\s+float\s+mode\s*;/.test(code)
                ) {
                    code =
                        code.replace(
                            /void\s+main\s*\(\s*\)\s*\{/,
                            "void originalMain(){"
                        ) +
                        `
                        void main() {
                            originalMain();
                            float d = floor(gl_FragCoord.z * 16777215.0);
                            gl_FragColor = vec4(
                                floor(d / 65536.0),
                                mod(floor(d / 256.0), 256.0),
                                mod(d, 256.0),
                                255.0
                            ) / 255.0;
                        }
                    `;
                }
                return source.call(this, shader, code);
            };

            for (const call of ["drawElements", "drawElementsInstanced"]) {
                const draw = gl[call];
                gl[call] = function (...args) {
                    // Exclude the transparent atmosphere.
                    if (!this.getParameter(this.DEPTH_WRITEMASK)) return;

                    const program = this.getParameter(this.CURRENT_PROGRAM);
                    const matrix = (name) =>
                        Array.from(
                            this.getUniform(
                                program,
                                this.getUniformLocation(program, name)
                            )
                        );

                    draw.apply(this, args);

                    const w = this.drawingBufferWidth;
                    const h = this.drawingBufferHeight;
                    const pixels = new Uint8Array(w * h * 4);
                    this.readPixels(
                        0,
                        0,
                        w,
                        h,
                        this.RGBA,
                        this.UNSIGNED_BYTE,
                        pixels
                    );

                    window.probes.push({
                        count: args[1] * (args[4] ?? 1),
                        projection: matrix("projectionMatrix"),
                        modelView: matrix("modelViewMatrix"),
                        viewport: Array.from(this.getParameter(this.VIEWPORT)),
                        pixels,
                    });
                };
            }
        });

        await require("./verify-spoilers.cjs").beforeCutoff(page);
        // Signed depth distinguishes the far wall of an empty shell from
        // an equally distant surface on the near side of the center.
        await page.goto(url + "?color=1&pins=0");
        await page.waitForFunction(() => window.probes.length >= 4);
        const [center, shaft, ledge, night] = await page.evaluate(() => {
            const {
                pixels,
                viewport,
                projection: p,
                modelView: m,
            } = window.probes.at(-1);
            const [, , w, h] = viewport;
            function depthAt(x, y) {
                const i = Math.floor(((1 + p[0] * x + p[12]) * w) / 2);
                const j = Math.floor(((1 + p[5] * y + p[13]) * h) / 2);
                const k = 4 * (j * w + i);
                if (pixels[k + 3] !== 255)
                    throw Error("Sky visible inside the shell");
                const depth =
                    (pixels[k] * 65536 + pixels[k + 1] * 256 + pixels[k + 2]) /
                    16777215;
                return (depth * 2 - 1 - p[14]) / p[10] - m[14];
            }
            return [
                depthAt(0, 0),
                depthAt(-0.244, 0.16),
                depthAt(-0.4, 0.16),
                Math.hypot(0.733, -0.022, depthAt(0.733, -0.022)),
            ];
        });
        assert.ok(
            Math.abs(center + 0.45) < 0.005,
            "Center line stopped inside the opening"
        );
        assert.ok(
            shaft < -0.26 && shaft > -0.38,
            "Missing far side of the chamber"
        );
        assert.ok(ledge > 0.5, "Ribbed wall lost its relief");
        assert.ok(night > 0.85 && night < 1.05, "Cut reached the night side");
        console.log(
            "PASS signed depths at center, inside the opening and at ledge, then night radius",
            center,
            shaft,
            ledge,
            night
        );
        const capture = async (selector) =>
            page.evaluate(async (selector) => {
                window.probes.length = 0;
                document.querySelector(selector).click();
                await new Promise((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve))
                );

                const pins = Array.from(
                    document.querySelectorAll(".pin:not([hidden])"),
                    (el) => [el.ariaLabel, el.style.transform]
                );
                const draws = await Promise.all(
                    window.probes.map(async ({ pixels, ...draw }) => ({
                        ...draw,
                        covered: pixels.filter((v, i) => i % 4 === 3 && v)
                            .length,
                        depth: Array.from(
                            new Uint8Array(
                                await crypto.subtle.digest("SHA-256", pixels)
                            )
                        ).join(","),
                    }))
                );
                return { draws, pins };
            }, selector);
        async function compare(label) {
            const gold = await capture("#gold");
            assert.ok(
                gold.draws.length && gold.draws.some((d) => d.covered > 10000),
                "Empty depth pass at " + label
            );
            for (const finish of ["#color", "#metal"]) {
                assert.deepEqual(
                    await capture(finish),
                    gold,
                    "Changed depth, camera or pins at " + label + " " + finish
                );
            }
        }
        await compare("front");
        await page.click("#markers");
        const step = Math.PI * 0.5 * 390 * 0.445;
        for (let i = 1; i < 4; i++) {
            await page.mouse.move(47, 427);
            await page.mouse.down();
            await page.mouse.move(47 + step, 427);
            await page.mouse.up();
            await page.waitForTimeout(200);
            await compare("quarter turn " + i);
        }
        for (const link of [
            "?view=tabletop",
            "?view=ivory",
            "?view=core#helios",
        ]) {
            await page.goto(url + link);
            await page.waitForSelector("[data-phase=orbit]");
            if (link.endsWith("#helios")) {
                assert.ok(await page.isVisible("#consent"));
                await page.click("#allow");
            }
            await compare(link);
        }
        assert.match(await page.textContent("aside h2"), /Helios/);
        for (let i = 0; i < 8; i++) await page.keyboard.press("+");
        await compare("Helios at 6x");
        console.log(
            "PASS identical geometry, camera and pin placement in three finishes around the globe"
        );
    } finally {
        await page.close();
    }
}

server.listen(0, "127.0.0.1", async () => {
    let browser;
    try {
        const checkWebKit = process.argv.includes("--webkit");
        browser = checkWebKit
            ? await webkit.launch()
            : await chromium.launch({
                  executablePath: "/usr/bin/chromium",
                  args: process.env.HARDWARE
                      ? ["--no-sandbox", "--enable-gpu", "--use-angle=gl-egl"]
                      : [
                            "--no-sandbox",
                            "--use-angle=swiftshader",
                            "--enable-unsafe-swiftshader",
                        ],
              });
        const assert = require("node:assert/strict");
        if (process.argv.includes("--links")) {
            const local =
                "http://127.0.0.1:" + server.address().port + "/battleworld/";
            return await require("./verify-links.cjs")(browser, local);
        }
        const live = process.argv.includes("--live");
        const origin = live
            ? "https://marvelorder.com/battleworld/"
            : "http://127.0.0.1:" + server.address().port + "/";
        if (process.argv.includes("--spoilers")) {
            return await require("./verify-spoilers.cjs")(
                browser, live ? origin : origin + "battleworld/"
            );
        }
        if (process.argv.includes("--quality")) {
            return await require("./verify-quality.cjs")(
                browser, live ? origin : origin + "battleworld/"
            );
        }
        if (process.argv.includes("--studies")) {
            return await require("./verify-studies.cjs")(
                browser,
                live ? origin : origin + "battleworld/"
            );
        }
        if(process.argv.includes("--city")) {
            return await require("./verify-city.cjs")(browser,live?origin:origin+"battleworld/");
        }
        const guides = require("./verify-guides.cjs");
        if (process.argv.includes("--guides")) {
            await guides(browser, origin, settledShot);
            return;
        }
        await verifyFinishes(browser, origin, assert);
        if (process.argv.includes("--finishes")) return;
        if (live) {
            await guides(browser, origin, settledShot);
            return;
        }
        if (checkWebKit) return;
        await verifyZoom(browser, origin, assert);
        await verifyLights(browser, origin, assert);
        await verifyPhone(browser, origin, assert);
        await verifyClose(browser, origin, assert);
        await verifySurge(browser, origin, assert);
        await verifyImpact(browser, origin, assert, "impact");
        await verifyImpact(browser, origin, assert, "phoenix");
        const page = await browser.newPage({
            viewport: { width: 1150, height: 850 },
            reducedMotion: "reduce",
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => {
            if (m.type() === "error") errors.push(m.text());
        });
        await page.goto(origin + "?embed=1");
        await page.waitForSelector("[data-phase=orbit]");
        const snap = (name) => settledShot(page, name);
        for (const selector of ["header a", "footer small"]) {
            assert.ok(await page.isVisible(selector));
        }
        assert.equal(await page.textContent("header a"), "marvelorder.com");
        assert.equal(
            await page.textContent("footer small"),
            "Not affiliated with Marvel."
        );
        const white = await snap("ivory");
        await page.click("#metal");
        const cast = await snap("metal");
        assert.ok(!cast.equals(white));
        await page.click("#color");
        const color = await snap("living");
        assert.ok(!color.equals(white) && !color.equals(cast));
        await page.setViewportSize({ width: 390, height: 844 });
        await page.click("#index");
        await page.fill("#list input", "Helios");
        assert.equal(await page.locator("#rows button").count(), 0);
        await page.click("#list [data-consent]");
        await page.click("#rows button");
        await snap("mobile");
        assert.match(await page.textContent("#era"), /Fan estimate/);
        assert.match(await page.getAttribute("header a", "href"), /#film-3$/);
        await page.click("#notes");
        assert.match(
            await page.getAttribute(
                '#journal a[href^="?view=phoenix"]',
                "href"
            ),
            /view=phoenix&embed=1$/
        );
        await page.click("#embed");
        assert.match(
            await page.inputValue("textarea"),
            /finish=color&amp;embed=1#film-3/
        );
        await page.click("#dismiss");
        await page.click("#clear");
        await page.click("#reset");
        await page.click("#gold");
        await page.click("#markers");
        const before = await snap("front");
        await page.mouse.move(180, 420);
        await page.mouse.down();
        await page.mouse.move(306, 455);
        await page.mouse.up();
        assert.ok(!(await snap("turned")).equals(before));
        for (let i = 0; i < 7; i++) await page.keyboard.press("+");
        await snap("near");
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.keyboard.press("+");
        const a = await snap("flash");
        await page.waitForTimeout(550);
        const b = await snap("after");
        assert.ok(!a.equals(b), "Expected close range animation");
        await page.click("#reset");
        await verifyTerrain(browser, origin, assert);
        await guides(browser, origin, settledShot);

        assert.deepEqual(errors, []);
        console.log(
            "PASS materials, phone, location, embed, orbit, close effects"
        );
    } catch (e) {
        console.error(e);
        process.exitCode = 1;
    } finally {
        await browser?.close();
        server.close();
    }
});
