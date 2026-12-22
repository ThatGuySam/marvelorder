// marvelorder.com as it will be routed, on this machine. Both Workers run
// locally in workerd. Everything else is read from the live site.
//   node preview/home/local.mjs 8290 [netlify]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Miniflare, Response } from "miniflare";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
export async function start(port, homepage = "timeline") {
    const bundle = await build({
        entryPoints: [here("../mount/worker.js")], bundle: true, write: false, format: "esm",
        external: ["node:*"], conditions: ["workerd", "worker", "browser"], logLevel: "error",
    });
    const worker = (contents) => ({
        modules: [{ type: "ESModule", path: "worker.mjs", contents }], compatibilityDate: "2026-03-01",
    });
    const origin = async (request) => {
        const response = await fetch(request.url, { method: request.method, redirect: "manual" });
        const headers = new Headers(response.headers);
        headers.delete("content-encoding");
        headers.delete("content-length");
        return new Response(await response.arrayBuffer(), { status: response.status, headers });
    };
    const server = new Miniflare({
        port, upstream: "https://marvelorder.com",
        workers: [
            {
                ...worker(readFileSync(here("worker.js"), "utf8")),
                name: "marvelorder-home", routes: ["marvelorder.com/*"], outboundService: origin,
                bindings: { HOMEPAGE: homepage }, serviceBindings: { TIMELINE: "marvelorder-timeline" },
            },
            {
                ...worker(bundle.outputFiles[0].text), compatibilityFlags: ["nodejs_compat"],
                name: "marvelorder-timeline", routes: ["marvelorder.com/timeline", "marvelorder.com/timeline/*"],
                serviceBindings: {
                    ASSETS: (request) => {
                        const path = new URL(request.url).pathname;
                        const type = { css: "text/css", js: "text/javascript", html: "text/html", json: "application/json", webp: "image/webp" }[path.split(".").at(-1)];
                        try {
                            return new Response(readFileSync(here("../mount/dist" + path)), {
                                headers: { "Content-Type": type ?? "application/octet-stream", "Cache-Control": "public, max-age=0, must-revalidate" },
                            });
                        } catch {
                            return new Response("Missing", { status: 404 });
                        }
                    },
                    MEDIA: () => new Response("No video here", { status: 404 }),
                },
            },
        ],
    });
    await server.ready;
    return server;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [port, homepage] = process.argv.slice(2);
    await start(Number(port), homepage);
    console.log("Ready on http://127.0.0.1:" + port);
}
