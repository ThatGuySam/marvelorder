// Photon encodes still WebPs. Keep the VP8/VP8L payload of each crop and
// assemble the standard RIFF animation container without a second encode.
const ascii = (s) => new TextEncoder().encode(s);
function join(...parts) {
    const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let offset = 0;
    for (const part of parts) {
        bytes.set(part, offset);
        offset += part.length;
    }
    return bytes;
}
function le(n, size = 3) {
    return Uint8Array.from({ length: size }, (_, i) => n >>> (8 * i));
}
function chunk(name, body) {
    return join(
        ascii(name),
        le(body.length, 4),
        body,
        new Uint8Array(body.length % 2)
    );
}
export function animate(
    { PhotonImage, crop },
    src,
    [cols, rows, start, count]
) {
    const sheet = PhotonImage.new_from_byteslice(new Uint8Array(src));
    try {
        const w = sheet.get_width() / cols,
            h = sheet.get_height() / rows;
        if (
            !Number.isInteger(w) ||
            !Number.isInteger(h) ||
            w < 40 ||
            h < 20 ||
            w > 400 ||
            h > 240 ||
            count !== 6 ||
            start < 0 ||
            start + count > cols * rows
        )
            throw Error("Invalid sheet");
        const size = join(le(w - 1), le(h - 1));
        const frames = [];
        for (let k = start; k < start + count; k++) {
            const x = (k % cols) * w,
                y = Math.floor(k / cols) * h;
            const frame = crop(sheet, x, y, x + w, y + h);
            try {
                const payload = frame.get_bytes_webp().subarray(12);
                if (
                    !["VP8L", "VP8 "].includes(
                        new TextDecoder().decode(payload.subarray(0, 4))
                    )
                )
                    throw Error("Unexpected WebP encoding");
                frames.push(
                    chunk(
                        "ANMF",
                        join(new Uint8Array(6), size, le(800), [2], payload)
                    )
                );
            } finally {
                frame.free();
            }
        }
        return chunk(
            "RIFF",
            join(
                ascii("WEBP"),
                chunk("VP8X", join([2, 0, 0, 0], size)),
                chunk("ANIM", new Uint8Array(6)),
                ...frames
            )
        );
    } finally {
        sheet.free();
    }
}
