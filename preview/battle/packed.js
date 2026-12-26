// plates.mjs writes a single IDAT chunk with 8-bit RGBA Sub rows.
// These are four independent fields. Decoding as a picture can destroy
// fracture distances and light levels by multiplying them by the grain.
export async function unpackTerrain(png, width, height) {
    const start = 41,
        tail = 16; // signature + IHDR + IDAT header, then CRC + IEND
    const header = new DataView(await png.slice(0, start).arrayBuffer());
    if (
        header.byteLength !== start ||
        header.getUint32(0) !== 0x89504e47 ||
        header.getUint32(4) !== 0x0d0a1a0a ||
        header.getUint32(8) !== 13 ||
        header.getUint32(12) !== 0x49484452 ||
        header.getUint32(16) !== width ||
        header.getUint32(20) !== height ||
        header.getUint32(24) !== 0x08060000 ||
        header.getUint8(28) !== 0 ||
        header.getUint32(33) !== png.size - start - tail ||
        header.getUint32(37) !== 0x49444154
    )
        throw new Error("Unsupported terrain PNG");

    // Keep only one scanline in addition to the final upload. Inflate
    // chunks can split a row anywhere, including after its filter byte.
    const stride = 4 * width;
    const pixels = new Uint8Array(stride * height);
    const row = new Uint8Array(stride + 1);
    const reader = png
        .slice(start, -tail)
        .stream()
        .pipeThrough(new DecompressionStream("deflate"))
        .getReader();
    let used = 0,
        end = pixels.length;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        for (let i = 0; i < value.length; ) {
            const count = Math.min(row.length - used, value.length - i);
            row.set(value.subarray(i, i + count), used);
            i += count;
            used += count;
            if (used !== row.length) continue;
            if (!end || row[0] !== 1)
                throw new Error("Unexpected terrain scanline");
            // Undo Sub independently per channel, then write bottom-up
            // for WebGL. No color conversion or second copy on the page.
            for (let j = 5; j < row.length; j++) row[j] += row[j - 4];
            end -= stride;
            pixels.set(row.subarray(1), end);
            used = 0;
        }
    }
    if (end || used) throw new Error("Incomplete terrain PNG");
    return pixels;
}
