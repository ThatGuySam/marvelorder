import * as T from "three";

// The brightest strings in the orbital capture, traced in disc radii.
// Each path describes an area of activity, not the position of a named city.
// 0: hot fracture, 1: settlement, 2: pale glints, 3: lamps on the reverse.
const paths = [
    [0, [-0.59, -0.59], [-0.51, -0.66], [-0.445, -0.665]],
    [0, [-0.51, -0.715], [-0.48, -0.755], [-0.414, -0.8]],
    [0, [-0.38, -0.712], [-0.345, -0.73], [-0.304, -0.738]],
    [0, [0.304, -0.747], [0.365, -0.713], [0.416, -0.708]],
    [0, [0.662, -0.604], [0.707, -0.524], [0.77, -0.469], [0.825, -0.398]],
    [1, [0.722, -0.054], [0.756, -0.018], [0.77, 0.021], [0.812, 0.049]],
    [2, [0.627, 0.027], [0.68, 0.078], [0.726, 0.068], [0.805, 0.077]],
    [1, [0.746, -0.137], [0.754, -0.096], [0.774, -0.082]],
    [2, [0.91, -0.02], [0.917, 0.025], [0.897, 0.09]],
    [1, [0.128, -0.064], [0.151, -0.113], [0.142, -0.154]],
    [2, [0.082, -0.028], [0.097, -0.086], [0.101, -0.145]],
    [2, [-0.244, -0.218], [-0.215, -0.284], [-0.233, -0.369]],
    [2, [-0.207, -0.232], [-0.136, -0.271], [-0.068, -0.296]],
    [1, [0.487, -0.512], [0.518, -0.485], [0.56, -0.455]],
    [1, [0.696, 0.635], [0.751, 0.581], [0.791, 0.52]],
    [3, [-0.56, 0.394], [-0.518, 0.23], [-0.49, 0.07], [-0.446, -0.075]],
    [3, [-0.45, -0.058], [-0.34, -0.118], [-0.235, -0.131], [-0.055, -0.093]],
];

export function beacons() {
    const position = [],
        data = [];
    let seed = 274711;
    const random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const scatter = () => random() + random() + random() - 1.5;
    function lamp(p, kind, level, power) {
        position.push(p.x, p.y, p.z);
        data.push(kind, level, power);
    }
    function cluster(p, kind, energy) {
        const tangent = new T.Vector3()
            .crossVectors(p, new T.Vector3(0, 1, 0))
            .normalize();
        const across = new T.Vector3().crossVectors(tangent, p);
        const angle = random() * Math.PI;
        tangent.applyAxisAngle(p, angle);
        across.applyAxisAngle(p, angle);
        lamp(p, kind, 0, energy);
        // Resolve satellites around a common nucleus as the footprint narrows.
        const count = kind === 3 ? 4 : 9 + Math.floor(11 * random());
        for (let i = 0; i < count; i++) {
            const local = p
                .clone()
                .addScaledVector(tangent, scatter() * 0.019)
                .addScaledVector(across, scatter() * 0.006)
                .normalize();
            lamp(local, kind, 1, energy * (0.23 + 0.61 * random()));
            if (kind === 3) continue;
            for (let j = 0; j < 3; j++) {
                const fine = local
                    .clone()
                    .addScaledVector(tangent, scatter() * 0.003)
                    .addScaledVector(across, scatter() * 0.00145)
                    .normalize();
                lamp(fine, kind, 2, energy * (0.17 + 0.42 * random()));
            }
        }
    }
    for (const [kind, ...knots] of paths) {
        const face = kind === 3 ? -1 : 1;
        for (let i = 1; i < knots.length; i++) {
            const [x, y] = knots[i - 1],
                [u, v] = knots[i];
            const count = Math.ceil(
                Math.hypot(u - x, v - y) * (kind === 3 ? 13 : 45)
            );
            for (let j = 0; j < count; j++) {
                const t = (j + random()) / count;
                const a = x + (u - x) * t + scatter() * 0.009,
                    b = y + (v - y) * t + scatter() * 0.009;
                const p = new T.Vector3(
                    face * a,
                    b,
                    face * Math.sqrt(Math.max(0.001, 1 - a * a - b * b))
                ).normalize();
                cluster(p, kind, 0.57 + random() ** 2 * 1.4);
            }
        }
    }
    // Faint additional communities become visible around the limb on rotation.
    for (let i = 0; i < 150; i++) {
        const p = new T.Vector3().setFromSphericalCoords(
            1,
            Math.acos(1.75 * random() - 0.875),
            random() * 2 * Math.PI
        );
        if (p.z > 0.3 && p.x > -0.1) continue;
        cluster(p, random() < 0.65 ? 1 : 2, 0.11 + random() ** 3 * 0.7);
    }
    return { position, data };
}

export function nightLights(plates, uniforms, fields) {
    const { position, data } = beacons();
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(position, 3)
    );
    geometry.setAttribute("lamp", new T.Float32BufferAttribute(data, 3));
    const pixels = { value: 1 };
    const lights = new T.Points(
        geometry,
        new T.ShaderMaterial({
            uniforms: { ...uniforms, plates: { value: plates }, pixels },
            depthWrite: false,
            transparent: true,
            blending: T.AdditiveBlending,
            vertexShader:
                fields +
                `
            attribute vec3 lamp;
            uniform float pixels;
            varying vec3 tint;
            varying float power;
            void main(){
                vec3 n=normalMatrix*position;
                bool teal=lamp.x>2.5;
                float night=1.-smoothstep(-.34,.09,dot(n,normalize(vec3(-.55,.76,-.02))));
                float scale=lamp.y<.5?1.:lamp.y<1.5?smoothstep(320.,1150.,pixels):smoothstep(1200.,4100.,pixels);
                power=mode*lamp.z*scale*smoothstep(.025,.25,n.z)*(teal?.85:night);
                if(power<.006) {
                    gl_Position=vec4(2.,2.,2.,1.);
                    gl_PointSize=1.;
                    return;
                }
                vec2 uvLamp=vec2(.5+atan(position.x,position.z)/6.2831853,.5+asin(position.y)/3.1415927);
                // Follow the exact geometric mip used by the crust.
                float radius=elevation(uvLamp,position)+.0035;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position*radius,1.);
                float width=lamp.y<.5?.009:lamp.y<1.5?.0038:.0015;
                gl_PointSize=clamp(3.6+width*pixels*(.75+.25*lamp.z),4.,teal?34.:23.);
                tint=lamp.x<.5?vec3(1.,.162,.036):lamp.x<1.5?vec3(1.,.474,.117):teal?vec3(.26,1.,.72):vec3(1.,.8,.48);
            }`,
            fragmentShader: `
            varying vec3 tint;
            varying float power;
            void main(){
                vec2 p=gl_PointCoord-.5;
                float r2=dot(p,p);
                float halo=.32*exp(-27.*r2)+.08*exp(-11.*r2);
                float core=1.62*exp(-224.*r2);
                vec3 hot=mix(tint,vec3(1.,.945,.78),.35);
                gl_FragColor=vec4((tint*halo+hot*core)*power*(1.-smoothstep(.135,.25,r2)),1.);
            }`,
        })
    );
    const size = new T.Vector2();
    lights.onBeforeRender = (renderer, scene, camera) => {
        pixels.value =
            renderer.getDrawingBufferSize(size).y *
            camera.projectionMatrix.elements[5] *
            0.5;
    };
    lights.renderOrder = 1;
    lights.name = "Night-side lights";
    return lights;
}
