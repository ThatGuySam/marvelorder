// Load the container writer only when a creator requests a video.
export function installEncoder() {
    Object.assign(window, { encodeTimeline });
}

async function encodeTimeline(
    canvas: HTMLCanvasElement,
    draw: (p: number) => void,
    seconds: number,
    signal: AbortSignal,
    progress: (n: number) => void
) {
    const {
        Output,
        BufferTarget,
        Mp4OutputFormat,
        CanvasSource,
        canEncodeVideo,
    } = await import("mediabunny");
    const { width, height } = canvas;
    const bitrate = 12_000_000;
    if (!(await canEncodeVideo("avc", { width, height, bitrate })))
        throw Error(
            "H.264 encoding is unavailable. Try Chrome or Safari, or save the PNG."
        );
    const target = new BufferTarget();
    const output = new Output({
        format: new Mp4OutputFormat({ fastStart: "in-memory" }),
        target,
    });
    const source = new CanvasSource(canvas, {
        codec: "avc",
        bitrate,
        keyFrameInterval: 1,
    });
    const fps = 30,
        count = seconds * fps;
    output.addVideoTrack(source, { frameRate: fps });
    await output.start();
    try {
        for (let i = 0; i < count; i++) {
            signal.throwIfAborted();
            draw(i / (count - 1));
            await source.add(i / fps, 1 / fps);
            if (i % 6 === 0) {
                progress(Math.round((i / count) * 100));
                await new Promise((resolve) => setTimeout(resolve, 0));
            }
        }
        source.close();
        await output.finalize();
        return new Blob([target.buffer!], { type: "video/mp4" });
    } catch (error) {
        await output.cancel().catch(() => {});
        throw error;
    }
}
