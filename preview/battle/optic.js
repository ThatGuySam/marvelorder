// A single camera-facing strip carries the core and its surrounding red light.
// The planet shader follows the same world-space segment, even during a drag.
export function optic(T, scene, random = Math.random) {
    const origin = new T.Vector3(),
        tip = new T.Vector3(),
        direction = new T.Vector3();
    const wake = new T.Vector4(),
        tail = new T.Vector4();
    const power = { value: 0 };
    const beam = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
            forceSinglePass: true,
            blending: T.AdditiveBlending,
            uniforms: { origin: { value: origin }, tip: { value: tip }, power },
            vertexShader: `
    uniform vec3 origin,tip;
    varying vec2 strip;
    void main(){
      strip=uv;
      vec3 p=mix(origin,tip,uv.y);
      vec3 side=cross(tip-origin,cameraPosition-p);
      side/=max(.00001,length(side));
      gl_Position=projectionMatrix*viewMatrix*vec4(p+side*(uv.x-.5)*.075,1.);
    }`,
            fragmentShader: `
    varying vec2 strip;
    uniform float power;
    void main(){
      float d=abs(strip.x-.5)*2.;
      float core=1.-smoothstep(.035,.16,d);
      float flare=exp(-4.*d)*(1.-d);
      float head=exp(-24.*(1.-strip.y));
      vec3 hue=vec3(1.,.008,.018)*(flare+core)+vec3(1.,.46,.29)*core*(.56+head);
      gl_FragColor=vec4(hue,power);
    }`,
        })
    );
    beam.name = "Optic burst";
    beam.frustumCulled = false;
    beam.visible = false;
    scene.add(beam);
    let start,
        length,
        low,
        round = 0;
    const axis = new T.Vector3(0, 0, 1),
        normal = new T.Vector3(),
        turn = new T.Quaternion();
    function launch(seconds, eye) {
        // Alternate visible and unrestricted origins. Never tie a shot to a pin.
        normal.randomDirection();
        if (eye && round % 2 === 0) {
            normal.setFromSphericalCoords(
                1,
                Math.PI / 2 + (random() - 0.5) * 1.24,
                (random() - 0.5) * 1.6
            );
            normal.applyQuaternion(
                turn.setFromUnitVectors(axis, eye.clone().normalize())
            );
        }
        round++;
        origin.copy(normal).multiplyScalar(1.022);
        low = random() < 0.55;
        const azimuth = random() * Math.PI * 2;
        const slope = low ? -0.06 - random() * 0.13 : 0.24 + random() * 0.75;
        direction
            .set(Math.cos(azimuth), Math.sin(azimuth), slope)
            .normalize()
            .applyQuaternion(turn.setFromUnitVectors(axis, normal));
        // Low shots skim the cloud deck and curve away from the sphere.
        length = low ? 0.29 + random() * 0.14 : 0.54 + random() * 0.52;
        start = seconds;
    }
    function update(seconds, active, eye) {
        beam.visible = false;
        wake.w = tail.w = 0;
        if (!active) return;
        if (start === undefined) {
            start = seconds + 1.6;
            return;
        }
        if (seconds < start) return;
        if (!length) launch(seconds, eye);
        const age = seconds - start;
        if (age >= 4.5) {
            length = 0;
            start = seconds + 1.5 + random() * 4;
            return;
        }
        const travel = Math.min(1, age / 0.32);
        tip.copy(origin).addScaledVector(direction, length * travel);
        power.value =
            Math.min(1, age * 22) *
            (1 - T.MathUtils.smoothstep(age, 0.42, 0.84));
        beam.visible = power.value > 0;
        if (low) {
            wake.set(normal.x, normal.y, normal.z, 0);
            wake.w = travel * (1 - T.MathUtils.smoothstep(age, 1.2, 4.5));
            tail.set(tip.x, tip.y, tip.z, 0).normalize();
            tail.w = power.value;
        }
    }
    return {
        update,
        uniforms: { opticStart: { value: wake }, opticEnd: { value: tail } },
    };
}
