import * as T from "three";

// Fold each wing along its elbow and let the tips lag the downstroke.
// One dynamic buffer for the entire flock, including tails and dorsal fins.
export function flock(scene, slug) {
    const ship =
        /mars|2099|hala|perfection|sentinel|city|technopolis|magneto|hydra|herobase|apocalypse/.test(
            slug
        );
    const wyrm =
        /doombase|doomgard|avalon|limbo|weirdworld|kun-lun|flame|deadlands|tower/.test(
            slug
        );
    const count = ship ? 4 : wyrm ? 3 : 12;
    const geo = new T.BufferGeometry();
    const pos = new T.BufferAttribute(
        new Float32Array(count * 12 * 9),
        3
    ).setUsage(T.DynamicDrawUsage);
    geo.setAttribute("position", pos);
    const mesh = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({
            color: ship ? 0x516875 : wyrm ? 0x381c24 : 0x222c39,
            side: T.DoubleSide,
        })
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
    const glow = new T.Points(
        new T.BufferGeometry().setAttribute(
            "position",
            new T.BufferAttribute(new Float32Array(count * 3), 3)
        ),
        new T.PointsMaterial({ size: 0.12, color: 0x99eaff })
    );
    if (ship) {
        glow.frustumCulled = false;
        scene.add(glow);
    }
    return (t) => {
        let idx = 0;
        for (let i = 0; i < count; i++) {
            const a =
                t * (ship ? 0.25 : wyrm ? 0.135 : 0.19) +
                i * (ship ? 0.22 : 0.075) -
                1.2;
            const radius = 14 + (i % 3) * 1.65,
                c = Math.cos(a),
                s = Math.sin(a);
            const x = s * radius,
                y =
                    (ship ? 12 : 8) +
                    0.46 * (i % 5) +
                    1.35 * Math.sin(a * 2 + 0.31 * i),
                z = c * radius;
            const scale = ship ? 0.52 : wyrm ? 1.28 : 0.26;
            const beat = t * (wyrm ? 3.4 : 8) + i * 2,
                span = ship ? 0 : 0.56 * Math.sin(beat),
                tip = ship ? 0 : 0.39 * Math.sin(beat - 0.85);
            function v(l, h, f) {
                pos.setXYZ(
                    idx++,
                    x + scale * (l * s + f * c),
                    y + scale * (h - 0.17 * l),
                    z + scale * (l * c - f * s)
                );
            }
            for (const sign of [-1, 1]) {
                const elbow = () => v(sign * 0.62, span * 0.6, 0.14),
                    end = () => v(sign * 1.22, span + tip, -0.48);
                v(0, 0.04, 0.64);
                v(sign * 0.14, 0, -0.48);
                v(0, 0.19, -0.28);
                v(0, 0.19, -0.28);
                v(sign * 0.14, 0, -0.48);
                v(0, 0.09, wyrm ? -1.64 : -0.83);
                v(0, 0, 0.2);
                elbow();
                v(0, 0.03, -0.42);
                elbow();
                v(0, 0.03, -0.42);
                v(sign * 0.53, span * 0.38, -0.28);
                elbow();
                end();
                v(sign * 0.53, span * 0.38, -0.28);
                v(0, 0.05, -0.55);
                v(sign * 0.31, 0.12, -0.76);
                v(0, ship ? 0.46 : 0.06, -0.32);
            }
            if (ship)
                glow.geometry.attributes.position.setXYZ(
                    i,
                    x - c * 0.45,
                    y + 0.04,
                    z + s * 0.45
                );
        }
        pos.needsUpdate = true;
        if (ship) glow.geometry.attributes.position.needsUpdate = true;
    };
}
