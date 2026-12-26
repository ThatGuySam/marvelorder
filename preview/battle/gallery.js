import { sectionClip } from "./section.js";
import * as T from "three";
import { innerRadius } from "./cavity.js";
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
        const x = 0.068 - r * cos(a),
            y = 0.258 - r * sin(a);
        // The lowest course follows the inside of the shell. Compress
        // the spaces between levels as they meet the curved underside.
        const bottom = Math.sqrt(
            Math.max(0, (innerRadius + 0.006) ** 2 - x * x - y * y)
        );
        const lift =
            Math.max(0, bottom - 0.33) *
            T.MathUtils.smoothstep(0.647 - z, 0, 0.317);
        points.push(x, y, z + lift);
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
        return 0.445 + 0.045 * t + 0.002 * cos(a * 34) + 0.0035 * sin(a * 17);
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
            const weather = kind === 0 ? 0.0018 : 0.0032;
            const band = Math.sin(89 * angle + seed * 17);
            // Neighboring cross-sections belong to the same rock. Broad
            // shears move them together. Chips stay smaller than a section.
            const shift =
                (random() - 0.5) * weather +
                (kind === 2 ? 0.0046 : 0.0015) * band;
            const cant = 0.007 * cos(17 * angle) + 0.004 * sin(39 * angle);
            const height = depth + cant + shift;
            const r =
                wall(angle) + offset + shift + 0.004 * sin(angle * 21 + seed);
            const notch = 1 - Math.min(t * 8, (1 - t) * 8, 1);
            const chip =
                weather * (0.42 + 0.69 * random() + 0.661 * cos(51 * angle)) +
                (kind === 2
                    ? 0.004 + 0.002 * cos(127 * angle + 4.1 * seed)
                    : 0.0012);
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
                const radius = r + x + notch * 0.009 - (front ? chip : 0);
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
        const n = 16;
        const height = lower ? 0.523 : 0.838;
        const foot = lower ? 0.412 : 0.613;
        const r = wall(a) + (lower ? -0.018 : 0.033);
        const extent = lower ? 0.041 : 0.089;
        const size = lower ? 0.0062 : 0.0068 + 0.0012 * random();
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
                const width =
                    scale *
                    size *
                    (0.937 + 0.098 * random() + 0.05 * cos(3 * step));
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
        shelf(start + 0.008, end - 0.014, 0.631, -0.041, 0.028, 0);
        for (let a = start + 0.016; a < end; a += 0.039) {
            if (random() > 0.069) rib(a, false);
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
    // Surviving sections of a third, lower ledge sit behind those
    // columns. Leave open spans where it has fallen into the hollow.
    for (const [start, end] of [
        [0.13, 0.345],
        [0.412, 0.526],
        [0.557, 0.734],
        [0.937, 1.077],
        [1.191, 1.395],
        [1.481, 1.576],
    ]) {
        shelf(start, end, 0.397, -0.061, 0.026, 0);
        shelf(start + 0.01, end - 0.013, 0.362, -0.053, 0.024, 2);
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
                sectionClip +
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
                if(removed(p))discard;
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
                float shade=(.414+.555*key+glow*.66)*(.54+.713*part.w+grain);
                vec3 base=mix(vec3(.097,.157,.17),vec3(.257,.17,.134),warm);
                vec3 tint=mix(vec3(.148,.901,.467),vec3(.982,.566,.228),warm);
                base=mix(base,vec3(.151,.223,.316),metal);
                tint=mix(tint,vec3(.109,.931,.783),metal);
                if(mode<.5){
                    base=vec3(.551,.427,.309);
                    tint=vec3(.986,.677,.179);
                }
                vec3 c=base*shade*(1.-.567*split)*(1.-.252*level);
                c+=vec3(.716,.794,.761)*logFace*(.076+.271*key*key+.146*edge)*shade;
                c+=tint*glow*(.067+.256*edge+.148*weather+.209*grain);
                c+=vec3(.391,.327,.253)*weather*smoothstep(.13,.48,grain+.116*key);
                // Bounce at the lip, with a cooler band in the shadow
                // where the deeper course passes under the surface.
                float band=p.z+.031*part.w+.006*n;
                float shelf=1.-smoothstep(.391,.561,band);
                float under=1.-smoothstep(.004,.024,abs(band-.634));
                float course=exp(-446.*abs(band-.419))+.51*exp(-354.*abs(band-.372));
                float chisel=field3(p*vec3(211.,137.,341.)+.432*grain);
                c*=1.-.32*under-.27*shelf;
                c*=1.-.31*(1.-logFace);
                // Corroded bands run around each shaft. Leave some of the
                // original surface visible along the sides of the breaks.
                float worn=field3(vec3(611.*p.xy,71.*p.z)+.64*grain);
                float fleck=smoothstep(.004,.263,worn+.219*chip+.136*n);
                float joint=exp(-83.*abs(part.z-.504+.013*n));
                float glaze=(1.-smoothstep(.00091,.0024,span))*(.469+.721*worn);
                c+=base*logFace*(.076+.264*key)*(.63+.31*part.w);
                c*=1.-logFace*(.11+.21*joint+.246*(1.-fleck)*glaze);
                c+=tint*glow*course*(.379+.84*chisel+.36*part.w);
                c+=tint*logFace*edge*glow*(.155+.137*chip);
                c*=1.- .469*exp(-72.*abs(part.z-.235+.048*chip));
                // The open ends of a few lower bays catch light from within.
                float lit=smoothstep(.691,.967,part.w)*smoothstep(.961,.996,part.z);
                c+=tint*lit*logFace*(.479+2.161*metal+.436*level);
                float reflected=smoothstep(.187,.73,part.w+.186*grain);
                float lower=1.-smoothstep(-.12,.01,p.y);
                c*=1.-lower*logFace*(.213+.348*(1.-reflected))*(1.-metal);
                if(mode<.5) c=c*(.637+.216*reflected)+vec3(.076,.039,.016)*fleck;
                gl_FragColor=vec4(spill(localP,c),1.);
            }`,
        })
    );
    mesh.name = "Arcade beneath the western lip";
    return mesh;
}
