import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
process.chdir(import.meta.dirname);
const outdir = process.env.BATTLE_OUT || "dist/v2";
await mkdir(outdir, { recursive: true });
await build({
    entryPoints: [
        "orbit.js",
        "texels.js",
        { in: "doomstadt/worker.js", out: "doomstadt-worker" },
    ],
    loader: { ".bin": "binary" },
    bundle: true,
    minify: true,
    format: "esm",
    outdir,
    legalComments: "external",
});
for (const file of [
    "index.html",
    "atlas.css",
    "city.css",
    ...[
        "canopy",
        "ash",
        "trees",
        "clouds",
        "calacatta",
        "sky-full-2k",
        "sky-band-4k",
        "sky-band-8k",
    ].map((name) => "doomstadt/assets/" + name + ".webp"),
    "../../docs/research/battleworld-press/earlier-back.jpg",
    "../../docs/research/battleworld-press/revised-front-metal.jpg",
    "../../docs/research/battleworld-press/revised-front.jpg",
    "../../docs/research/battleworld-press/revised-back.jpg",
    "../site/bebas.ttf",
    "../site/OFL.txt",
])
    await copyFile(file, outdir + "/" + file.split("/").pop());
if (!process.env.BATTLE_OUT) await import("./plates.mjs");
