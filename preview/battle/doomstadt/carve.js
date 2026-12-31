// Compact indexed geometry for the few unique pieces that can't be made
// from a repeated bay. Axis conventions are those of the plan (+Z south).
const { sin, cos, PI, hypot } = Math;
const tau = PI * 2;
const cross = ([x, y, z], [u, v, w]) => [
    y * w - z * v,
    z * u - x * w,
    x * v - y * u,
];
const unit = (a) => {
    const r = hypot(...a);
    return a.map((v) => v / r);
};

export function carving() {
    const positions = [],
        indices = [],
        finish = [];
    function vertex(pt, mat) {
        positions.push(...pt);
        finish.push(mat);
    }
    // The outline must be convex, counterclockwise from its outside.
    function face(mat, points) {
        const start = finish.length;
        for (const pt of points) vertex(pt, mat);
        for (let i = 1; i + 1 < points.length; i++)
            indices.push(start, start + i, start + i + 1);
    }
    // Shared vertices across a ribbon preserve highlights down a curved
    // slab. Adjacent ribbons meet in a sharp crease with distinct normals.
    function ribbon(mat, pairs) {
        let k = finish.length;
        for (let i = 0; i < pairs.length; i++) {
            vertex(pairs[i][0], mat);
            vertex(pairs[i][1], mat);
            if (i) indices.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
            k += 2;
        }
    }
    function shell(mat, rows, closed = true) {
        const n = rows[0].length;
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            ribbon(
                mat,
                rows.map((row) => [row[i], row[j]])
            );
        }
        if (closed) {
            face(mat, rows.at(-1));
            face(mat, rows[0].slice().reverse());
        }
    }
    function rod(mat, a, b, width, depth = width, sides = 4, end = 1) {
        const axis = unit(b.map((v, i) => v - a[i]));
        const u = unit(
            cross(axis, Math.abs(axis[2]) < 0.99 ? [0, 0, 1] : [0, 1, 0])
        );
        const v = cross(u, axis);
        const r = 0.5 / cos(PI / sides);
        const points = Array.from({ length: sides }, (_, j) => {
            const theta = (tau * (j - 0.5)) / sides;
            return u.map(
                (n, i) =>
                    r * (width * n * sin(theta) + depth * v[i] * cos(theta))
            );
        });
        shell(mat, [
            points.map((p) => p.map((d, i) => a[i] + d)),
            points.map((p) => p.map((d, i) => b[i] + d * end)),
        ]);
    }
    function path(mat, points, width, depth = width, close = false) {
        for (let i = 1; i < points.length; i++)
            rod(mat, points[i - 1], points[i], width, depth);
        if (close) rod(mat, points.at(-1), points[0], width, depth);
    }
    // Turn a sequence of [radius, depth] pairs around the window axis.
    function bezel(mat, x, y, profile, n = 72) {
        const circle = Array.from({ length: n }, (_, i) => [
            cos((i * tau) / n),
            sin((i * tau) / n),
        ]);
        const ring = ([r, z]) =>
            circle.map(([u, v]) => [x + r * u, y + r * v, z]);
        let previous = ring(profile[0]);
        for (const point of profile.slice(1)) {
            const row = ring(point);
            for (let i = 0; i < n; i++) {
                const j = (i + 1) % n;
                face(mat, [previous[i], previous[j], row[j], row[i]]);
            }
            previous = row;
        }
    }
    // Reuse a finished carving at a new position and scale. Our rotations
    // preserve handedness, so the winding and the shared edges stay intact.
    function place(
        { positions: points, finish: faces, indices: triangles },
        transform
    ) {
        const start = finish.length;
        for (let i = 0; i < faces.length; i++)
            vertex(
                transform(points[3 * i], points[3 * i + 1], points[3 * i + 2]),
                faces[i]
            );
        for (const i of triangles) indices.push(start + i);
    }
    function pack() {
        return {
            positions: new Float32Array(positions),
            finish: new Float32Array(finish),
            indices:
                finish.length > 65535
                    ? new Uint32Array(indices)
                    : new Uint16Array(indices),
        };
    }
    return { face, ribbon, shell, rod, path, bezel, place, pack };
}
// A clipped square terrace, ordered counterclockwise as seen from above.
export function terrace(half, cut, y, depth = half) {
    const a = half - cut,
        b = depth - cut;
    return [
        [-a, y, depth],
        [a, y, depth],
        [half, y, b],
        [half, y, -b],
        [a, y, -depth],
        [-a, y, -depth],
        [-half, y, -b],
        [-half, y, b],
    ];
}
