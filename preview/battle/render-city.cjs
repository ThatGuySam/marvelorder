// Regenerate only the gallery's WebGL plates. Accept optional names,
// e.g. "node render-city.cjs latveria white". No remote assets needed.
const path = require("node:path");
const { build } = require("esbuild");
const { chromium } = require("playwright-core");
const sharp = require("sharp");
const output = path.resolve(
    __dirname,
    "../../docs/research/doomstadt-2026-12-31"
);

async function run() {
    const { plates } = await import("./doomstadt/references.js");
    const wanted = process.argv.slice(2);
    const names = wanted.length ? wanted : Object.keys(plates);
    if (names.some((name) => !Object.hasOwn(plates, name)))
        throw Error("Unknown study");
    const bundle = await build({
        absWorkingDir: __dirname,
        entryPoints: ["doomstadt/worker.js", "doomstadt/capture.js"],
        loader: { ".bin": "binary" },
        outdir: "dist/plates",
        bundle: true,
        minify: true,
        format: "esm",
        write: false,
    });
    const scripts = new Map(
        bundle.outputFiles.map(({ path: file, text }) => [
            path.basename(file),
            text,
        ])
    );
    const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
        args: process.env.HARDWARE
            ? ["--enable-gpu", "--use-angle=gl-egl"]
            : ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    });
    try {
        const page = await browser.newPage({
            viewport: { width: 1920, height: 1080 },
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => {
            if (m.type() === "error") errors.push(m.text());
        });
        await page.route("**/*", (route) => {
            const file = new URL(route.request().url()).pathname.slice(1);
            if (file === "")
                return route.fulfill({
                    contentType: "text/html",
                    body: '<!doctype html><body><script type="module" src="capture.js"></script></body>',
                });
            const source = scripts.get(
                file === "doomstadt-worker.js" ? "worker.js" : file
            );
            if (source)
                return route.fulfill({
                    contentType: "text/javascript",
                    body: source,
                });
            if (/^[\w-]+\.webp$/.test(file))
                return route.fulfill({
                    path: path.join(__dirname, "doomstadt/assets", file),
                });
            return route.abort();
        });
        await page.goto("http://localhost/");
        await page
            .waitForFunction(
                () => typeof window.drawPlate === "function",
                null,
                { timeout: 45000 }
            )
            .catch((e) => {
                throw errors.length ? Error(errors.join("\n")) : e;
            });
        for (const name of names) {
            const { portrait } = plates[name];
            const size = portrait
                ? { width: 1280, height: 1594 }
                : { width: 1920, height: 1080 };
            await page.setViewportSize(size);
            await page.evaluate((n) => window.drawPlate(n), name);
            const image = await page.screenshot();
            if (errors.length) throw Error(errors.join("\n"));
            const file = path.join(output, "render-" + name + ".webp");
            const {
                width,
                height,
                size: bytes,
            } = await sharp(image)
                .webp({ quality: 91, effort: 5 })
                .toFile(file);
            if (width !== size.width || height !== size.height)
                throw Error("Wrong frame size");
            console.log(name, width, height, bytes);
        }
    } finally {
        await browser.close();
    }
}
run().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
