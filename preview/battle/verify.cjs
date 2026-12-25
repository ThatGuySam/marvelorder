const { chromium } = require("playwright-core");
const fs = require("node:fs");
const server = require("node:http").createServer((req, res) => {
    const file = req.url.slice(1).split("?")[0] || "index.html";
    if (
        !/^[\w.-]+$/.test(file) ||
        !fs.existsSync(__dirname + "/dist/v2/" + file)
    )
        return res.writeHead(404).end();
    res.setHeader(
        "Content-Type",
        file.endsWith(".css")
            ? "text/css"
            : file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".png")
            ? "image/png"
            : "text/html"
    );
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
            for (const call of ["drawElements", "drawElementsInstanced"]) {
                const draw = gl[call];
                gl[call] = function (...args) {
                    draw.apply(this, args);
                    const program = this.getParameter(this.CURRENT_PROGRAM);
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
        await page.waitForFunction(() => window.frameState?.facing < -0.999);
        assert.equal(await page.getAttribute("#color", "aria-pressed"), "true");
        assert.equal(await page.locator(".pin:visible").count(), 0);
        if (process.env.BATTLE_EVIDENCE)
            await page.screenshot({
                path: process.env.BATTLE_EVIDENCE + "/tabletop.png",
            });
        await page.click("#reset");
        await page.waitForFunction(() => window.frameState?.facing > 0.999);
        assert.deepEqual(await read(), first);
        console.log("PASS reversed tabletop view and reset");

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
        await page.setViewportSize({ width: 1150, height: 850 });
        await page.reload();
        await page.waitForFunction(() => window.frameState?.fine === 1);
        assert.ok((await read()).scale > 790);
        if (process.env.BATTLE_EVIDENCE)
            await page.screenshot({
                path: process.env.BATTLE_EVIDENCE + "/core.png",
            });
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

        // Decode the actual terrain depth head-on, without the overhanging
        // plates, markers or sky. Both cameras use the same orthographic lens.
        await page.goto(url + "?color=1&pins=0");
        await page.waitForFunction(() => window.probes.length >= 2);
        const [floor, ledge, night] = await page.evaluate(() => {
            const {
                pixels,
                viewport,
                projection: p,
                modelView: m,
            } = window.probes.at(-2);
            const [, , w, h] = viewport;
            function radius(x, y) {
                const i = Math.floor(((1 + p[0] * x + p[12]) * w) / 2);
                const j = Math.floor(((1 + p[5] * y + p[13]) * h) / 2);
                const k = 4 * (j * w + i);
                const depth =
                    (pixels[k] * 65536 + pixels[k + 1] * 256 + pixels[k + 2]) /
                    16777215;
                const z = (depth * 2 - 1 - p[14]) / p[10] - m[14];
                return Math.hypot(x, y, z);
            }
            return [
                radius(-0.25, 0.16),
                radius(-0.4, 0.16),
                radius(0.733, -0.022),
            ];
        });
        assert.ok(floor > 0.54 && floor < 0.7, "Missing or filled interior");
        assert.ok(ledge > floor + 0.18, "Ribbed wall lost its relief");
        assert.ok(night > 0.85 && night < 1.05, "Cut reached the night side");
        console.log(
            "PASS closed interior, upper shelf and night radii",
            floor,
            ledge,
            night
        );
        await page.goto(url + "?view=core#helios");
        await page.waitForSelector("[data-phase=orbit]");

        const capture = async (selector) =>
            page.evaluate(async (selector) => {
                window.probes.length = 0;
                document.querySelector(selector).click();
                await new Promise((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve))
                );

                // A 4K download can complete between the callbacks and
                // schedule another frame. Compare one complete opaque pass.
                if (window.probes.length % 2)
                    throw Error("Incomplete opaque pass");
                return Promise.all(
                    window.probes
                        .slice(-2)
                        .map(async ({ pixels, ...draw }) => ({
                            ...draw,
                            covered: pixels.filter((v, i) => i % 4 === 3 && v)
                                .length,
                            depth: Array.from(
                                new Uint8Array(
                                    await crypto.subtle.digest(
                                        "SHA-256",
                                        pixels
                                    )
                                )
                            ).join(","),
                        }))
                );
            }, selector);

        for (const zoom of [1, 6]) {
            if (zoom > 1) {
                for (let i = 0; i < 8; i++) await page.keyboard.press("+");
            }

            const gold = await capture("#gold");
            const color = await capture("#color");

            assert.ok(gold.length >= 2, "Missing terrain or shards");
            assert.ok(gold[0].covered > 10000, "Empty terrain render");
            assert.deepEqual(
                color,
                gold,
                `Helios geometry/projection changed at ${zoom}x`
            );
        }
    } finally {
        await page.close();
    }
}

server.listen(0, "127.0.0.1", async () => {
    let browser;
    try {
        browser = await chromium.launch({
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
        const origin = "http://127.0.0.1:" + server.address().port + "/";
        await verifyZoom(browser, origin, assert);
        await verifyLights(browser, origin, assert);
        await verifyPhone(browser, origin, assert);
        await verifyClose(browser, origin, assert);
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
        const snap = async (name) => {
            await page.evaluate(
                () =>
                    new Promise((r) =>
                        requestAnimationFrame(() =>
                            requestAnimationFrame(() => r(true))
                        )
                    )
            );
            const image = await page.screenshot({
                path: process.env.BATTLE_EVIDENCE
                    ? process.env.BATTLE_EVIDENCE + "/" + name + ".png"
                    : undefined,
            });
            return image;
        };
        const white = await snap("ivory");
        await page.click("#color");
        assert.ok(!(await snap("living")).equals(white));
        await page.setViewportSize({ width: 390, height: 844 });
        await page.click("#index");
        await page.fill("input", "Helios");
        await page.click("#rows button");
        await snap("mobile");
        assert.match(await page.textContent("#era"), /Fan estimate/);
        assert.match(await page.getAttribute("header a", "href"), /#helios$/);
        await page.click("#notes");
        await page.click("#embed");
        assert.match(await page.inputValue("textarea"), /embed=1#helios/);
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
        await verifyTerrain(
            browser,
            `http://127.0.0.1:${server.address().port}/?embed=1`,
            assert
        );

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
