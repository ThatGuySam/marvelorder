// Convert prepared sheets locally with the same WASM encoder as the Worker.
// Use the current remote key list to keep newer uploads intact.
import * as photon from "@cf-wasm/photon";
import { animate } from "./webp.js";
import fs from "node:fs";
import sharp from "sharp";
const folder = ".artifacts/motion-cache/";
const known = new Set(
    JSON.parse(fs.readFileSync(process.argv[2])).map((k) => k.name)
);
const entries = JSON.parse(fs.readFileSync(folder + "batch.json"));
let chunk = [],
    size = 0,
    index = 0;
function flush() {
    if (!chunk.length) return;
    const file = folder + "upload-" + index++ + ".json";
    fs.writeFileSync(file, JSON.stringify(chunk));
    console.log(file, chunk.length, size);
    size = 0;
    chunk = [];
}
for (const entry of entries) {
    if (known.has(entry.key)) continue;
    const data = animate(
        photon,
        Buffer.from(entry.value, "base64"),
        entry.metadata.frames
    );
    const { pages } = await sharp(data, { animated: true }).metadata();
    if (pages !== 6) throw Error("Incomplete preview");
    const value = Buffer.from(data).toString("base64");
    if (size + value.length > 7500000) flush();
    chunk.push({
        key: entry.key,
        value,
        base64: true,
        metadata: { type: "image/webp" },
    });
    size += value.length;
}
flush();
