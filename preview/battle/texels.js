// Keep the four fields independent. Requesting an RGBA conversion can
// premultiply color by the fourth (relief) channel on some decoders.
self.onmessage = async ({ data }) => {
    let decoder, image;
    try {
        decoder = new ImageDecoder({
            type: "image/png",
            data: data.stream(),
            colorSpaceConversion: "none",
        });
        ({ image } = await decoder.decode());
        const { format, codedWidth: width, codedHeight: height } = image;
        if (
            (format !== "RGBA" && format !== "BGRA") ||
            width !== 4096 ||
            height !== 2048
        )
            throw new Error("Unsupported terrain format");
        // Flip rows here to match WebGL's origin before handing ownership
        // of the bytes to the page. No canvas alpha conversion is involved.
        const stride = width * 4;
        const pixels = new Uint8Array(stride * height);
        await image.copyTo(pixels);
        if (format === "BGRA") {
            for (let i = 0; i < pixels.length; i += 4) {
                const r = pixels[i + 2];
                pixels[i + 2] = pixels[i];
                pixels[i] = r;
            }
        }
        const line = new Uint8Array(stride);
        for (let y = 0; y < height / 2; y++) {
            const a = y * stride,
                b = (height - 1 - y) * stride;
            line.set(pixels.subarray(a, a + stride));
            pixels.copyWithin(a, b, b + stride);
            pixels.set(line, b);
        }
        self.postMessage({ pixels, width, height }, [pixels.buffer]);
    } catch {
        self.postMessage(null);
    } finally {
        image?.close();
        decoder?.close();
    }
};
