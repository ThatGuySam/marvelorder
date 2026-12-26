import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
process.chdir(import.meta.dirname);
const outdir = process.env.BATTLE_OUT || "dist/v2";
await mkdir(outdir, { recursive: true });
await build({
    entryPoints: ["orbit.js"],
    bundle: true,
    minify: true,
    format: "esm",
    outdir,
    legalComments: "external",
});
for (const file of [
    "index.html",
    "texels.js",
    "atlas.css",
    "../site/bebas.ttf",
    "../site/OFL.txt",
])
    await copyFile(file, outdir + "/" + file.split("/").pop());
if (!process.env.BATTLE_OUT) await import("./plates.mjs");
