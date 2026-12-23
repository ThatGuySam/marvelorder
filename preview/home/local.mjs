// marvelorder.com as it will be routed, on this machine. All three Workers run
// locally in workerd with local storage. Everything else is read from the live site.
//   node preview/home/local.mjs 8290 [netlify] [RECORD_FILE]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Miniflare, Response } from "miniflare";
import { recordKey } from "../../src/helpers/node/updater/release-record.ts";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// Bundled by Wrangler, as for a release
let updater;
function bundleUpdater() {
    if (updater) return updater;
    const out = mkdtempSync(join(tmpdir(), "marvelorder-updater-"));
    const wrangler = join(createRequire(import.meta.url).resolve("wrangler/package.json"), "../bin/wrangler.js");
    execFileSync(process.execPath, [wrangler, "deploy", "--dry-run", "--outdir", out, "--config", here("../updater/wrangler.jsonc")],
        { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, WRANGLER_SEND_METRICS: "false" } });
    updater = readFileSync(join(out, "worker.js"), "utf8");
    rmSync(out, { recursive: true });
    return updater;
}

// record: what KV holds at the start, as text
// source: answers what the updater fetches. Without it there is no updater and server.update() fails.
export async function start(port, homepage = "timeline", { record, source } = {}) {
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
    const kvNamespaces = { RELEASES: "releases" };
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
                kvNamespaces, d1Databases: { ACCOUNT_DB: "accounts" },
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
            ...(source ? [{
                ...worker(bundleUpdater()), compatibilityFlags: ["nodejs_compat"],
                name: "marvelorder-updater", kvNamespaces, outboundService: source,
            }] : []),
        ],
    });
    await server.ready;
    const kv = await server.getKVNamespace("RELEASES", "marvelorder-timeline");
    if (record !== undefined) await kv.put(recordKey, record);
    const db = await server.getD1Database("ACCOUNT_DB", "marvelorder-timeline");
    const sql = readFileSync(here("../mount/calendar.sql"), "utf8").replaceAll(/^--.*$/gm, "");
    await db.batch(sql.split(";").filter((text) => text.trim()).map((text) => db.prepare(text)));
    server.record = { get: () => kv.get(recordKey), delete: () => kv.delete(recordKey) };
    server.update = async () => {
        const { outcome } = await (await server.getWorker("marvelorder-updater")).scheduled({ cron: "41 1 * * *" });
        if (outcome !== "ok") throw Error("The updater ended with " + outcome);
        return kv.get(recordKey);
    };
    return server;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [port, ...options] = process.argv.slice(2);
    const file = options.find((option) => option.endsWith(".json"));
    await start(Number(port), options.includes("netlify") ? "netlify" : "timeline", file && { record: readFileSync(file, "utf8") });
    console.log("Ready on http://127.0.0.1:" + port);
}
