// Local metres. A 60 m cell holds one 8 m height increment above 600 m.
// The higher resolution data is only needed behind the northern foothills.
// No visitor camera can reach the join at 5.8 km.
export const columns = 448,
    rows = 224,
    spacing = 60,
    datum = 600,
    interval = 8;
export function highGround(tile, x, z, r, h) {
    if (r < 5800 || !tile) return h;
    const u = columns * 0.5 + (0.54 * x + 0.841665 * z) / spacing;
    const v = (0.841665 * x - 0.54 * z) / spacing;
    if (v <= 0 || v >= rows - 1 || u < 0 || u >= columns - 1) return h;
    const i = Math.floor(u),
        j = Math.floor(v),
        index = j * columns + i;
    const a = u - i,
        b = v - j;
    const sample = (k) => tile[k] * (1 - a) + tile[k + 1] * a;
    const metres =
        datum +
        interval * (sample(index) * (1 - b) + sample(index + columns) * b);
    const t = Math.min(1, (r - 5800) / 1270);
    const ridge = Math.max(0, metres - 1090);
    return h + ridge * 0.362 * t * t * (3 - 2 * t);
}
