import * as T from "three";

// A uniformly spaced grid in screen space gives a foreshortened slope the
// same chance per visible pixel as terrain facing the camera. A transparent
// sky, glow or cloud never writes depth. Read only when a new site is needed.
const size = 64;
export function surfaceSites(camera, bytes, width = size, height = size) {
    const sites = [];
    for (let i = 0; i < width * height; i++) {
        const z = bytes[4 * i] * 256 + bytes[4 * i + 1];
        if (z === 65535) continue;
        const x = ((i % width) + 0.5) / width;
        const y = (Math.floor(i / width) + 0.5) / height;
        sites.push(
            new T.Vector3(2 * x - 1, 2 * y - 1, (2 * z) / 65535 - 1).unproject(
                camera
            )
        );
    }
    return sites;
}

export function sitePicker(renderer, camera) {
    const bytes = new Uint8Array(size * size * 4);
    const result = new T.WebGLRenderTarget(size, size, { depthBuffer: false });
    const depth = { value: null };
    const read = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
            uniforms: { depth },
            vertexShader: `
            varying vec2 at;
            void main(){
                at=uv;
                gl_Position=vec4(position.xy,0.,1.);
            }`,
            fragmentShader: `
            varying vec2 at;
            uniform highp sampler2D depth;
            void main(){
                float z=floor(65535.*texture2D(depth,at).r+.5);
                gl_FragColor=vec4(floor(z/256.),mod(z,256.),0.,255.)/255.;
            }`,
        })
    );
    read.frustumCulled = false;
    const scene = new T.Scene();
    scene.add(read);
    return (texture) => {
        depth.value = texture;
        renderer.setRenderTarget(result);
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(result, 0, 0, size, size, bytes);
        renderer.setRenderTarget(null);
        depth.value = null;
        return surfaceSites(camera, bytes);
    };
}

// Prefer a different neighborhood from the previous strike without
// concentrating every event in the middle or forcing hits into empty sky.
export function chooseSite(sites, camera, random, previous, aim) {
    const w = camera.right - camera.left,
        h = camera.top - camera.bottom;
    const distance = (a, b) => ((a.x - b.x) / w) ** 2 + ((a.y - b.y) / h) ** 2;
    if (!sites.length) return null;
    if (aim)
        return sites.reduce((a, b) =>
            distance(a, aim) < distance(b, aim) ? a : b
        );
    let p;
    for (let n = 0; n < 8; n++) {
        p = sites[Math.floor(random() * sites.length)];
        if (!previous || distance(previous, p) > 0.24 ** 2) break;
    }
    return p;
}

// A visible point in a notch can have a tall cliff right above it.
// Test the rising breast and open wings against the same sampled depths.
// Prefer the closest clear patch within the strike's own neighborhood.
// Off-screen and empty cells impose no penalty, even at the horizon.
export function launchSite(sites, camera, anchor, scale) {
    if (!anchor || sites.length < 2) return anchor;
    const dx = size / (camera.right - camera.left);
    const dy = size / (camera.top - camera.bottom);
    const depths = new Float32Array(size * size).fill(-Infinity);
    for (const p of sites) {
        const x = Math.floor((p.x - camera.left) * dx);
        const y = Math.floor((p.y - camera.bottom) * dy);
        depths[x + y * size] = p.z;
    }
    let best = anchor,
        score = Infinity;
    const probes = [
        [0, 2, 2, 3],
        [0, 4, 4, 4],
        [0, 6, 5, 4],
        [0, 7, 6, 3],
        [-2, 5, 4, 2],
        [2, 5, 4, 2],
        [-4, 5, 4, 1],
        [4, 5, 4, 1],
        [-5, 6, 4, 1],
        [5, 6, 4, 1],
    ];
    for (const p of sites) {
        const d =
            ((p.x - anchor.x) ** 2 + (p.y - anchor.y) ** 2) / (scale * scale);
        if (d > 16 || d >= score) continue;
        const rise = p.z < 0 ? -1 : 1;
        const drift = (1.8 * rise) / Math.max(0.4, p.length());
        let cost = d;
        for (const [x, y, z, weight] of probes) {
            const ix = Math.floor(
                (p.x + (x + drift * p.x) * scale - camera.left) * dx
            );
            const iy = Math.floor(
                (p.y + (y + drift * p.y) * scale - camera.bottom) * dy
            );
            if (ix < 0 || ix >= size || iy < 0 || iy >= size) continue;
            if (depths[ix + iy * size] > p.z + scale * z) cost += 4 * weight;
        }
        if (cost < score) {
            best = p;
            score = cost;
            if (!cost) break;
        }
    }
    return best;
}
