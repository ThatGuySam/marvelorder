import * as T from "three";

export function prepare(texture) {
    texture.wrapS = T.RepeatWrapping;
    texture.anisotropy = 2;
    return texture;
}

// A 1024-wide cylindrical map resolves about 163 pixels per radius at
// the equator. Keep orbit usable on a slow connection and fetch the finer
// field once the view needs it. Fine volumetric detail works at either tier.
export function refinement(base, uniforms, invalidate, load) {
    const fine = { value: base };
    const mix = { value: 0 };
    Object.assign(uniforms, { fine, refinement: mix });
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
vec4 samplePlates(vec2 uv){
    if(refinement>=1.)return texture2D(fine,uv);
    vec4 base=texture2D(plates,uv);
    if(refinement<=0.)return base;
    float t=refinement*refinement*(3.-2.*refinement);
    return mix(base,texture2D(fine,uv),t);
}`;
