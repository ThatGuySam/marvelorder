import test from "node:test";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { unpackTerrain } from "./packed.js";

// Two Sub-filtered RGBA rows, with nonzero RGB even under zero alpha.
// Independently decoded in WebGL row order (the bottom row first).
const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAG0lEQVR4nGP8OLmRwfr3//+MCtMuMqacNk4BAFNbCIrPzzhoAAAAAElFTkSuQmCC",
    "base64"
);

test("terrain upload preserves all four bytes, wraps Sub deltas and flips rows once", async () => {
    const data = await unpackTerrain(new Blob([png]), 2, 2);
    assert.deepEqual(
        data,
        Uint8Array.of(
            32,
            150,
            209,
            1,
            132,
            97,
            4,
            101,
            241,
            147,
            129,
            0,
            44,
            142,
            128,
            255
        )
    );
});

test("an unexpected PNG layout cannot become a terrain upload", async () => {
    await assert.rejects(unpackTerrain(new Blob([png]), 4, 2), /Unsupported/);
    await assert.rejects(
        unpackTerrain(new Blob([png.subarray(0, 17)]), 2, 2),
        /Unsupported/
    );
    const invalid = Buffer.from(png);
    invalid[28] = 1; // interlaced
    await assert.rejects(
        unpackTerrain(new Blob([invalid]), 2, 2),
        /Unsupported/
    );
});

test("reject short, overlong or differently filtered scanlines", async () => {
    const row = [1, 0, 1, 2, 3, 4, 5, 6, 7];
    for (const rows of [
        [row],
        [row, [1]],
        [row, row, row],
        [[0, ...row.slice(1)], row],
    ]) {
        const compressed = deflateSync(Buffer.from(rows.flat()));
        const prefix = Buffer.from(png.subarray(0, 41));
        prefix.writeUInt32BE(compressed.length, 33);
        const data = new Blob([prefix, compressed, png.subarray(-16)]);
        await assert.rejects(
            unpackTerrain(data, 2, 2),
            /Incomplete|Unexpected/
        );
    }
});
