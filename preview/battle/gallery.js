import * as T from "three";
import { geology } from "./detail.js";
import { illumination } from "./plasma.js";

// Local coordinates follow the curve of the western lip. Separate bays,
// broken ends and a lower, offset stratum leave daylight between levels.
export function gallery(uniforms) {
    const points = [],
        detail = [],
        indices = [];
    let state = 11224;
    const random = () =>
        (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    const { cos, sin, PI } = Math;
    function vertex(a, r, z, kind, u, v, seed) {
        points.push(0.068 - r * cos(a), 0.258 - r * sin(a), z);
        detail.push(kind, u, v, seed);
    }
    function bridge(k, n) {
        for (let i = 0; i < n; i++) {
            const x = k + i,
                y = k + ((i + 1) % n);
            indices.push(x, y, x - n, y, y - n, x - n);
        }
    }
    function wall(a) {
        const t = T.MathUtils.smoothstep(a, 0.19, 1.19);
        return 0.445 + 0.045 * t + 0.006 * cos(a * 34) + 0.007 * sin(a * 17);
    }
    // Ruptured strata. Leading edges are chipped independently on each
    // course. The upper course is an architrave above the recessed logs.
    function shelf(a, b, depth, offset, thick, kind) {
        const n = Math.ceil((b - a) * 136);
        const seed = random();
        for (let i = 0; i <= n; i++) {
            const k = points.length / 3;
            const t = i / n,
                angle = a + (b - a) * t;
            const weather = kind === 0 ? 0.003 : 0.014;
            const shift = (random() - 0.5) * weather;
            const cant = 0.007 * cos(17 * angle) + 0.004 * sin(39 * angle);
            const height = depth + cant + shift;
            const r =
                wall(angle) + offset + shift + 0.011 * sin(angle * 21 + seed);
            const notch = 1 - Math.min(t * 8, (1 - t) * 8, 1);
            const chip = weather * (0.53 + random() + 0.477 * cos(51 * angle));
            for (const [x, z] of [
                [0.049, -0.5],
                [0.061, 0.36],
                [0.043, 0.51],
                [0.006, 0.47],
                [-0.008, 0.24],
                [-0.012, -0.07],
                [0.009, -0.37],
                [0.024, -0.54],
            ]) {
                const front = x < 0.02;
                const radius = r + x + notch * 0.027 - (front ? chip : 0);
                vertex(
                    angle,
                    radius,
                    height + thick * z + (random() - 0.5) * weather * 0.52,
                    kind,
                    t,
                    z + 0.5,
                    seed
                );
            }
            if (i) bridge(k, 8);
            if (i === 0 || i === n)
                for (let j = 1; j < 7; j++) indices.push(k, k + j, k + j + 1);
        }
    }
    function rib(a, lower) {
        const seed = random();
        const n = 9;
        const height = lower ? 0.523 : 0.838;
        const foot = lower ? 0.391 : 0.625;
        const r = wall(a) + (lower ? -0.041 : 0.025);
        const extent = lower ? 0.029 : 0.045;
        const size = lower ? 0.0068 : 0.0071 + 0.0017 * random();
        const tilt = (random() - 0.47) * 0.024;
        const end = foot + 0.039 * random();
        const reach = extent * (0.847 + 0.247 * random());
        for (const [u, scale] of [
            [0, 0],
            [0.011, 0.832],
            [0.044, 1],
            [0.19, 0.977],
            [0.782, 0.911],
            [0.927, 1.04],
            [0.964, 1.03],
            [0.99, 0.776],
            [1, 0],
        ]) {
            const k = points.length / 3;
            for (let i = 0; i < n; i++) {
                const step = (i * 2 * PI) / n + seed;
                const width = scale * size * (0.91 + 0.16 * random());
                const radius = r - reach * u + width * cos(step);
                const angle = a + tilt * u + (width * sin(step)) / r;
                const z =
                    height + (end - height) * u - width * cos(step) * 0.47;
                vertex(angle, radius, z, lower ? 3 : 1, i / n, u, seed);
            }
            if (u > 0) bridge(k, n);
        }
    }
    for (const [start, end] of [
        [-0.247, 0.18],
        [0.193, 0.539],
        [0.584, 0.695],
        [0.884, 1.16],
        [1.199, 1.538],
    ]) {
        shelf(start, end, 0.773, 0.008, 0.043, 0);
        shelf(start + 0.008, end - 0.014, 0.644, -0.022, 0.027, 0);
        for (let a = start + 0.016; a < end; a += 0.041) {
            if (random() > 0.114) rib(a, false);
        }
    }
    for (const [start, end] of [
        [-0.282, -0.113],
        [-0.081, 0.317],
        [0.38, 0.528],
        [0.738, 1.044],
        [1.092, 1.352],
        [1.494, 1.617],
    ]) {
        shelf(start, end, 0.547, -0.041, 0.073, 2);
        shelf(start + 0.017, end - 0.01, 0.464, -0.029, 0.034, 2);
        for (let a = start + 0.014; a < end; a += 0.053) {
            if (random() > 0.34) rib(a, true);
        }
    }
    // Small islands of weathered rock stand out beyond the regular faces.
    for (const [angle, z] of [
        [-0.228, 0.603],
        [0.56, 0.696],
        [0.711, 0.571],
        [0.841, 0.754],
        [1.03, 0.62],
        [1.27, 0.623],
        [1.44, 0.583],
    ]) {
        shelf(angle - 0.04, angle + 0.041, z, -0.041, 0.112, 2);
        shelf(angle - 0.066, angle + 0.035, z - 0.045, -0.029, 0.056, 2);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute("course", new T.Float32BufferAttribute(detail, 4));
    geometry.setIndex(indices);
    const mesh = new T.Mesh(
        geometry,
        new T.ShaderMaterial({
            uniforms,
            side: T.DoubleSide,
            vertexShader: `
            attribute vec4 course;
            varying vec4 part;
            varying vec3 localP;
            void main(){
                part=course;
                localP=position;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
            fragmentShader:
                geology +
                illumination +
                `
            uniform float mode;
            varying vec4 part;
            varying vec3 localP;
            void main(){
                vec3 p=localP;
                float span=footprint(p);
                Mineral m=mineral(p,span);
                vec3 face=normalize(cross(dFdx(p),dFdy(p)));
                vec3 inward=normalize(vec3(-.172,.161,.361)-p);
                float glow=clamp(.45+.53*dot(face,inward),.07,1.);
                float key=max(0.,dot(face,normalize(vec3(-.419,.62,.727))));
                float n=field3(vec3(p.xy*184.,p.z*61.)+.5*m.chips);
                float chip=field3(vec3(181.*p.x,158.*p.y,421.*p.z)+.36*m.mottling);
                float grain=.376*m.chips+.298*m.mottling+.433*n+.297*chip;
                float edge=exp(-52.*abs(part.z-.916));
                float weather=step(1.5,part.x)*(1.-step(2.5,part.x));
                float logFace=mod(floor(part.x+.5),2.);
                float split=exp(-78.*abs(part.z-.802+.053*n))*logFace;
                float warm=1.-smoothstep(-.1,.379,p.y);
                float metal=step(1.5,mode);
                float level=step(1.5,part.x);
                float shade=(.414+.37*key+glow*.66)*(.54+.713*part.w+grain);
                vec3 base=mix(vec3(.097,.157,.17),vec3(.257,.17,.134),warm);
                vec3 tint=mix(vec3(.148,.901,.467),vec3(.982,.566,.228),warm);
                base=mix(base,vec3(.151,.223,.316),metal);
                tint=mix(tint,vec3(.109,.931,.783),metal);
                if(mode<.5){
                    base=vec3(.551,.427,.309);
                    tint=vec3(.986,.677,.179);
                }
                vec3 c=base*shade*(1.-.567*split)*(1.-.418*level);
                c+=vec3(.716,.794,.761)*logFace*(.076+.271*key*key+.146*edge)*shade;
                c+=tint*glow*(.067+.256*edge+.148*weather+.209*grain);
                c+=vec3(.391,.327,.253)*weather*smoothstep(.13,.48,grain+.116*key);
                c*=1.- .469*exp(-72.*abs(part.z-.235+.048*chip));
                // The open ends of a few lower bays catch light from within.
                float lit=smoothstep(.691,.967,part.w)*smoothstep(.961,.996,part.z);
                c+=tint*lit*logFace*(.79+2.161*metal+.575*level);
                gl_FragColor=vec4(spill(localP,c),1.);
            }`,
        })
    );
    mesh.name = "Arcade beneath the western lip";
    return mesh;
}
