// Adapted from Press Toward's Tulsa light-field.js. Scan the local skyline
// along eight bearings and keep the dominant occluder per quadrant. A floor
// and a wall at the same XZ see different amounts of the sky. Here the grid
// fits the city, its axes follow the gates and heights are packed into bytes.
// The sun uses a second, true-depth bake so light can pass under the arches.
export const size = 512;
export const cell = 4;
export const span = size * cell;

export function cityHeight(solids) {
    const heights = new Uint16Array(size * size);
    for (let i = 0; i < solids.length; i += 7) {
        const x = solids[i],
            z = solids[i + 1],
            w = solids[i + 2],
            d = solids[i + 3];
        const c = solids[i + 4],
            s = solids[i + 5],
            h = Math.ceil(solids[i + 6]);
        const r = Math.hypot(w, d);
        const lower = (value) =>
            Math.max(0, Math.floor((value - r + span / 2) / cell));
        const upper = (value) =>
            Math.min(size, Math.ceil((value + r + span / 2) / cell));
        const last = upper(z),
            end = upper(x),
            first = lower(x);
        for (let k = lower(z); k < last; k++) {
            const v = (k + 0.5) * cell - span / 2 - z;
            for (let j = first; j < end; j++) {
                const u = (j + 0.5) * cell - span / 2 - x;
                if (Math.abs(c * u - s * v) > w || Math.abs(s * u + c * v) > d)
                    continue;
                const n = k * size + j;
                heights[n] = Math.max(heights[n], h);
            }
        }
    }
    return heights;
}

export function horizons(heights) {
    const tops = new Uint8Array(size * size * 4);
    const reach = new Uint8Array(size * size * 4);
    const samples = [1, 2, 4, 7, 12, 20, 33, 55, 89];
    const offsets = [];
    const rays = 8;
    for (let i = 0; i < rays; i++) {
        const a = (i * Math.PI) / 4;
        for (const d of samples) {
            const dx = Math.round(d * Math.cos(a)),
                dz = Math.round(d * Math.sin(a));
            offsets.push(dx, dz, 1 / (Math.hypot(dx, dz) * cell));
        }
    }
    const slopes = new Float32Array(rays),
        high = new Float32Array(rays);
    for (let k = 0; k < size; k++)
        for (let j = 0; j < size; j++) {
            const i = k * size + j;
            const h = heights[i];
            let p = 0;
            for (let q = 0; q < rays; q++) {
                let slope = 0,
                    height = 0;
                for (let n = 0; n < samples.length; n++, p += 3) {
                    const u = j + offsets[p],
                        v = k + offsets[p + 1];
                    if (u < 0 || v < 0 || u >= size || v >= size) continue;
                    const top = heights[u + v * size];
                    const rise = (top - h) * offsets[p + 2];
                    if (rise > slope) {
                        slope = rise;
                        height = top;
                    }
                }
                slopes[q] = slope;
                high[q] = height;
            }
            for (let q = 0; q < 4; q++) {
                const a = (2 * q + 7) % 8,
                    b = q * 2,
                    c = b + 1;
                const sum = slopes[a] + 2 * slopes[b] + slopes[c];
                if (sum < 0.002) continue;
                const top =
                    (slopes[a] * high[a] +
                        2 * slopes[b] * high[b] +
                        slopes[c] * high[c]) /
                    sum;
                tops[4 * i + q] = Math.min(255, Math.round(top / 2));
                reach[4 * i + q] = Math.min(
                    255,
                    Math.max(1, Math.round(((top - h) * 2) / sum))
                );
            }
        }
    return { tops, reach };
}
