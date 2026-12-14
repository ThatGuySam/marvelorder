// Build one continuous height field. The same sampler seats loose stones, trees
// and buildings, including when a site is baked for another renderer.
const { sin, cos, sqrt, abs, floor, min, max, exp } = Math;
const clamp = (x) => min(1, max(0, x));
function smooth(x) {
    const t = clamp(x);
    return t * t * (3 - 2 * t);
}
function sample(x, z) {
    let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x, z) {
    const a = floor(x),
        b = floor(z),
        u = smooth(x - a),
        v = smooth(z - b);
    return (
        (1 - v) * ((1 - u) * sample(a, b) + u * sample(a + 1, b)) +
        v * ((1 - u) * sample(a, b + 1) + u * sample(a + 1, b + 1))
    );
}

const impacts = [
    [9, 4, 2.6],
    [-8, 5.9, 2.15],
    [2, 8.3, 1.65],
    [-4.6, 7.3, 1],
    [-9, -9, 5.5],
    [6, -12, 4.1],
    [-17, 1, 5],
    [13, 13, 5],
    [0, 17, 4],
];
function crater(x, z) {
    let h = 0;
    for (const [cx, cz, r] of impacts) {
        const dx = x - cx,
            dz = z - cz;
        if (abs(dx) > 1.6 * r || abs(dz) > 1.6 * r) continue;
        const d = sqrt(dx * dx + dz * dz) / r;
        h +=
            r *
            (0.21 * exp(-32 * (d - 1) ** 2) -
                0.26 * (1 - smooth((d - 0.35) * 1.6)));
    }
    return h;
}

export function terrain(
    T,
    root,
    id,
    seed,
    low,
    high,
    far,
    localHeight = () => -0.12
) {
    const mars = id === "new-mars",
        ice = id === "kun-lun",
        sea = id === "ta-lo";
    const mesa = id === "valley-doom" || id === "herobase" || mars;
    const height = ice
        ? 26
        : sea
        ? 22
        : mars
        ? 7
        : id === "egyptia"
        ? 6
        : id === "doombase"
        ? 17
        : 12;
    const base = new T.Color("#" + low),
        light = new T.Color("#" + high),
        shadow = new T.Color("#" + far);
    const snow = new T.Color(0xe0f1ff),
        pigment = base.clone();
    function elevation(x, z, paint = false) {
        const r = sqrt(x * x + z * z);
        const u = x + seed * 13,
            v = z - seed * 5;
        const grit = noise(u * 1.9, v * 1.9) - 0.5;
        const wash = noise(u * 0.37, v * 0.37);
        let h = localHeight(x, z);
        if (mars) {
            h +=
                smooth((r - 5.8) / 1.5) *
                (crater(x, z) +
                    0.23 * (wash - 0.5) +
                    0.11 * grit +
                    0.06 * sin(x * 2 + z * 5 + wash * 6));
        } else if (sea) h = -0.4;
        else if (r > 7)
            h += smooth((r - 7) / 9) * (0.85 * wash + 0.16 * grit - 0.22);
        // Split the range into foothills and a taller watershed behind them.
        // Leave the near approach clear even when the camera is low.
        const front = smooth((z / r || 0) * 1.4);
        const rise = smooth((r - (sea ? 8 : 15) - front * 12) / 14);
        if (rise > 0) {
            const warp = noise(u * 0.12, v * 0.12) * 4;
            let a = (u + warp) * 0.071,
                b = (v + wash) * 0.071,
                ridge = 0,
                weight = 0.63;
            for (let i = 0; i < 4; i++) {
                const crest = 1 - abs(2 * noise(a, b) - 1);
                ridge += weight * crest * crest;
                weight *= 0.49;
                [a, b] = [a * 1.65 + b * 1.24, b * 1.65 - a * 1.24];
            }
            if (mesa) ridge = 0.52 * ridge + 0.33 * smooth((ridge - 0.45) * 7);
            const distant = smooth((r - 35) / 16);
            const mass = noise(u * 0.041, v * 0.041);
            h +=
                rise *
                height *
                (0.52 + distant * 0.51) *
                (0.16 + mass) *
                (ridge + 0.12);
        }
        if (paint) {
            const layer = sin(h * 5 + 0.14 * x + wash * 2);
            pigment
                .copy(base)
                .lerp(
                    light,
                    clamp(
                        0.12 +
                            wash * 0.45 +
                            grit * 0.2 +
                            layer * (mesa ? 0.13 : 0.045) +
                            h * 0.065
                    )
                );
            pigment.lerp(shadow, 0.5 * rise + 0.32 * clamp(-h * 1.6));
            pigment.multiplyScalar(
                (0.78 + 0.24 * wash + 0.19 * grit + layer * 0.05) *
                    (0.66 + 0.34 * smooth((r - 2) / 4))
            );
            if (ice) pigment.lerp(snow, smooth((h - 8 + grit * 4) / 4));
        }
        return h;
    }
    const n = mars ? 180 : 138;
    const geo = new T.PlaneGeometry(2, 2, n, n);
    const p = geo.attributes.position;
    const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
    // Tight spacing through the approach. The outer band runs into the fog.
    const axis = (t) => t * (24 + t * t * (39 + 30 * t * t));
    for (let i = 0; i < p.count; i++) {
        const x = axis(p.getX(i)) + (sample(i, 1) - 0.5) * 0.19;
        const z = axis(-p.getY(i)) + (sample(i, 2) - 0.5) * 0.19;
        p.setXYZ(i, x, elevation(x, z, true), z);
        colors.setXYZ(i, pigment.r, pigment.g, pigment.b);
    }
    geo.setAttribute("color", colors);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })
    );
    mesh.receiveShadow = true;
    root.add(mesh);
    return elevation;
}
