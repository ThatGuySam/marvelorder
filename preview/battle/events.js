import { plasma, flashUniforms, eventLimit } from "./plasma.js";
import { firebird } from "./firebird.js";
import { chooseSite, launchSite } from "./sites.js";
import * as T from "three";

export const durations = [1.68, 3.25, 2.4, 27, 24, 3.75, 1.62, 30];
export const phoenix = 7;
// Compress only the footprint. The height and the distance a front can
// travel on the crust are independent of the incandescent gas.
const footprint = 0.25;
// A projectile can finish well before the front it leaves on the ground.
// "at" is the instant of contact as a fraction of the projectile's life.
const hits = {
    0: { at: 0.16, power: 0.68 },
    5: { at: 0.69, power: 0.74 },
    6: { at: 1 / 1.55, power: 0.53 },
};
const aftershock = 18;
const detonation = (kind) => kind === 3 || kind === 4 || kind === phoenix;

// Normalized time controls cooling, but the wave travels in fixed world
// units. A fast onset gives way to a long, decelerating pressure front.
export function expansion(t, radius) {
    return radius * (1 - (1 - Math.min(1, Math.max(0, t))) ** 1.82);
}

// forcedKind: 0 hammer, 1 storm, 2 cosmic, 3 green blast,
// 4 orange blast, 5 pressure cone, 6 laser, 7 firebird.
export function createEvents(
    group,
    lights = flashUniforms(T),
    random = Math.random
) {
    const V = T.Vector3,
        TAU = Math.PI * 2;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
    const ease = (x) => 1 - (1 - clamp(x)) ** 3;
    const vec = (x = 0, y = 0, z = 0) => new V(x, y, z);
    const polar = (a, r, z = 0) => vec(Math.cos(a) * r, Math.sin(a) * r, z);
    const emberColor = new T.Color(0xff9a24);
    const ignitionColor = new T.Color(0xfff5da);
    const colors = [
        0x61aaff, 0x978ced, 0xffbd62, 0x49c559, 0xff691e, 0x95c5db, 0xff2330,
        0xff4509,
    ].map((c) => new T.Color(c));
    const capacity = 4096,
        geo = new T.InstancedBufferGeometry();
    geo.setAttribute(
        "position",
        new T.Float32BufferAttribute(
            [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
            3
        )
    );
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    function attribute(name, n) {
        const a = new T.InstancedBufferAttribute(
            new Float32Array(capacity * n),
            n
        );
        geo.setAttribute(name, a.setUsage(T.DynamicDrawUsage));
        return a;
    }
    const starts = attribute("aStart", 3),
        ends = attribute("aEnd", 3);
    const tint = attribute("aTint", 3),
        style = attribute("aStyle", 4);
    const mat = new T.ShaderMaterial({
        uniforms: {
            volume: lights.volume,
            rockDepth: lights.rockDepth,
            softParticles: lights.softParticles,
            smokePass: lights.smokePass,
            smokeTexel: lights.smokeTexel,
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        vertexShader: `
      attribute vec3 aStart,aEnd,aTint;
      attribute vec4 aStyle;
      varying vec3 vTint,vStyle;
      varying vec2 vP;
      varying float vLen,seed,depthRadius;
      uniform bool softParticles;
      uniform int smokePass;
      void main(){
        // On large displays only the soft volumes use a smaller target.
        if(smokePass!=0 && ((smokePass==1)!=(aStyle.z<0.))){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
        }
        vec3 a=(modelViewMatrix*vec4(aStart,1.)).xyz;
        vec3 b=(modelViewMatrix*vec4(aEnd,1.)).xyz;
        vec2 d=b.xy-a.xy;
        float l=length(d);
        vec2 u=l>1.e-7?d/l:vec2(1.,0.);
        float w=aStyle.x*length(modelViewMatrix[0].xyz);
        float f=position.x*.5+.5;
        vec3 p=mix(a,b,f);
        p.xy+=(u*position.x+vec2(-u.y,u.x)*position.y)*w*4.;
        vP=vec2(f*l/w+position.x*4.,position.y*4.);
        seed=aStyle.w; vLen=l/w;
        vTint=aTint;
        vStyle=aStyle.xyz;
        // Point sprites represent volumes. In the direct pass only
        // their near face can be tested against the depth buffer.
        float radius=l<1.e-7 ? 4.*w : 0.;
        depthRadius=-.5*projectionMatrix[2].z*radius;
        p.z+=radius*(softParticles?1.:.58);
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
        fragmentShader: plasma,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 25;
    mesh.name = "Planet battle events";
    geo.instanceCount = 0;
    group.add(mesh);
    const bird = firebird(group, lights);
    const cone = vec(1, 0.15, -0.48).normalize().multiplyScalar(8);
    const kinds = durations.map((_, k) => k);
    let previousKind = -1;
    let active = [],
        next = -Infinity,
        last = -Infinity,
        mode = -2,
        count = 0,
        dead = false;
    let event, color;
    const A = vec(),
        B = vec();
    function line(
        a,
        b,
        w,
        opacity = 1,
        hot = 1,
        seed = event.phase,
        frame = event.q
    ) {
        if (opacity < 0.008 || w <= 0 || count >= capacity) return;
        A.copy(a)
            .multiplyScalar(event.scale)
            .applyQuaternion(frame)
            .add(event.origin);
        B.copy(b)
            .multiplyScalar(event.scale)
            .applyQuaternion(frame)
            .add(event.origin);
        starts.setXYZ(count, A.x, A.y, A.z);
        ends.setXYZ(count, B.x, B.y, B.z);
        tint.setXYZ(count, color.r, color.g, color.b);
        style.setXYZW(count++, w * event.scale, clamp(opacity), hot, seed);
    }
    const dot = (p, w, a, h = 1, seed) => line(p, p, w, a, h, seed);
    let previousSite;
    function spawn(kind, time, view, sites, aim, allowHit) {
        // Share links replay one chosen flight. Texture and shader setup can
        // consume a different number of random samples on each device.
        let seed = kind === phoenix ? 468126160 : 7413;
        const rand = aim
            ? () =>
                  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) /
                  4294967296
            : random;
        const range = (a, b) => a + (b - a) * rand();
        const inv = group.getWorldQuaternion(new T.Quaternion()).invert();
        // The live path samples actual visible depths. Isolated render studies
        // can provide an exact anchor instead of drawing a second pass.
        const visible = sites?.();
        let site = visible
            ? chooseSite(visible, view, rand, previousSite, aim)
            : new V(
                  view.x || 0,
                  view.y || 0,
                  Math.sqrt(
                      Math.max(
                          0,
                          1.044 ** 2 - (view.x || 0) ** 2 - (view.y || 0) ** 2
                      )
                  )
              );
        if (!site) return false;
        const angle = rand() * TAU;
        const scale = detonation(kind)
            ? range(0.0108, 0.0144)
            : range(0.0064, 0.009);
        if (kind === phoenix && visible)
            site = launchSite(visible, view, site, scale);
        previousSite = site;
        const normal = site.clone().normalize();
        // Looking through the shell, outward from the rock means inward.
        if (normal.z < 0) normal.negate();
        const q = new T.Quaternion().setFromUnitVectors(vec(0, 0, 1), normal);
        q.multiply(
            new T.Quaternion().setFromAxisAngle(vec(0, 0, 1), angle)
        ).premultiply(inv);
        const e = {
            kind,
            time,
            scale,
            q,
            origin: site.clone().add(vec(0, 0, 0.0032)).applyQuaternion(inv),
            paths: [],
            particles: [],
            length: range(2.7, 10.5),
            rise: rand() < 0.44 ? range(0.06, 0.21) : range(0.48, 2.6),
            phase: rand() * TAU,
        };
        if (kind === phoenix) Object.assign(e, { frame: inv, normal });
        if (kind === 6 && !allowHit && e.rise < 0.22) e.rise = range(0.48, 2.6);
        e.hit = kind === 6 && e.rise >= 0.22 ? null : hits[kind];
        e.end =
            time +
            (e.hit ? e.hit.at * durations[kind] + aftershock : durations[kind]);
        // Aim incoming projectiles *at* the sampled point. Starting them
        // there and adding their range would put the blast in empty space.
        if (kind === 6)
            e.beam = vec(
                e.length,
                Math.sin(e.phase) * 1.8,
                e.length * e.rise * (e.hit ? -1 : 1)
            );
        function fracture(a, b, n, jitter) {
            if (!n) return [a, b];
            const m = a
                .clone()
                .lerp(b, 0.5)
                .add(polar(rand() * TAU, jitter, range(-0.3, 0.3) * jitter));
            return fracture(a, m, n - 1, jitter * 0.52)
                .slice(0, -1)
                .concat(fracture(m, b, n - 1, jitter * 0.52));
        }
        function branch(a, b, depth, width, delay) {
            const path = fracture(a, b, depth ? 6 : 4, a.distanceTo(b) * 0.145);
            e.paths.push({ path, width, delay });
            if (depth)
                for (let i = 0; i < (depth === 2 ? 5 : 2); i++) {
                    const p = path[Math.floor(range(7, 60))];
                    const end = p
                        .clone()
                        .add(
                            polar(
                                rand() * TAU,
                                range(0.7, 2.6) * depth * 0.7,
                                range(-0.3, 0.5)
                            )
                        );
                    branch(
                        p,
                        end,
                        depth - 1,
                        width * 0.48,
                        delay + range(0.025, 0.12)
                    );
                }
        }
        if (kind === 0) branch(vec(-4.6, 3.8, 6), vec(), 2, 0.115, 0);
        if (kind === 1)
            for (let i = 0; i < 4; i++)
                branch(
                    polar(i * 1.57, range(1, 2), 1.6),
                    polar(i * 1.57 + 0.6, range(3, 5), 0.1),
                    1,
                    0.076,
                    i * 0.115
                );
        if (kind === 2)
            e.spine = fracture(vec(-5, -1, 0.4), vec(5, 1, 1.8), 5, 1.18);
        for (let i = 0; i < 85; i++) {
            const a = rand() * TAU,
                r = range(0.6, 4.8) ** 1.1;
            e.particles.push({
                v: polar(a, r, range(0.1, 3.1)),
                size: range(0.012, 0.061),
                delay: rand() * 0.17,
                life: range(0.52, 1),
                a,
                r,
            });
        }
        active.push(e);
        return e;
    }
    function blast(t, power) {
        if (t <= 0 || t >= 1) return;
        const p = vec();
        const f = smooth(t * 12) * (1 - t);
        const width = footprint * power;
        // Turbulent incandescent gas cools into a suspended ash column.
        dot(p, (0.48 + 1.05 * ease(t * 1.2)) * width, f * 0.86, 0);
        dot(
            p,
            (0.23 + 0.96 * ease(t)) * width,
            smooth(t * 16) * smooth((1 - t) * 1.6),
            -t
        );
        dot(p, 0.28 * width, Math.exp(-9 * t), 0.96);
        for (const k of event.particles) {
            const u = clamp((t - k.delay) / k.life);
            if (!u || u === 1) continue;
            const pos = (x) =>
                p
                    .clone()
                    .addScaledVector(
                        vec(k.v.x * footprint, k.v.y * footprint, k.v.z),
                        ease(x) * power
                    )
                    .add(vec(0, 0, -x * x * 0.55 * power));
            line(
                pos(Math.max(0, u - 0.042)),
                pos(u),
                k.size * power * 0.52,
                smooth(u * 12) * (1 - u) ** 1.4,
                0.88
            );
        }
    }
    // A persistent rising column, a rolling cap and ground condensate.
    // The cloud evolves in world space while its individual lobes cool.
    function eruption(t) {
        const seconds = t * durations[event.kind];
        const ignition = Math.exp(-seconds * 2.65);
        const lift = (1 - Math.exp(-t * 3.12)) * 4.7;
        const radius = footprint * (0.31 + 2.46 * (1 - Math.exp(-t * 5.25)));
        const opacity = smooth((1 - t) * 2.29);
        // Shear increases with altitude. A rising pocket carries its own
        // curl up the stem, then spreads under the cooling cap.
        const column = (u) => {
            const phase = event.phase + u * 6.2 - t * 5.7;
            const bend = smooth(t * 2.1) * u;
            return vec(
                bend * (0.93 * u + 0.32 * Math.cos(phase)),
                bend * (-2.16 * t * u + 0.52 * Math.sin(phase)),
                (0.34 + lift) * u
            );
        };
        const upper = column(1);
        dot(vec(), footprint * (6.2 + 2.1 * t), ignition, 0.11);
        dot(vec(), footprint * 2.7, Math.exp(-seconds * 1.14), 0.91);
        let lobe = 0;
        const smoke = (pt, w, strength, age) =>
            dot(
                pt,
                w * 0.49,
                opacity * strength,
                -Math.max(0.003, Math.min(0.999, age)),
                event.phase + 9.41 * lobe++
            );
        // Expansion displaces a low layer that stays close to the ground.
        const apron = footprint * 1.1 + 5.8 * (1 - Math.exp(-t * 2.1));
        for (let i = 0; i < 13; i++) {
            const p = event.particles[i];
            const a = event.phase + (i * TAU) / 13;
            const r = apron * (0.49 + 0.103 * p.r);
            smoke(
                polar(a, r, 0.18 + 0.36 * p.life),
                (0.46 + p.life) * (0.5 * footprint + radius * 1.17),
                0.39 * smooth(t * 9) * (1 - t) ** 2,
                0.54 + t
            );
        }
        for (let i = 0; i < 14; i++) {
            const u = i / 14;
            smoke(
                column(u),
                radius *
                    (0.52 +
                        0.23 * Math.cos(7 * u - 4.3 * t) +
                        0.34 * event.particles[i].life),
                0.84 * (1 - 0.6 * t),
                t * 1.49 + 0.086 * (1 - u)
            );
        }
        smoke(upper, radius * 1.58, 1, t * 1.05);
        for (let i = 0; i < 14; i++) {
            const p = event.particles[i + 14];
            const a = event.phase + (i * TAU) / 14 + 0.71 * t;
            const curl = t * 4 + p.life;
            const r =
                radius *
                (0.68 + 0.071 * p.r + 0.22 * Math.sin(curl) + 0.62 * t);
            const h =
                radius *
                (0.18 - 0.34 * Math.cos(curl) + 0.052 * p.r - 0.54 * t);
            smoke(
                polar(a, r, h).add(upper),
                radius * (0.39 + 0.47 * p.life),
                0.94,
                t * 1.08 + 0.018 * p.r
            );
        }
        // A few very fine trails give the head a sense of scale.
        for (let i = 28; i < event.particles.length; i++) {
            const p = event.particles[i];
            const u = (seconds - p.delay * 4) / (5.2 + 7 * p.life);
            if (u <= 0 || u >= 1) continue;
            const at = (v) =>
                polar(
                    p.a,
                    p.r * 1.84 * footprint * ease(v * 0.78),
                    (3 + p.v.z * 3.44) * v * (1 - v) + 0.09
                );
            line(
                at(Math.max(0, u - 0.051)),
                at(u),
                p.size * 0.48,
                (1 - u) ** 1.6,
                0.78
            );
        }
        // The incandescent vent stays put as the head rises away and
        // twists downwind. Falling cinders keep a sense of scale.
        const burn = smooth(seconds * 1.8) * smooth((0.84 - t) * 2.25);
        dot(vec(), radius * 1.86, burn * 0.83, 0);
        dot(
            vec(),
            0.17 + radius * 0.26,
            burn * (0.68 + 0.13 * Math.cos(t * 51)),
            0.98
        );
        dot(upper, radius * 1.88, 0.71 * Math.exp(-t * 5.46), 0);
        dot(upper, 0.76 * footprint + radius, Math.exp(-seconds * 1.72), 1);
        color = ignitionColor;
        dot(vec(), footprint * 1.67, Math.exp(-seconds * 2.3), 1);
    }
    function pressure(slot, seconds, t, reach, strength, green = false) {
        const radius = expansion(t, reach);
        lights.wave.value[slot].set(
            radius,
            0.00133 + radius * 0.033,
            strength * smooth(seconds * 3.5) * smooth((1 - t) * 2.7),
            green ? 1 : 0
        );
    }
    function draw(e, t, slot) {
        event = e;
        color = colors[e.kind];
        const k = e.kind,
            f = smooth(t * 12) * smooth((1 - t) * 4);
        // A fast return stroke with progressively weaker secondary discharges.
        const stroke = (u) =>
            u < 0
                ? 0
                : 0.16 +
                  Math.exp(-16 * u) +
                  0.76 * Math.exp(-34 * Math.abs(u - 0.23)) +
                  0.49 * Math.exp(-24 * Math.abs(u - 0.47));
        const light = lights.flash.value[slot];
        const rgb = lights.radiance.value[slot];
        light.copy(e.origin).setW(1 / (e.scale * 4) ** 2);
        if (detonation(k)) {
            const seconds = t * durations[k];
            const intensity =
                (3.48 * Math.exp(-seconds * 3.1) +
                    0.64 * Math.exp(-seconds * 0.32) +
                    0.22 * smooth(seconds - 0.56) * Math.exp(-t * 3.1)) *
                smooth((1 - t) * 3);
            rgb.copy(color)
                .lerp(ignitionColor, 0.83 * Math.exp(-seconds * 3.9))
                .multiplyScalar(intensity);
            light.w =
                1 /
                (e.scale *
                    footprint *
                    (4.2 + 4.6 * Math.exp(-seconds * 1.54))) **
                    2;
            pressure(slot, seconds, t, e.scale * 13.4, 1, k === 3);
            eruption(t);
            if (k === phoenix) {
                color = emberColor;
                bird.fly(e, seconds, (a, b, w, opacity) =>
                    line(a, b, w, opacity, 0.97, e.phase, e.frame)
                );
            }
            return;
        }
        if (e.hit && t >= e.hit.at) {
            const age = (t - e.hit.at) * durations[k];
            const power = e.hit.power;
            light.w = 1 / (e.scale * 4 * footprint) ** 2;
            rgb.copy(color)
                .lerp(ignitionColor, 0.64 * Math.exp(-age * 5))
                .multiplyScalar(
                    power *
                        (2.2 * Math.exp(-age * 3.2) +
                            0.31 * Math.exp(-age * 0.82))
                );
            pressure(slot, age, age / aftershock, e.scale * 20, 0.74);
            blast(age / 5.4, power);
            if (t >= 1) return;
        } else {
            const energy =
                k < 2
                    ? stroke(t)
                    : k === 2
                    ? 1.6 * Math.exp(-5 * t)
                    : k === 5
                    ? 0.12
                    : 0.32;
            rgb.copy(color).multiplyScalar(energy * f);
            if (e.hit && k !== 0) {
                const u = t / e.hit.at;
                const head =
                    k === 5
                        ? cone.clone().multiplyScalar(u - 1)
                        : e.beam.clone().multiplyScalar(ease(u) - 1);
                light
                    .copy(
                        head
                            .applyQuaternion(e.q)
                            .multiplyScalar(e.scale)
                            .add(e.origin)
                    )
                    .setW(1 / (e.scale * 4) ** 2);
            }
        }
        if (k < 2) {
            if (k === 1)
                for (const p of e.particles.slice(0, 18))
                    dot(
                        polar(
                            p.a + t * 0.42,
                            p.r * 0.62,
                            1.45 + 0.3 * Math.sin(p.a + t * 5)
                        ),
                        0.62,
                        0.14 * f * stroke(t),
                        0
                    );
            for (const { path, width, delay } of e.paths) {
                const u = (t - delay) / (1 - delay),
                    a = smooth(u * 12) * smooth((1 - u) * 2.6);
                const end = ease(k === 0 ? u / e.hit.at : u * 3) * path.length;
                for (let i = 1; i < path.length && i <= end; i++)
                    line(
                        path[i - 1],
                        path[i],
                        width * (1.1 - (0.45 * i) / path.length),
                        a * (0.36 + stroke(u))
                    );
            }
            if (k === 1) dot(vec(0, 0, 1.5), 1.2, f * stroke(t), 0);
        } else if (k === 2) {
            for (let j = 0; j < 3; j++) {
                let prev;
                for (let i = 0; i < e.spine.length; i++) {
                    const u = i / 32,
                        a = u * TAU * 3 + t * 4 + (j * TAU) / 3;
                    const p = e.spine[i]
                        .clone()
                        .add(vec(0, Math.cos(a) * 0.44, Math.sin(a) * 0.44));
                    if (i)
                        line(
                            prev,
                            p,
                            0.062,
                            f * (0.72 + 0.28 * Math.cos(a)),
                            0.94
                        );
                    prev = p;
                }
            }
            dot(e.spine[Math.floor(ease(t) * 32)], 0.24, f);
        } else if (k === 5) {
            // Oriented quads carry broken, turbulent compression fronts.
            for (let i = 0; i < 4; i++) {
                const u = t / e.hit.at - i * 0.126;
                if (u <= 0 || u >= 1) continue;
                const center = cone.clone().multiplyScalar(u - 1);
                const size = 0.23 + u * 0.49;
                line(
                    center,
                    center.clone().addScaledVector(cone, (size * 0.22) / 8),
                    size,
                    f * smooth(u * 6) * smooth((1 - u) * 5),
                    2 + u + 0.31 * i
                );
            }
        } else {
            const dir = e.beam;
            const from = e.hit ? -1 : 0;
            const head = dir
                .clone()
                .multiplyScalar(from + ease(t / hits[6].at));
            const tail = dir
                .clone()
                .multiplyScalar(from + ease((t - 0.48) * 1.93));
            line(tail, head, 0.38, f * 0.55, 0);
            // Hot particles shear off the central beam and fade in its wake.
            for (const spark of e.particles.slice(0, 32)) {
                const u = (spark.life * 7 + 2 * t) % 1;
                const pt = tail
                    .clone()
                    .lerp(head, u)
                    .addScaledVector(spark.v, 0.11 * u);
                line(
                    pt,
                    pt.clone().addScaledVector(dir, 0.026),
                    spark.size * 0.71,
                    f * 0.66 * Math.sin(u * Math.PI),
                    0.8
                );
            }
            line(tail, head, 0.078 * (1 + t * e.rise * 0.39), f);
            dot(head, 0.66, f * 0.89, 0);
            dot(head, 0.18, f);
            dot(dir.clone().multiplyScalar(from), 0.23, f * (1 - t));
        }
    }
    let first = true;
    const worldRotation = new T.Quaternion(),
        projected = vec();
    function inView(e, camera) {
        if (camera.right === undefined) return true;
        const p = projected.copy(e.origin).applyQuaternion(worldRotation);
        const distance = (e.hit ? 22 : detonation(e.kind) ? 15 : 11) * e.scale;
        return (
            p.x >= camera.left - distance &&
            p.x <= camera.right + distance &&
            p.y >= camera.bottom - distance &&
            p.y <= camera.top + distance &&
            (p.z >= -distance || p.lengthSq() < 0.55)
        );
    }
    function update(
        seconds,
        zoom = 9,
        enabled = true,
        forcedKind = -1,
        view = { x: 0, y: 0 },
        sites,
        showcase = -1
    ) {
        if (dead) return;
        const m =
            Number.isInteger(forcedKind) &&
            forcedKind >= 0 &&
            forcedKind < durations.length
                ? forcedKind
                : -1;
        if (!enabled || m !== mode || seconds < last) {
            active = [];
            next = -Infinity;
            previousSite = null;
        }
        mode = m;
        last = seconds;
        mesh.visible = !!enabled;
        bird.clear();
        for (const light of lights.radiance.value) light.setScalar(0);
        for (const front of lights.wave.value) front.set(0, 0, 0, 0);
        if (!enabled) {
            geo.instanceCount = 0;
            return;
        }
        group.getWorldQuaternion(worldRotation);
        active = active.filter((e) => seconds < e.end && inView(e, view));
        // While the camera moves, let existing events stay on their rocks.
        // New ones wait for a current depth buffer. Never pick from stale data.
        if (
            sites !== null &&
            (seconds >= next || !active.length) &&
            active.length < (m < 0 ? eventLimit : 1)
        ) {
            const demo = first && (showcase === 4 || showcase === phoenix);
            const allowHit = !active.some((e) => e.hit);
            // Give one large burst and one smaller impact room to travel.
            // A high beam or storm can pass overhead without another wave.
            const allowLarge = !active.some((e) => detonation(e.kind));
            const choices = kinds.filter(
                (k) =>
                    k !== previousKind &&
                    (allowLarge || !detonation(k)) &&
                    (allowHit || !hits[k] || k === 6)
            );
            const k = demo
                ? showcase
                : m >= 0
                ? m
                : choices[Math.floor(random() * choices.length)];
            const aim = demo
                ? {
                      x: T.MathUtils.lerp(
                          view.left,
                          view.right,
                          k === phoenix ? 0.45 : 0.4
                      ),
                      y: T.MathUtils.lerp(
                          view.bottom,
                          view.top,
                          k === phoenix ? 0.39 : 0.45
                      ),
                  }
                : null;
            const advance = detonation(k)
                ? 0.037
                : (m < 0 ? 0.06 : 0.22) * durations[k];
            const strike = spawn(
                k,
                seconds - advance,
                view,
                sites,
                aim,
                allowHit
            );
            if (strike) {
                previousKind = k;
                first = false;
                // Keep the linked demonstrations clear for the entire wave.
                next =
                    demo || m >= 0
                        ? strike.end
                        : seconds +
                          (k === phoenix
                              ? 12
                              : detonation(k)
                              ? 6.5
                              : strike.hit
                              ? 4.2
                              : 1.8 + random() * 1.4);
            }
        }
        count = 0;
        active.forEach((e, i) =>
            draw(e, (seconds - e.time) / durations[e.kind], i)
        );
        geo.instanceCount = count;
        for (const a of [starts, ends, tint, style]) a.needsUpdate = true;
    }
    update.dispose = () => {
        dead = true;
        for (const light of lights.radiance.value) light.setScalar(0);
        for (const front of lights.wave.value) front.set(0, 0, 0, 0);
        active = [];
        bird.dispose();
        mesh.removeFromParent();
        geo.dispose();
        mat.dispose();
    };
    return update;
}
