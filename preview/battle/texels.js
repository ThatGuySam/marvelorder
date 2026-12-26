import { unpackTerrain } from "./packed.js";

self.onmessage = async ({ data }) => {
    const width = 4096,
        height = 2048;
    try {
        const pixels = await unpackTerrain(data, width, height);
        self.postMessage({ pixels, width, height, raw: true }, [pixels.buffer]);
    } catch {
        self.postMessage(null);
    }
};
