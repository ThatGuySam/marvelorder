import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
process.chdir(import.meta.dirname);
await mkdir("dist", { recursive: true });
await build({
    absWorkingDir: import.meta.dirname,
    entryPoints: ["main.js"],
    bundle: true,
    minify: true,
    format: "esm",
    splitting: true,
    outdir: "dist",
    legalComments: "external",
});
for (const file of [
    "index.html",
    "style.css",
    "../site/bebas.ttf",
    "../site/OFL.txt",
])
    await copyFile(file, "dist/" + file.split("/").pop());
