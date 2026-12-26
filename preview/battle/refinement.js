import * as T from "three";

export function prepare(texture) {
    texture.wrapS = T.RepeatWrapping;
    texture.anisotropy = 2;
    return texture;
}

// Transferring a typed array keeps the expensive pixel conversion off
// the page while an impact is playing. Unsupported decoders fall back
// to the same downloaded blob.
async function rawMap(blob) {
    let worker;
    try {
        worker = new Worker("texels.js");
        const map = await new Promise((resolve, reject) => {
            worker.onmessage = ({ data }) => resolve(data);
            worker.onmessageerror = worker.onerror = reject;
            worker.postMessage(blob);
        });
        if (!map) return null;
        const texture = new T.DataTexture(map.pixels, map.width, map.height);
        texture.magFilter = T.LinearFilter;
        texture.minFilter = T.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        return texture;
    } catch {
        return null;
    } finally {
        worker?.terminate();
    }
}

// Decode before uploading the large map. Its alpha stores terrain data,
// so multiplying RGB by it would move both faults and lights. WebGL ignores
// unpack flags for bitmaps, including the vertical flip used for images.
export async function loadTerrainDetail(loader) {
    const url = "plates.png";
    if (typeof createImageBitmap !== "function") return loader.loadAsync(url);
    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not load terrain detail");
    const data = await response.blob();
    if (typeof ImageDecoder === "function" && typeof Worker === "function") {
        const texture = await rawMap(data);
        if (texture) return texture;
    }
    let image;
    try {
        image = await createImageBitmap(data, {
            imageOrientation: "flipY",
            colorSpaceConversion: "none",
            premultiplyAlpha: "none",
        });
    } catch {
        // Reuse the same download if the decoder rejects these options.
        const src = URL.createObjectURL(data);
        try {
            return await loader.loadAsync(src);
        } finally {
            URL.revokeObjectURL(src);
        }
    }
    const texture = new T.Texture(image);
    texture.flipY = false;
    texture.needsUpdate = true;
    return texture;
}

// A 1024-wide cylindrical map resolves about 163 pixels per radius at
// the equator. Keep orbit usable on a slow connection and fetch the finer
// field once the view needs it. Fine volumetric detail works at either tier.
export function refinement(base, uniforms, invalidate, load) {
    const fine = { value: base };
    const mix = { value: 0 };
    Object.assign(uniforms, {
        fine,
        refinement: mix,
        detailBand: { value: new T.Vector2(0, 0) },
    });
    let loading = false,
        readyAt,
        failedAt;
    return (ms, radius, reduced) => {
        if (fine.value !== base) {
            if (mix.value === 1) return;
            readyAt ??= ms;
            mix.value = reduced ? 1 : Math.min(1, (ms - readyAt) / 320);
            if (mix.value < 1) invalidate();
        } else if (
            load &&
            !loading &&
            radius > 460 &&
            (failedAt === undefined || ms - failedAt > 30000)
        ) {
            loading = true;
            load()
                .then((texture) => {
                    fine.value = prepare(texture);
                    invalidate();
                })
                .catch(() => {
                    // The base globe and the procedural layers remain available.
                    loading = false;
                    failedAt = ms;
                });
        }
    };
}

export const sampling = `
uniform sampler2D fine;
uniform float refinement;
uniform vec2 detailBand;
vec4 samplePlates(vec2 uv){
    if(refinement>=1.)return texture2D(fine,uv);
    vec4 base=texture2D(plates,uv);
    if(refinement<=0.)return base;
    float w=detailBand.y>0.?clamp((detailBand.x-gl_FragCoord.y)/detailBand.y,0.,1.):refinement;
    float t=w*w*(3.-2.*w);
    return mix(base,texture2D(fine,uv),t);
}`;
