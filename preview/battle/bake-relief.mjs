// Reproduce the small northern elevation field from the original Skadi
// data. Attribution and the source URL are in the Doomstadt research notes.
// node bake-relief.mjs /path/to/N49E020.hgt.gz
import { readFile, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { columns, rows, spacing, datum, interval } from "./doomstadt/relief.js";

const source = gunzipSync(await readFile(process.argv[2]));
if (
    createHash("sha256").update(source).digest("hex") !==
    "49be69381b88ecf5ab7771f25c684fa1f1644a35131a044d1fb1332b20167a45"
)
    throw Error("Expected the N49E020 Skadi grid used for this study.");
const sample = (u, v) => source.readInt16BE(2 * (3601 * v + u));
function height(lat, lon) {
    const x = (lon - 20) * 3600,
        y = (50 - lat) * 3600;
    const u = Math.floor(x),
        v = Math.floor(y);
    const s = x - u,
        t = y - v;
    const column = (row) => sample(u, row) * (1 - s) + sample(u + 1, row) * s;
    return column(v) * (1 - t) + column(v + 1) * t;
}
const field = Buffer.alloc(columns * rows);
for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
        const lat = 49.116 + (j * spacing) / 111137,
            lon = 20.211 + ((i - columns / 2) * spacing) / 73000;
        const metres = height(lat, lon);
        if (!Number.isFinite(metres) || metres < 0)
            throw Error("Missing elevation");
        field[i + j * columns] = Math.max(
            0,
            Math.min(255, Math.round((metres - datum) / interval))
        );
    }
await writeFile(
    new URL("./doomstadt/assets/tatra.bin", import.meta.url),
    field
);
