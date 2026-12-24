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
async function verifyTerrain(browser, url, assert) {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
    });

    try {
        await page.addInitScript(() => {
            const gl = WebGL2RenderingContext.prototype;
            const source = gl.shaderSource;
            const draw = gl.drawElements;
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

            gl.drawElements = function (...args) {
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
                    count: args[1],
                    projection: matrix("projectionMatrix"),
                    modelView: matrix("modelViewMatrix"),
                    viewport: Array.from(this.getParameter(this.VIEWPORT)),
                    pixels,
                });
            };
        });

        await page.goto(url + "#helios");
        await page.waitForSelector("[data-phase=orbit]");

        const capture = async (selector) =>
            page.evaluate(async (selector) => {
                window.probes.length = 0;
                document.querySelector(selector).click();
                await new Promise((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve))
                );

                return Promise.all(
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
            args: [
                "--no-sandbox",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
            ],
        });
        const assert = require("node:assert/strict");
        const page = await browser.newPage({
            viewport: { width: 1150, height: 850 },
            reducedMotion: "reduce",
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => {
            if (m.type() === "error") errors.push(m.text());
        });
        await page.goto(
            "http://127.0.0.1:" + server.address().port + "/?embed=1"
        );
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
