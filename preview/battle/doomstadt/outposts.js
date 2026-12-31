// A few pale roofs break the canopy outside the walls in the reference.
// Keep small, isolated courtyards on the near slopes, out of all four passes.
const sites = [];
for (let i = 0; i < 4; i++) {
    for (const [angle, r] of [
        [0.15, 1210],
        [0.445, 1120],
        [0.744, 1380],
        [0.956, 1161],
        [1.175, 1313],
        [1.36, 1087],
    ]) {
        const bearing =
            (i * Math.PI) / 2 + angle + 0.05 * Math.sin(i * 5.72 + angle * 11);
        const d = r + 48 * Math.cos(i * 5.79 + angle * 7);
        sites.push({
            x: Math.sin(bearing) * d,
            z: Math.cos(bearing) * d,
            bearing,
        });
    }
}

export function clearOfOutpost(x, z) {
    for (const p of sites) {
        if (Math.abs(x - p.x) > 43) continue;
        if ((x - p.x) ** 2 + (z - p.z) ** 2 < 43 * 43) return false;
    }
    return true;
}

export function outskirts({ place, part, box }, m, elevation) {
    for (const [i, { x, z, bearing }] of sites.entries()) {
        // Embed stepped plinths in the slope. Keep each court level
        // even when it straddles a ridge.
        let low = Infinity,
            high = -Infinity;
        const s = Math.sin(bearing),
            c = Math.cos(bearing);
        for (const dx of [-24, 0, 24])
            for (const dz of [-23, 0, 23]) {
                const ground = elevation(
                    x + dx * c + dz * s,
                    z + dz * c - dx * s
                );
                low = Math.min(low, ground);
                high = Math.max(high, ground);
            }
        const floor = high + 1.7;
        place(x, z, bearing, () => {
            box(m.stone, 0, low - 4, 0, 49, floor - low + 4, 46);
            box(m.marble, 0, floor - 1.08, 0, 49.6, 1.09, 46.6);
            box(m.walk, 0, floor - 0.06, 0, 46, 0.21, 42);
            // A central lodge, two lower wings and a walled yard.
            const lodge = (x, z, w, d, stories) => {
                const h = stories * 4.5;
                part(
                    "block",
                    m.house,
                    x,
                    floor + 0.08,
                    z,
                    w,
                    h,
                    d,
                    0,
                    0.35 + (i % 3) * 0.19
                );
                box(m.marble, x, floor + h, z, w + 0.63, 0.78, d + 0.83);
                const pitched = w > d ? 0 : Math.PI * 0.5;
                part(
                    "hip",
                    i % 2 ? m.shingle : m.slate,
                    x,
                    floor + h + 0.71,
                    z,
                    Math.max(w, d) + 1,
                    4.12,
                    Math.min(w, d) + 1,
                    pitched
                );
                box(
                    m.marble,
                    x + w * 0.21,
                    floor + h + 0.81,
                    z,
                    1.44,
                    5.39,
                    1.67
                );
            };
            lodge(0, -10.84, 39, 15.7, i % 2 ? 4 : 3);
            for (const s of [-1, 1]) {
                lodge(s * 15, 7.16, 10, 19, 2);
                box(m.stone, 10.1 * s, floor, 18, 12, 3.66, 1.32);
                box(m.marble, 4.78 * s, floor, 18, 1.69, 5.22, 1.71);
            }
            part("portal", 0, 0, floor, -2.73, 4.1, 4.4, 1.63, 0, 0);
            if (i % 3 === 1) {
                part("bay", m.marble, -11, floor + 12, -7, 7.86, 14.8, 7.86);
                part(
                    "cupola",
                    m.copper,
                    -11,
                    floor + 26.8,
                    -7,
                    8.09,
                    6.8,
                    8.09
                );
                part(
                    "pillar",
                    m.brass,
                    -11,
                    floor + 33.5,
                    -7,
                    0.39,
                    2.14,
                    0.39
                );
            }
        });
    }
}
