import * as T from "three";
import { noise } from "./detail.js";

// A plume is a bent, tapered arc in space. Only its cross section
// faces the eye. The joints, flight path and wing twist stay on the
// same piece of rock when the camera turns.
const vertexShader = `
    attribute vec3 root, bend, curl, tip;
    attribute vec4 plume;
    uniform int smokePass;
    varying vec4 strand;
    varying vec3 point;
    varying float power;
    void main(){
        if(smokePass==1){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
        }
        float u=position.x;
        vec3 a=mix(root,bend,u);
        vec3 b=mix(bend,curl,u);
        vec3 c=mix(curl,tip,u);
        vec3 d=mix(a,b,u),e=mix(b,c,u);
        point=mix(d,e,u);
        vec2 tangent=(modelViewMatrix*vec4(e-d,0.)).xy;
        vec2 side=vec2(-tangent.y,tangent.x)/max(1.e-7,length(tangent));
        float swell=.034+.966*sqrt(max(0.,sin(u*3.14159265)))*(1.08-.32*u);
        vec4 v=modelViewMatrix*vec4(point,1.);
        v.xy+=side*position.y*swell*plume.x*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*v;
        strand=vec4(u,position.y,plume.zw);
        power=plume.y;
    }`;

const fragmentShader =
    noise +
    `
    uniform float age;
    varying vec4 strand;
    varying vec3 point;
    varying float power;
    void main(){
        float u=strand.x, v=strand.y, heat=strand.z, seed=strand.w;
        float time=age*(.79+.25*fract(seed));
        float eddy=field3(point*2.03+vec3(seed,-time,time*.65));
        float drift=field3(vec3(u*4.-time,v*1.32,seed+time*.51));
        float fray=field3(vec3(u*11.-time*2.,v*5.8+eddy+drift,seed));
        float fine=field3(vec3(u*24.-time*4.,v*11.,seed+fray));
        // Fast barbs stream away from a more stable hot spine.
        float w=v+(.38+u)*(1.25*drift+.79*eddy+.37*fray);
        float r=abs(w);
        float filament=.87*fray+.65*fine+.55*drift;
        float head=smoothstep(0.,.13,u)*(1.-smoothstep(.62,1.,u+.13*eddy));
        float edge=smoothstep(.09,.97,1.02-r+filament+.21*eddy);
        float core=exp(-12.*w*w)*(.71+.56*filament);
        float gap=smoothstep(-.32,.34,filament+.42*eddy+.35-.38*u);
        float glow=exp(-1.09*r*r);
        float flare=(.52*edge+.46*core+.21*glow)*(.78+.54*eddy+.41*fray)*(.14+.86*gap);
        float energy=heat+.47*core+.52*filament-.43*u-.47*r;
        vec3 red=vec3(.97,.006,.0002);
        vec3 fire=mix(red,vec3(1.,.38,.004),smoothstep(.06,.7,energy));
        fire=mix(fire,vec3(1.,.96,.62),smoothstep(.68,1.23,energy));
        float alpha=min(1.,power*head*flare)*(1.-smoothstep(1.8,2.5,abs(v)));
        gl_FragColor=vec4(fire,alpha);
        #include <colorspace_fragment>
        gl_FragColor.rgb*=alpha;
        gl_FragColor.a*=.69;
    }`;

const capacity = 196;
const segments = 24;

function ribbons(group, lights) {
    const geo = new T.InstancedBufferGeometry();
    const points = [],
        faces = [];
    for (let i = 0; i <= segments; i++) {
        const k = 3 * i;
        points.push(
            i / segments,
            -2.5,
            0,
            i / segments,
            0,
            0,
            i / segments,
            2.5,
            0
        );
        if (i < segments)
            faces.push(
                k,
                k + 3,
                k + 1,
                k + 1,
                k + 3,
                k + 4,
                k + 1,
                k + 4,
                k + 2,
                k + 2,
                k + 4,
                k + 5
            );
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setIndex(faces);
    function channel(name, n) {
        const item = new T.InstancedBufferAttribute(
            new Float32Array(capacity * n),
            n
        );
        geo.setAttribute(name, item.setUsage(T.DynamicDrawUsage));
        return item;
    }
    const curves = ["root", "bend", "curl", "tip"].map((name) =>
        channel(name, 3)
    );
    const plume = channel("plume", 4);
    const age = { value: 0 };
    const material = new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { volume: lights.volume, smokePass: lights.smokePass, age },
        side: T.DoubleSide,
        forceSinglePass: true,
        depthWrite: false,
        transparent: true,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        toneMapped: false,
    });
    const mesh = new T.Mesh(geo, material);
    mesh.name = "Firebird";
    mesh.frustumCulled = false;
    mesh.renderOrder = 26;
    group.add(mesh);
    function trace(a, b, c, d, width, strength, heat, key) {
        if (strength <= 0.003 || width <= 0) return;
        const i = geo.instanceCount++;
        curves[0].setXYZ(i, a.x, a.y, a.z);
        curves[1].setXYZ(i, b.x, b.y, b.z);
        curves[2].setXYZ(i, c.x, c.y, c.z);
        curves[3].setXYZ(i, d.x, d.y, d.z);
        plume.setXYZW(i, width, strength, heat, key);
    }
    return {
        age,
        mesh,
        trace,
        clear() {
            mesh.visible = false;
            geo.instanceCount = 0;
        },
        finish() {
            mesh.visible = geo.instanceCount > 0;
            for (const a of [...curves, plume]) a.needsUpdate = true;
        },
        dispose() {
            mesh.removeFromParent();
            geo.dispose();
            material.dispose();
        },
    };
}

function ramp(a, b, t) {
    const u = T.MathUtils.clamp((t - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
}

// A single flight can be active at once. The long-lived shock keeps
// propagating after the last feathers burn away.
export function firebird(group, lights) {
    const brush = ribbons(group, lights);
    const { mesh, trace } = brush;
    brush.clear();
    const turn = new T.Quaternion(),
        center = new T.Vector3();
    const angles = new T.Euler(0, 0, 0, "ZYX");
    const pool = [];
    let count = 0;
    function point(x, y, z) {
        const v = (pool[count] ??= new T.Vector3());
        count++;
        return v.set(x, y, z);
    }
    function clear() {
        brush.clear();
        lights.firelight.value.w = 0;
    }
    // Give each cinder its own ballistic path. The launch time is
    // fixed, so a spark cannot stick to the wing on its return stroke.
    function embers(event, t, spark) {
        for (let i = 0; i < event.particles.length; i++) {
            const p = event.particles[i];
            const side = i % 2 ? 1 : -1;
            for (let j = 0; j < 3; j++) {
                const start = 0.28 + 3.84 * j + p.delay * 22.5;
                const age = (t - start) / (1.95 + p.life * 2.34);
                if (age <= 0 || age >= 1) continue;
                const lift = 1 - Math.exp(-0.48 * start);
                const rise = ramp(7.1, 14, start);
                const span = ramp(0.16, 3.3, start) * (0.73 + p.r * 0.93);
                const x = 2.3 * lift * event.normal.x + side * span;
                const y =
                    lift * (5.3 + 2.3 * event.normal.y) +
                    0.2 * span +
                    2.7 * rise +
                    Math.sin(0.98 * start - 1.32) * 0.55 +
                    Math.sin(p.a) * 0.51;
                const z = (6.1 + 2.3 * event.normal.z) * lift + rise * 3;
                const at = (u) =>
                    point(
                        x +
                            side * (2.71 + p.v.x * 0.51) * u +
                            0.32 * Math.sin(p.a + u * 7),
                        y + (3.1 + p.v.y * 0.85) * u - u * u * (6.2 + p.v.z),
                        z + p.v.z * u
                    );
                const brightness =
                    ramp(0, 0.14, age) *
                    (1 - age) ** 0.86 *
                    (0.76 + 0.21 * Math.cos(p.a + age * 9));
                spark(
                    at(Math.max(0, age - 0.022)),
                    at(age),
                    p.size * 0.92,
                    brightness
                );
            }
        }
    }
    function fly(event, t, spark) {
        count = 0;
        embers(event, t, spark);
        if (t >= 15) return;
        count = 0;
        brush.age.value = t;
        mesh.position.copy(event.origin);
        mesh.quaternion.copy(event.frame);
        mesh.scale.setScalar(event.scale);
        const open = ramp(0.08, 3.23, t);
        const lift = 1 - Math.exp(-0.48 * t);
        const sweep = ramp(4.3, 7.8, t);
        const climb = ramp(7.1, 14, t);
        const fire = ramp(0.06, 0.78, t) * (1 - ramp(7.6, 14.8, t));
        const size = ramp(0.04, 1.48, t);
        const beat = Math.sin(0.98 * t - 1.32);
        // Freeze the launch frame at ignition. A bird on a steep wall
        // needs to clear that wall before it spreads its primaries.
        center.copy(event.normal).multiplyScalar(2.3 * lift);
        center.x += 0.31 * Math.sin(0.85 * t) * lift - 0.9 * climb;
        center.y += 5.3 * lift + 0.91 * sweep + 2.57 * climb;
        center.z += 6.1 * lift + 3.74 * climb;
        turn.setFromEuler(
            angles.set(
                -0.17 + 0.23 * sweep,
                0.18 * Math.sin(0.67 * t) + 0.51 * climb,
                0.12 * beat - 0.36 * climb
            )
        );
        const source = point(0, 0, 0)
            .copy(center)
            .multiplyScalar(event.scale)
            .applyQuaternion(event.frame)
            .add(event.origin);
        lights.firelight.value
            .copy(source)
            .setW(fire * (0.3 + 1.37 * open) * (0.89 + 0.1 * beat));
        const body = (x, y, z = 0) =>
            point(x, y, z)
                .multiplyScalar(size)
                .applyQuaternion(turn)
                .add(center);
        let serial = event.phase;
        const stroke = (a, b, c, d, width, power, heat) => {
            serial += 4.731;
            trace(a, b, c, d, width * size, power * fire, heat, serial);
        };

        // Long, twisting streamers converge at the vent. The outer two
        // catch up with the breast as the updraft breaks into sparks.
        for (let i = -4; i <= 4; i++) {
            const u = i * 0.25;
            const wave = Math.sin(t * 1.19 + i * 1.64);
            const tipHeight =
                (0.04 + 0.26 * Math.abs(u) + 0.48 * climb) * center.y;
            const end = point(
                u * (2.76 * open + 0.18) + 0.21 * wave,
                tipHeight,
                0.38 + climb * 4
            );
            stroke(
                body(0.48 * u, 0.19, 0.12),
                body(u * (0.56 + 0.23 * wave), -1.42, 0.24 * wave),
                point(
                    0.58 * center.x + u * 1.25 * open + wave * 0.86,
                    center.y * 0.34 + tipHeight * 0.69,
                    center.z * 0.33 + u + 0.46 * wave
                ),
                end,
                0.54 - 0.28 * Math.abs(u),
                0.96 - 0.44 * Math.abs(u),
                0.38 - 0.26 * Math.abs(u)
            );
        }
        const shoulder = body(0, 0.1);
        for (const side of [-1, 1]) {
            const wing = (x, y, z) => body(side * x, y, z);
            const phase = t + side * 0.12;
            const spread = 0.16 + 0.84 * open;
            const bow = Math.sin(phase * 0.96 - 1.24);
            const elbow = wing(
                1.09 * spread,
                0.04 + 0.28 * bow,
                0.32 - 0.36 * sweep
            );
            const wrist = wing(
                2.96 * spread,
                0.93 + 0.42 * bow + 0.29 * (1 - open),
                -0.61 + 0.78 * sweep
            );
            // The wrist leads the outermost feathers on the downstroke.
            const fan =
                0.66 * bow + 1.86 * (1 - open) - 0.93 * sweep + 1.64 * climb;
            for (let i = 0; i < 13; i++) {
                const u = i / 12;
                const flex = 0.2 * Math.sin(phase * 1.31 + u * 4);
                const root = point(0, 0, 0).lerpVectors(
                    elbow,
                    wrist,
                    1 - u * 0.83
                );
                const reach = 6.46 + 1.07 * Math.sin(3.65 * u) - 3.4 * u;
                const flicker = Math.sin(17.2 * i + phase * 1.6);
                const curlBack = 0.24 * Math.sin(i * 3.8 + phase * 0.79);
                const x = (reach + 0.39 * flicker + curlBack) * spread;
                const y =
                    3.59 -
                    5.03 * u +
                    fan +
                    flex +
                    0.41 * flicker -
                    0.24 * Math.sin(18.2 * u);
                const z = -1.31 + 1.84 * Math.sin(phase * 0.86 - u * 0.83) + u;
                const tip = wing(x, y, z);
                const curl = wing(
                    x - (0.5 + curlBack) * spread,
                    y - 1.38 + 0.91 * u + 0.31 * flex,
                    z + 0.35 + flex
                );
                const bend = wing(
                    (4.28 - 1.77 * u) * spread,
                    0.93 - 2.75 * u + 0.52 * bow,
                    -0.41 + 0.83 * u
                );
                stroke(
                    root,
                    bend,
                    curl,
                    tip,
                    0.67 - 0.203 * u,
                    0.79 - 0.18 * u,
                    0.24 - 0.23 * u
                );
                stroke(
                    root,
                    bend,
                    curl,
                    tip,
                    0.143,
                    0.63 - 0.25 * u,
                    0.745 - 0.42 * u
                );
                // Flames peel away along the turning tips.
                stroke(
                    root,
                    bend,
                    wing(x - 0.72 * spread, y - 0.95 + 0.7 * u, z),
                    wing(
                        x + (0.93 + curlBack) * spread,
                        y + 0.72 + 0.69 * flex,
                        z - 0.71
                    ),
                    0.32 + 0.09 * flicker,
                    0.61 - 0.21 * u,
                    0.16 + 0.12 * flicker
                );
            }
            // Separate layers of coverts overlap and fill the wing root.
            for (let i = 0; i < 10; i++) {
                const u = i / 9;
                const x = (4.51 - 3.24 * u) * spread;
                const y = 1.3 - 3.55 * u + bow * (0.63 - 0.2 * u);
                const end = wing(x, y, 0.49 * Math.sin(3.2 * u + 0.8 * phase));
                stroke(
                    shoulder,
                    wing(0.95 * spread, 0.37 - 0.47 * u, 0.41),
                    wing(x * 0.81, 0.78 - 2.57 * u + 0.64 * bow, 0.1),
                    end,
                    0.67 - 0.26 * u,
                    0.69 - 0.21 * u,
                    0.58 - 0.4 * u
                );
            }
            stroke(
                shoulder,
                elbow,
                wrist,
                wing(5.3 * spread, 2.28 + fan, -0.63),
                0.39,
                0.89,
                0.76
            );
            stroke(
                shoulder,
                elbow,
                wrist,
                wing(5.58 * spread, 2.65 + fan, -0.72),
                1.08,
                0.46,
                0.27
            );
        }

        // Breast, arched throat, recurved beak and a swept crest.
        const hips = body(0, -1.93, 0.09);
        const chest = body(0.08, 0.51, 0.54);
        stroke(
            hips,
            body(0.37, -0.73, 0.91),
            body(0.61, 0.21, 0.32),
            body(-0.14, 1.29, 0.32),
            0.84,
            0.86,
            0.54
        );
        stroke(
            hips,
            body(-0.67, -0.74, 0.67),
            body(-0.64, 0.13, 0.42),
            body(0.05, 0.92, 0.44),
            0.78,
            0.9,
            0.46
        );
        const crown = body(0.29, 1.93 + 0.13 * beat, 0.43);
        stroke(
            hips,
            body(-0.16, -0.46, 0.52),
            body(0.27, 0.04, 0.62),
            chest,
            1.21,
            0.98,
            0.67
        );
        stroke(
            hips,
            body(0.18, -0.54, 0.54),
            body(-0.1, 0.12, 0.64),
            chest,
            0.42,
            0.97,
            0.96
        );
        const throat = body(-0.18, 1.54, 0.37);
        stroke(
            body(-0.22, -0.42, 0.2),
            body(-0.4, 0.81, 0.41),
            body(0.03, 2.05, 0.47),
            body(0.49, 2.06, 0.44),
            0.41,
            0.88,
            0.83
        );
        stroke(body(0, -0.82, 0.49), chest, throat, crown, 0.65, 1, 0.84);
        stroke(shoulder, body(-0.27, 1.21, 0.31), throat, crown, 0.47, 1, 0.96);
        for (let i = 0; i < 5; i++) {
            const u = i * 0.25;
            stroke(
                crown,
                body(-0.17, 2.25, 0.34),
                body(-0.91, 1.68 + 0.43 * u, 0.17),
                body(-1.38 + 0.34 * u, 2.65 - 1.81 * u + 0.27 * beat, 0.21),
                0.18,
                0.91 - 0.38 * u,
                0.49
            );
        }
        stroke(
            body(-0.24, 1.58, 0.32),
            body(0.1, 2.24, 0.52),
            body(0.64, 2.01, 0.44),
            body(0.68, 1.8, 0.4),
            0.46,
            1,
            0.88
        );
        stroke(
            body(0.14, 1.87, 0.43),
            body(0.66, 2.01, 0.46),
            body(0.99, 1.85, 0.49),
            body(0.95, 1.55, 0.32),
            0.243,
            1,
            0.98
        );
        brush.finish();
    }
    return {
        fly,
        clear,
        dispose() {
            clear();
            brush.dispose();
        },
    };
}
