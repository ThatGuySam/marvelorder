import * as T from "three";

// forcedKind: 0 hammer, 1 storm, 2 cosmic, 3 green blast,
// 4 orange blast, 5 pressure cone, 6 laser.
export function createEvents(group) {
    const V = T.Vector3,
        TAU = Math.PI * 2,
        rand = Math.random;
    const range = (a, b) => a + (b - a) * rand();
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
    const ease = (x) => 1 - (1 - clamp(x)) ** 3;
    const vec = (x = 0, y = 0, z = 0) => new V(x, y, z);
    const polar = (a, r, z = 0) => vec(Math.cos(a) * r, Math.sin(a) * r, z);
    const colors = [
        0x087aff, 0x932aff, 0xffa000, 0x00c85c, 0xff570c, 0x15b8ee, 0xff152d,
    ].map((c) => new T.Color(c));
    const durations = [1.24, 2.35, 1.92, 1.55, 1.48, 2.05, 1.12];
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
        style = attribute("aStyle", 3);
    const mat = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        vertexShader: `
      attribute vec3 aStart,aEnd,aTint,aStyle;
      varying vec3 vTint,vStyle;
      varying vec2 vP;
      varying float vLen;
      void main(){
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
        vLen=l/w;
        vTint=aTint;
        vStyle=aStyle;
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
        fragmentShader: `
      varying vec3 vTint,vStyle;
      varying vec2 vP;
      varying float vLen;
      void main(){
        float d=length(vec2(vP.x-clamp(vP.x,0.,vLen),vP.y));
        float aa=clamp(fwidth(d)*.55,.045,.8);
        float core=1.-smoothstep(.42-aa,.63+aa,d);
        float rim=1.-smoothstep(.65-aa,1.3+aa,d);
        float glow=exp(-.27*d*d)*(1.-smoothstep(3.,4.,d));
        float hot=vStyle.z;
        vec3 c=mix(vTint*.72,vTint,rim);
        c=mix(c,vec3(1.),core*hot);
        float alpha=vStyle.y*mix(glow*.48,max(rim,glow*.52),hot);
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 25;
    mesh.name = "Planet battle events";
    geo.instanceCount = 0;
    group.add(mesh);
    let previousKind = 6;
    let active = [],
        next = -Infinity,
        last = -Infinity,
        mode = -2,
        count = 0,
        dead = false;
    let event, color;
    const A = vec(),
        B = vec();
    function line(a, b, w, opacity = 1, hot = 1) {
        if (opacity < 0.008 || w <= 0 || count >= capacity) return;
        A.copy(a)
            .multiplyScalar(event.scale)
            .applyQuaternion(event.q)
            .add(event.origin);
        B.copy(b)
            .multiplyScalar(event.scale)
            .applyQuaternion(event.q)
            .add(event.origin);
        starts.setXYZ(count, A.x, A.y, A.z);
        ends.setXYZ(count, B.x, B.y, B.z);
        tint.setXYZ(count, color.r, color.g, color.b);
        style.setXYZ(count++, w * event.scale, clamp(opacity), hot);
    }
    const dot = (p, w, a, h = 1) => line(p, p, w, a, h);
    function ring(p, r, w, a, axis = vec(0, 0, 1), stretch = 1) {
        const q = new T.Quaternion().setFromUnitVectors(vec(0, 0, 1), axis);
        let prev;
        for (let i = 0; i <= 36; i++) {
            const v = polar((i * TAU) / 36, r);
            v.y *= stretch;
            v.applyQuaternion(q).add(p);
            if (i) line(prev, v, w, a, 0.82);
            prev = v;
        }
    }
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
    function spawn(kind, time, zoom, solo) {
        group.updateWorldMatrix(true, false);
        const inv = group.getWorldQuaternion(new T.Quaternion()).invert();
        const s = 0.0068 * (9 / T.MathUtils.clamp(zoom, 4, 12)) ** 0.8;
        const normal = polar(
            rand() * TAU,
            s * (solo ? 1.1 : range(1.5, 5.4)),
            1
        ).normalize();
        const q = new T.Quaternion().setFromUnitVectors(vec(0, 0, 1), normal);
        q.multiply(
            new T.Quaternion().setFromAxisAngle(vec(0, 0, 1), rand() * TAU)
        ).premultiply(inv);
        const e = {
            kind,
            time,
            scale: s,
            q,
            origin: normal.applyQuaternion(inv).multiplyScalar(1.068),
            paths: [],
            particles: [],
            length: range(2.7, 10.5),
            rise: rand() < 0.44 ? range(0.06, 0.21) : range(0.48, 2.6),
            phase: rand() * TAU,
        };
        function branch(a, b, depth, width, delay) {
            const path = fracture(a, b, depth ? 5 : 3, a.distanceTo(b) * 0.145);
            e.paths.push({ path, width, delay });
            if (depth)
                for (let i = 0; i < (depth === 2 ? 5 : 2); i++) {
                    const p = path[Math.floor(range(6, 27))];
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
        if (kind === 0) branch(vec(-4.6, 3.8, 6), vec(), 2, 0.225, 0);
        if (kind === 1)
            for (let i = 0; i < 4; i++)
                branch(
                    polar(i * 1.57, range(1, 2), 1.6),
                    polar(i * 1.57 + 0.6, range(3, 5), 0.1),
                    1,
                    0.095,
                    i * 0.115
                );
        if (kind === 2)
            e.spine = fracture(vec(-5, -1, 0.4), vec(5, 1, 1.8), 5, 1.18);
        for (let i = 0; i < 85; i++) {
            const a = rand() * TAU,
                r = range(0.9, 4.8);
            e.particles.push({
                v: polar(a, r, range(0.1, 3.1)),
                size: range(0.035, 0.13),
                delay: rand() * 0.17,
                life: range(0.52, 1),
                a,
                r,
            });
        }
        active.push(e);
    }
    function blast(p, t, power = 1) {
        if (t <= 0 || t >= 1) return;
        const f = smooth(t * 12) * (1 - t);
        dot(p, (0.55 + 1.4 * t) * power, f * 0.65, 0);
        dot(p, (0.18 + 0.58 * Math.sin(Math.PI * t)) * power, f, 0.98);
        ring(p, ease(t) * 4.1 * power, 0.065 * power, f * 0.68);
        for (const k of event.particles) {
            const u = clamp((t - k.delay) / k.life);
            if (!u || u === 1) continue;
            const pos = (x) =>
                p
                    .clone()
                    .addScaledVector(k.v, ease(x) * power)
                    .add(vec(0, 0, -x * x * 0.55 * power));
            line(
                pos(Math.max(0, u - 0.075)),
                pos(u),
                k.size * power,
                smooth(u * 10) * (1 - u * u),
                0.88
            );
        }
    }
    function draw(e, t) {
        event = e;
        color = colors[e.kind];
        const k = e.kind,
            f = smooth(t * 12) * smooth((1 - t) * 4),
            zero = vec();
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
                        0.23 * f,
                        0
                    );
            for (const { path, width, delay } of e.paths) {
                const u = (t - delay) / (1 - delay),
                    a = smooth(u * 12) * smooth((1 - u) * 2.6);
                for (
                    let i = 1;
                    i < path.length && i <= ease(u * 3) * path.length;
                    i++
                )
                    line(
                        path[i - 1],
                        path[i],
                        width,
                        a * (0.9 + 0.09 * Math.sin(t * 12 + delay * 8))
                    );
            }
            if (!k) blast(zero, (t - 0.16) / 0.84, 0.68);
            else dot(vec(0, 0, 1.5), 0.38, f * 0.85);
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
                            0.088,
                            f * (0.72 + 0.28 * Math.cos(a)),
                            0.94
                        );
                    prev = p;
                }
            }
            dot(e.spine[Math.floor(ease(t) * 32)], 0.24, f);
        } else if (k < 5) blast(zero, t);
        else if (k === 5) {
            const axis = vec(1, 0.15, 0.48).normalize(),
                base = vec(-3.7, 0, 0.15);
            for (let i = 0; i < 7; i++) {
                const u = t / 0.69 - i * 0.063;
                if (u > 0 && u < 1)
                    ring(
                        base.clone().addScaledVector(axis, u * 8),
                        0.25 + i * 0.22 + u * 0.38,
                        0.065,
                        f * smooth((1 - u) * 5),
                        axis
                    );
            }
            blast(
                base.clone().addScaledVector(axis, 8),
                (t - 0.66) / 0.34,
                0.74
            );
        } else {
            const dir = vec(e.length, rangeFixed(e.phase), e.length * e.rise);
            const head = dir.clone().multiplyScalar(ease(t * 1.55));
            line(
                dir.clone().multiplyScalar(ease((t - 0.48) * 1.93)),
                head,
                0.105 * (1 + t * e.rise * 0.39),
                f
            );
            if (e.rise < 0.22) blast(dir, (t - 0.52) / 0.48, 0.53);
            dot(head, 0.18, f);
            dot(zero, 0.23, f * (1 - t));
        }
    }
    function rangeFixed(phase) {
        return Math.sin(phase) * 1.8;
    }
    function update(seconds, zoom = 9, enabled = true, forcedKind = -1) {
        if (dead) return;
        const m =
            Number.isInteger(forcedKind) && forcedKind >= 0 && forcedKind <= 6
                ? forcedKind
                : -1;
        if (!enabled || m !== mode || seconds < last) {
            active = [];
            next = -Infinity;
        }
        mode = m;
        last = seconds;
        mesh.visible = !!enabled;
        if (!enabled) {
            geo.instanceCount = 0;
            return;
        }
        active = active.filter((e) => seconds - e.time < durations[e.kind]);
        if (seconds >= next && active.length < (m < 0 ? 2 : 1)) {
            const k =
                m < 0 ? (previousKind + 1 + Math.floor(rand() * 6)) % 7 : m;
            previousKind = k;
            spawn(
                k,
                seconds - (m < 0 ? 0.06 : 0.22) * durations[k],
                zoom,
                m >= 0
            );
            next = seconds + (m < 0 ? range(0.95, 1.85) : durations[k] * 0.78);
        }
        count = 0;
        for (const e of active) draw(e, (seconds - e.time) / durations[e.kind]);
        geo.instanceCount = count;
        for (const a of [starts, ends, tint, style]) a.needsUpdate = true;
    }
    update.dispose = () => {
        dead = true;
        active = [];
        mesh.removeFromParent();
        geo.dispose();
        mat.dispose();
    };
    return update;
}
