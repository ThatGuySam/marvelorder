import { reverse } from "./faults.js";
import { openingDepth } from "./cavity.js";
import * as T from "three";
import { sunDirection } from "./detail.js";

// The brightest strings in the orbital capture, traced in disc radii.
// Each path describes an area of activity, not the position of a named city.
// 0: hot fracture, 1: settlement, 2: pale glints, 3: lamps along the metal rim.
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
    function cluster(p, kind, energy, previous) {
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
            // A few satellites follow the route between adjacent settlements.
            // Hold their angular offsets fixed as finer lights appear.
            if (previous && i < 6) {
                const t = (i + 0.34) / 6;
                const road = p.clone().lerp(previous, t);
                const spread = kind === 0 ? 0.205 : 0.087;
                local
                    .lerp(road, 1 - spread)
                    .addScaledVector(across, 0.00113 * Math.sin(t * 5.81))
                    .normalize();
            }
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
        let previous;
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
                    a,
                    b,
                    Math.sqrt(Math.max(0.001, 1 - a * a - b * b))
                ).normalize();
                cluster(p, kind, 0.57 + random() ** 2 * 1.4, previous);
                if (kind !== 3) previous = p;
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
    // Short branches around the brightest settlements.
    const groups = data.length;
    for (let i = 0; i < groups; i += 3) {
        const kind = data[i];
        if (
            (kind !== 1 && kind !== 2) ||
            data[i + 1] !== 0 ||
            data[i + 2] < 0.64
        )
            continue;
        const p = new T.Vector3().fromArray(position, i);
        const axis = new T.Vector3(p.z, 0, -p.x)
            .normalize()
            .applyAxisAngle(p, random() * Math.PI);
        const across = new T.Vector3().crossVectors(p, axis);
        const side = random() > 0.5 ? 1 : -1;
        const bend = scatter() * 0.44;
        const size = 0.00086 + random() * 0.00092;
        const lanes = 2 + Math.floor(random() * 3);
        for (let j = 0; j < lanes; j++) {
            const begin = (random() - 0.53) * 0.007;
            const steps = 5 + Math.floor(random() * 9);
            const offset = j * size * 0.87;
            const branch = (j % 2 ? -1 : 1) * side;
            for (let n = 0; n < steps; n++) {
                if (random() < 0.191) continue;
                const x = begin + branch * (n + 0.119 * scatter()) * size;
                const y =
                    offset +
                    x * (bend + 0.182 * Math.sin(154 * x)) +
                    size * 0.116 * scatter();
                const local = p
                    .clone()
                    .addScaledVector(axis, x)
                    .addScaledVector(across, y)
                    .normalize();
                lamp(local, kind, 2, (0.075 + 0.354 * random()) * data[i + 2]);
            }
        }
    }
    // On the inferred side, trace short runs of amber light along one
    // bank of a fault, and red embers in the occasional deep break.
    // Generate these last so no point traced from the photos moves.
    const rad = Math.PI / 180;
    for (const [i, path] of reverse.entries()) {
        const j = Math.floor((path.length - 1) * random());
        const [lon, lat, w] = path[j];
        const [x, y, width] = path[j + 1];
        const length = Math.hypot(x - lon, y - lat);
        const kind = i % 3 === 1 ? 0 : 1;
        const side = random() < 0.5 ? -1 : 1;
        let previous;
        const count = Math.min(8, Math.ceil(length * 0.47));
        for (let n = 0; n < count; n++) {
            const t = (n + random() * 0.81) / count;
            const offset =
                (kind === 0 ? 0.4 : 2.6 + w + t * (width - w)) * side +
                scatter() * 0.93;
            const a = lon + t * (x - lon) + ((y - lat) * offset) / length;
            const b = lat + t * (y - lat) - ((x - lon) * offset) / length;
            const p = new T.Vector3().setFromSphericalCoords(
                1,
                (90 - b) * rad,
                a * rad
            );
            cluster(p, kind, 0.61 + random() ** 2 * 1.34, previous);
            previous = p;
        }
    }
    return { position, data };
}

// Low-frequency spill lights up the relief between the point sources.
// Red is hot rock, green is settlements. Wrap across the meridian and
// compensate for longitude compression when measuring the falloff.
export function lightField({ position, data }) {
    const width = 512,
        height = width / 2;
    const texels = new Uint8Array(width * height * 2);
    for (let i = 0; i < position.length; i += 3) {
        if (data[i + 1] !== 0 || data[i] === 3) continue;
        const x = position[i],
            y = position[i + 1],
            z = position[i + 2];
        const u = width * (0.5 + Math.atan2(x, z) / (Math.PI * 2));
        const v = height * (0.5 + Math.asin(y) / Math.PI);
        const scale = Math.max(0.22, Math.hypot(x, z));
        const radius = 1.07 + 0.514 * data[i + 2];
        const dx = (3 * radius) / scale,
            dy = 3 * radius;
        const channel = data[i] === 0 ? 0 : 1;
        for (
            let j = Math.max(0, Math.floor(v - dy));
            j < Math.min(v + dy, height);
            j++
        ) {
            for (let k = Math.floor(u - dx); k < u + dx; k++) {
                const d2 =
                    (((k + 0.5 - u) * scale) ** 2 + (j + 0.5 - v) ** 2) /
                    (radius * radius);
                const index = 2 * (j * width + ((k + width) % width)) + channel;
                const light =
                    108 *
                    data[i + 2] *
                    (Math.exp(-1.44 * d2) + 0.18 * Math.exp(-0.43 * d2));
                texels[index] = Math.min(
                    255,
                    Math.round(texels[index] + light)
                );
            }
        }
    }
    const field = new T.DataTexture(texels, width, height, T.RGFormat);
    field.wrapS = T.RepeatWrapping;
    field.magFilter = field.minFilter = T.LinearFilter;
    field.needsUpdate = true;
    return field;
}
export function nightLights(plates, uniforms, fields, { position, data }) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(position, 3)
    );
    geometry.setAttribute("lamp", new T.Float32BufferAttribute(data, 3));
    const pixels = { value: 1 },
        targetRadius = { value: 1 };
    const lights = new T.Points(
        geometry,
        new T.ShaderMaterial({
            uniforms: {
                ...uniforms,
                plates: { value: plates },
                pixels,
                targetRadius,
            },
            depthWrite: false,
            transparent: true,
            blending: T.AdditiveBlending,
            premultipliedAlpha: true,
            vertexShader:
                fields +
                `
            attribute vec3 lamp;
            uniform float pixels, targetRadius;
            varying vec3 tint;
            varying float power, widthPx, beacon;
            void main(){
                vec3 n=normalMatrix*position;
                bool teal=lamp.x>2.5;
                float night=1.-smoothstep(-.34,.09,dot(n,${sunDirection}));
                float scale=lamp.y<.5?1.:lamp.y<1.5?smoothstep(320.,1150.,targetRadius):smoothstep(1200.,4100.,targetRadius);
                float strength=teal?(mode>1.5?1.14:0.):(mode>.5 && mode<1.5?night:0.);
                power=strength*lamp.z*scale*smoothstep(.025,.25,n.z);
                if(power<.006) {
                    gl_Position=vec4(2.,2.,2.,1.);
                    gl_PointSize=1.;
                    return;
                }
                vec2 uvLamp=vec2(.5+atan(position.x,position.z)/6.2831853,.5+asin(position.y)/3.1415927);
                // Follow the exact geometric mip used by the crust.
                vec4 rock=crust(uvLamp,position);
                if(rock.w>=${openingDepth}){
                    gl_Position=vec4(2.,2.,2.,1.);
                    gl_PointSize=1.;
                    return;
                }
                vec3 anchor=rock.xyz+position*.0035;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(anchor,1.);
                beacon=teal && lamp.y<.5?1.:0.;
                float width=beacon>.5?.044:lamp.y<.5?.009:lamp.y<1.5?.00345:.00149;
                widthPx=clamp(3.6+width*pixels*(.75+.25*lamp.z),4.,teal?49.:21.);
                gl_PointSize=widthPx;
                tint=lamp.x<.5?vec3(1.,.193,.048):lamp.x<1.5?vec3(1.,.474,.117):teal?vec3(.26,1.,.72):vec3(1.,.831,.594);
            }`,
            fragmentShader: `
            varying vec3 tint;
            varying float power, widthPx, beacon;
            void main(){
                vec2 p=gl_PointCoord-.5;
                float r2=dot(p,p);
                p*=mix(vec2(1.),vec2(.51,1.94),beacon);
                float shape=dot(p,p);
                float halo=.32*exp(-27.*r2)+.08*exp(-11.*r2);
                // Integrate tiny cores over a pixel to limit shimmer while panning.
                float k=1./(1./224.+.16667/(widthPx*widthPx));
                float core=1.72*(k/224.)*exp(-k*shape);
                halo+=beacon*(.413*exp(-36.*shape)-halo*.78);
                vec3 hot=mix(tint,vec3(1.,.945,.78),.35);
                vec3 c=(tint*halo+hot*core)*power*(1.-smoothstep(.135,.25,r2));
                gl_FragColor=vec4(c,max(c.r,c.g));
            }`,
        })
    );
    const size = new T.Vector2();
    lights.onBeforeRender = (renderer, scene, camera) => {
        pixels.value =
            renderer.getDrawingBufferSize(size).y *
            camera.projectionMatrix.elements[5] *
            0.5;
        // During a drag the buffer can shrink. Keep the same lights on.
        targetRadius.value = camera.userData.pixelRadius ?? pixels.value;
    };
    lights.renderOrder = 1;
    lights.name = "Night-side lights";
    return lights;
}
