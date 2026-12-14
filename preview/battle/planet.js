import { optic } from "./optic.js";
// All surfaces use the same world space. The map stays fixed as the camera orbits.
const sphereVertex = /* glsl */ `
  varying vec3 world;
  void main() {
    world = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }
`;

const sunlight = /* glsl */ `
  varying vec3 world;
  const vec3 sun = vec3(-.74278135, .557086, .37139068);
  vec3 airLight(float facing) {
    float noon = smoothstep(-.30, .70, facing);
    float sunrise = pow(max(facing, 0.), 12.);
    return vec3(.012, .055, .15) + noon * vec3(.14, .47, .92)
      + sunrise * vec3(2.55, .98, .21);
  }
`;

// Wave radii, cloud displacement and light falloff share local blast units.
const eventCount = 9;
const blastScale = 0.1;
const waveDurationFactor = 5;
const ground = /* glsl */ `
  ${sunlight}
  uniform highp sampler3D volume;
  uniform vec3 centers[26];
  uniform float wind, assembly;
  uniform int octaves;
  const float blastScale = ${blastScale};
  uniform vec4 opticStart, opticEnd;
  uniform vec4 quakes[${eventCount}];
  // Each wave packs radius, clearing strength, front brightness and hue.
  uniform vec4 waves[${eventCount}];
  varying float crust;
  vec4 field(vec3 p) {
    return texture(volume, p / 64.) - .5;
  }

  void main() {
    vec3 n = normalize(world);
    vec3 eye = normalize(cameraPosition - world);
    float mu = dot(n, sun);
    float limb = 1. - clamp(dot(n, eye), 0., 1.);
    float day = smoothstep(-.18, .27, mu);

    if (crust > .0001) {
      float heat = smoothstep(.4, 1., crust) + .4 * field(world * 27.).r;
      gl_FragColor = vec4(vec3(.065,.019,.012) + vec3(1.9,.36,.015) * max(heat,0.), 1.);
      #include <colorspace_fragment>
      return;
    }

    // Distort the plate boundaries at several scales before comparing distances.
    vec3 warp = .15 * field(n * 4.3).rgb + .042 * field(n * 18.).rgb
              + .013 * field(n * 67.).rgb + .005 * field(n * 208.).rgb;
    vec3 warped = n + warp;
    float first = -2., second = -2., region = 0.;
    for (int j = 0; j < 26; j++) {
      float score = dot(warped, centers[j]);
      second = max(second, min(first, score));
      if (score > first) {
        first = score;
        region = fract(float(j) * .618034 + .17);
      }
    }
    float gap = first - second;

    vec3 p = (n + .53 * warp) * 3.8 + vec3(3.33, 7.63, 1.29);
    vec4 terrain = vec4(0.);
    float weight = .70;
    float ridges = 0.;
    for (int j = 0; j < octaves; j++) {
      vec4 noise = field(p);
      terrain += weight * noise;
      ridges += weight * (.17 - abs(noise.g));
      p = p.yzx * 2.07 + vec3(9.8, 4.1, 6.7);
      weight *= .625;
    }

    // Shallow shelves, open ocean, verdant basins, sandstone and glacial peaks.
    float height = terrain.r + .055 + .18 * (region - .5) + .28 * ridges;
    float land = smoothstep(-.005, .009, height);
    float shore = exp(-abs(height) * 28.);
    vec3 sea = mix(vec3(.003,.019,.066), vec3(.009,.089,.18), smoothstep(-.29, .02, height));
    sea += vec3(.016, .125, .108) * shore;
    float dryness = smoothstep(.27, .74, region + .95 * terrain.b);
    vec3 soil = mix(vec3(.034,.094,.059), vec3(.42,.176,.069), dryness);
    soil = mix(soil, vec3(.62, .40, .18), .55 * shore);
    soil = mix(soil, vec3(.21, .167, .137), smoothstep(.16, .40, height + ridges));
    float ice = smoothstep(.78, .97, abs(n.y) + .51 * terrain.a + .53 * ridges);
    float snow = smoothstep(.39, .52, height + ridges + .27 * terrain.a);
    vec3 albedo = mix(sea, soil, land);
    albedo = mix(albedo, vec3(.72,.82,.87), max(ice, land * snow));
    albedo *= clamp(1. + 1.6 * terrain.a + ridges, .44, 1.45);

    // Differentiate the relief in the tangent plane, preserving the unit silhouette.
    float elevation = .018 * (max(height, 0.) + land * ridges);
    vec3 dx = dFdx(n), dy = dFdy(n);
    vec3 slope = dFdx(elevation) * cross(dy,n) + dFdy(elevation) * cross(n,dx);
    vec3 normal = normalize(n - slope / max(dot(dx, cross(dy,n)), 1.e-9));
    float diffuse = max(0., dot(sun, normal));
    vec3 key = mix(vec3(1.04,.41,.19), vec3(1.28,1.10,.93), smoothstep(.0,.59,mu));
    vec3 ambient = vec3(.034,.062,.12) + .105 * day;
    vec3 color = albedo * (ambient + day * key * diffuse);
    float glint = max(0., dot(reflect(-sun,n),eye));
    color += key * (1. - land) * (1. - ice) * day
      * (.09 * pow(glint, 14.) + .30 * pow(glint, 85.)) * (.76 + terrain.a);

    // Narrow incandescent sutures, strongest on the unlit hemisphere.
    float hot = .14 + .86 * smoothstep(-.22,.25,terrain.b);
    float seam = 1. - smoothstep(.0004, .0016 + fwidth(gap), gap);
    color += vec3(.95,.24,.038) * hot * (.86 - .53 * day)
           * (.76 * seam + .24 * exp(-gap * 76.));

    // A drifting high cloud deck with sheared bands and small broken wisps.
    vec3 air = n;
    float clearing = 0., wall = 0.;
    vec3 reflected = vec3(0.);
    float force = .6 * (1. - smoothstep(.72,1.,assembly));
    for (int j = 0; j < ${eventCount}; j++) {
      vec4 wave = waves[j];
      if (wave.y > 0.) {
        vec3 delta = n - quakes[j].xyz;
        // Outside a fault's footprint skip lighting and cloud work.
        float dist2=dot(delta,delta)/(blastScale*blastScale);
        if(dist2>.42) continue;
        force += quakes[j].w * max(0.,1.-4.*dist2);
        float d = sqrt(dist2) + .028 * terrain.b;
        float edge = d - wave.x;
        float rim = wave.y * (1. - smoothstep(.006,.069,abs(edge)));
        clearing = max(clearing, wave.y * (1. - smoothstep(-.073,.01,edge)));
        wall += rim;
        air -= delta * (.16 * rim);
        vec3 hue = mix(vec3(1.,.22,.023),vec3(.056,.49,1.),min(wave.w,1.));
        hue = mix(hue,vec3(.52,.08,1.),max(0.,wave.w-1.));
        reflected += hue * wave.z * (rim*.47 + 1.6*max(0.,1.-d*4.));
      }
    }
    if(opticStart.w>0.){
      vec3 span=opticEnd.xyz-opticStart.xyz;
      float along=clamp(dot(n-opticStart.xyz,span)/max(.000001,dot(span,span)),0.,1.);
      vec3 away=n-normalize(opticStart.xyz+span*along);
      float gapWidth=length(away)+.006*terrain.b;
      float corridor=opticStart.w*(1.-smoothstep(.009,.032,gapWidth));
      clearing=max(clearing,corridor);
      wall+=.65*opticStart.w*(1.-smoothstep(.0,.014,abs(gapWidth-.033)));
      air-=away*corridor*.62;
      reflected+=vec3(1.,.026,.014)*opticEnd.w*corridor;
    }
    air.xz = mat2(cos(wind), -sin(wind), sin(wind), cos(wind)) * air.xz;
    vec3 flow = field(air * 3.6 + 12.).rgb;
    vec3 q = (air + .22 * flow + .065 * field(air * 13.).rgb) * vec3(6., 13., 6.);
    float vapor = 0.;
    weight = .66;
    for (int j = 0; j < octaves - 2; j++) {
      vapor += weight * field(q).a;
      q = q.zxy * 2.14 + 3.7;
      weight *= .68;
    }
    vapor = mix(vapor, -.07, clearing) + .28 * wall;
    float cloud = smoothstep(.046, .36, vapor) * .83;
    color *= 1. - .24 * smoothstep(.005,.14,vapor);
    color = mix(color, vec3(.78,.86,.95) * (ambient + key * max(mu,0.)), cloud);
    color += reflected * (.72 + cloud);
    // A pressure wave opens the same irregular seams that divide the terrain.
    float width = force * (.006 + .009 * hot);
    color += force * (vec3(2.9,.65,.07) * (1. - smoothstep(width,width+.002,gap))
              + vec3(.97,.084,.005) * exp(-gap * 43.));
    color += vec3(.0015,.003,.009);
    color += airLight(mu) * (.076 * limb * limb + .82 * pow(limb, 7.));
    gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
  }
`;

// Distance from the planet center to the sight line gives a view-independent
// optical depth for the halo. Opaque terrain hides the rear face inside the disk.
const atmosphere = /* glsl */ `
  ${sunlight}
  uniform float assembly;
  void main() {
    vec3 ray = normalize(world - cameraPosition);
    vec3 tangent = cameraPosition - dot(cameraPosition,ray) * ray;
    float altitude = max(length(tangent) - 1., 0.);
    float facing = dot(normalize(tangent), sun);
    float flare = pow(max(0., facing), 24.);
    vec3 light = airLight(facing) * (.87 * exp(-altitude * 143.) + .048 * exp(-altitude * 33.));
    light += vec3(.31,.099,.02) * flare * exp(-altitude * 12.);
    gl_FragColor = vec4(light, smoothstep(.87,1.,assembly) * (1. - smoothstep(.19,.31,altitude)));
    #include <colorspace_fragment>
  }
`;

export function planet(THREE, scene) {
    let seed = 926;
    function random() {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    // Four independent channels in one 1 MiB volume. Mips filter subpixel terrain.
    const bytes = new Uint8Array(64 ** 3 * 4);
    for (let i = 0; i < bytes.length; i++) bytes[i] = random() * 256;
    const volume = new THREE.Data3DTexture(bytes, 64, 64, 64);
    volume.format = THREE.RGBAFormat;
    volume.wrapS = volume.wrapT = volume.wrapR = THREE.RepeatWrapping;
    volume.magFilter = THREE.LinearFilter;
    volume.minFilter = THREE.LinearMipmapLinearFilter;
    volume.generateMipmaps = true;
    volume.needsUpdate = true;

    const centers = Array.from({ length: 26 }, (_, i) => {
        const y = (i + 0.5) / 13 - 1;
        const r = Math.sqrt(1 - y * y);
        const angle = i * 2.399963 + 0.37;
        return new THREE.Vector3(r * Math.cos(angle), y, r * Math.sin(angle));
    });
    const wind = { value: 0 };
    const sphere = new THREE.SphereGeometry(1, 128, 80);
    const assembly = { value: 1 };
    const octaves = { value: 6 };
    const quakes = Array.from(
        { length: eventCount },
        () => new THREE.Vector4(0, 0, 0, 0)
    );
    const waves = quakes.map(() => new THREE.Vector4(0, 0, 0, 0));
    const ray = optic(THREE, scene);
    const globe = new THREE.Mesh(
        sphere,
        new THREE.ShaderMaterial({
            vertexShader: movingVertex,
            fragmentShader: ground,
            uniforms: {
                wind,
                assembly,
                octaves,
                ...ray.uniforms,
                quakes: { value: quakes },
                waves: { value: waves },
                volume: { value: volume },
                centers: { value: centers },
            },
        })
    );
    globe.material.defaultAttributeValues.launch = [0, 0, 1, 0];
    globe.material.defaultAttributeValues.depth = [0];
    scene.add(globe);
    const halo = new THREE.Mesh(
        sphere,
        new THREE.ShaderMaterial({
            vertexShader: sphereVertex,
            fragmentShader: atmosphere,
            uniforms: { assembly },
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        })
    );
    halo.scale.setScalar(1.32);
    scene.add(halo);

    const positions = [];
    for (let i = 0; i < 16000; i++) {
        const y = random() * 2 - 1;
        const r = Math.sqrt(1 - y * y);
        const angle = random() * Math.PI * 2;
        positions.push(r * Math.cos(angle), y, r * Math.sin(angle));
    }
    const stars = new THREE.BufferGeometry();
    stars.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
    );
    const sky = new THREE.Points(
        stars,
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
                density: {
                    value: Math.min(globalThis.devicePixelRatio || 1, 2),
                },
            },
            vertexShader: /* glsl */ `
      uniform float density;
      varying vec3 tint;
      void main() {
        vec3 dir = mat3(viewMatrix) * position;
        gl_Position = projectionMatrix * vec4(dir, 1.);
        gl_Position.z = gl_Position.w * .99999;
        float strength = pow(fract(position.y * 1537.), 9.);
        tint = mix(vec3(.55,.72,1.), vec3(1.,.81,.6), fract(position.x * 257.));
        tint *= .19 + strength * .75;
        gl_PointSize = density * (1.45 + strength * 2.8);
      }
    `,
            fragmentShader: /* glsl */ `
      varying vec3 tint;
      void main() {
        vec2 delta = gl_PointCoord - .5;
        gl_FragColor = vec4(tint, exp(-dot(delta, delta) * 20.));
      }
    `,
        })
    );
    sky.frustumCulled = false;
    scene.add(sky);
    const events = quakes.map((quake, i) =>
        disturbance(THREE, scene, centers, quake, waves[i], i)
    );
    let debris;
    return (seconds, progress = 1, activity = true, eye) => {
        wind.value = seconds * 0.0028;
        assembly.value = progress;
        octaves.value = activity || seconds === 0 ? 6 : 4;
        halo.visible = progress >= 0.87;
        if (progress < 1) {
            debris ??= fragments(THREE, scene, sphere, assembly, random);
            globe.geometry = debris.shell;
            globe.material.side = THREE.DoubleSide;
            debris.trails.visible = true;
        } else if (debris) {
            globe.geometry = sphere;
            globe.material.side = THREE.FrontSide;
            debris.trails.visible = false;
        }
        ray.update(seconds, activity && progress >= 1, eye);
        for (const update of events)
            update(seconds, activity && progress >= 1, eye);
    };
}

// Sample the terrain at its final coordinates throughout the approach.
const travel = /* glsl */ `
    uniform float assembly;
    attribute vec4 launch;
    float remaining() {
        return 1. - smoothstep(launch.w, launch.w+.46, assembly);
    }
    vec3 offset(float t) {
        return launch.xyz * t + vec3(-launch.y, launch.x, 0.) * (t * (1.-t) * .43);
    }
`;
const movingVertex = /* glsl */ `
    ${travel}
    attribute float depth;
    varying float crust;
    varying vec3 world;
    void main() {
        world = position;
        crust = depth;
        vec3 p = position;
        if (assembly < 1.) {
            float t = remaining();
            vec3 pivot = normalize(launch.xyz);
            vec3 axis = normalize(cross(pivot,vec3(.21,1.,0.)));
            vec3 v = position - pivot;
            float a = 2.8 * t;
            p = pivot + cos(a)*v + sin(a)*cross(axis,v)
              + (1.-cos(a))*dot(axis,v)*axis + offset(t);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
    }
`;

// Assign whole triangles to irregular plates. Only edges shared by different
// plates need a rock wall. Weld the UV seam and both poles before pairing edges.
function fragments(T, scene, sphere, assembly, random) {
    const points = [],
        moves = [],
        depths = [],
        streaks = [],
        paths = [];
    const pieces = Array.from({ length: 148 }, (_, i) => {
        const a = i * 2.399963;
        const y = (2 * (i + 0.5)) / 148 - 1,
            r = Math.sqrt(1 - y * y);
        const dir = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a));
        dir.x += 0.1 * (random() - 0.5);
        dir.normalize();
        const launch = [
            ...dir
                .clone()
                .multiplyScalar(0.75 + random() * 2.35)
                .toArray(),
            random() * 0.54,
        ];
        for (let j = 0; j < 8; j++) {
            const start = dir
                .clone()
                .add(
                    new T.Vector3(
                        random() - 0.5,
                        random() - 0.5,
                        random() - 0.5
                    ).multiplyScalar(0.25)
                );
            streaks.push(...start.toArray(), ...start.toArray());
            paths.push(...launch, ...launch);
        }
        return { dir, launch };
    });
    function vertex(p, piece, d = 0) {
        const r = 1 - 0.21 * d;
        points.push(p.x * r, p.y * r, p.z * r);
        moves.push(...piece.launch);
        depths.push(d);
    }
    function wall(a, b, piece) {
        vertex(a, piece);
        vertex(b, piece);
        vertex(a, piece, 1);
        vertex(a, piece, 1);
        vertex(b, piece);
        vertex(b, piece, 1);
    }
    const edges = new Map(),
        index = sphere.index.array;
    const vertices = Array.from(
        { length: sphere.attributes.position.count },
        (_, i) =>
            new T.Vector3().fromBufferAttribute(sphere.attributes.position, i)
    );
    const { widthSegments: w, heightSegments: h } = sphere.parameters;
    function id(i) {
        const row = Math.floor(i / (w + 1));
        return row * w + (row === 0 || row === h ? 0 : (i % (w + 1)) % w);
    }
    const center = new T.Vector3();
    for (let i = 0; i < index.length; i += 3) {
        const a = vertices[index[i]],
            b = vertices[index[i + 1]],
            c = vertices[index[i + 2]];
        center.copy(a).add(b).add(c);
        let best = -Infinity,
            piece;
        for (const candidate of pieces) {
            const score = center.dot(candidate.dir);
            if (score > best) {
                best = score;
                piece = candidate;
            }
        }
        vertex(a, piece);
        vertex(b, piece);
        vertex(c, piece);
        vertex(a, piece, 1);
        vertex(c, piece, 1);
        vertex(b, piece, 1);
        for (let j = 0; j < 3; j++) {
            const from = index[i + j],
                to = index[i + ((j + 1) % 3)];
            const u = id(from),
                v = id(to),
                key = Math.min(u, v) * vertices.length + Math.max(u, v);
            const other = edges.get(key);
            if (!other) edges.set(key, piece);
            else if (other !== piece) {
                wall(vertices[from], vertices[to], piece);
                wall(vertices[from], vertices[to], other);
            }
        }
    }
    function geometry(positions, motion) {
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
        g.setAttribute("launch", new T.Float32BufferAttribute(motion, 4));
        return g;
    }
    const shell = geometry(points, moves);
    shell.setAttribute("depth", new T.Float32BufferAttribute(depths, 1));
    const trails = new T.LineSegments(
        geometry(streaks, paths),
        new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            uniforms: { assembly },
            vertexShader: /* glsl */ `
            ${travel}
            varying float fade;
            void main(){
                float t=remaining();
                float endPoint=float(gl_VertexID % 2);
                float speed=sqrt(t*(1.-t));
                fade=(1.-endPoint)*speed*1.8;
                vec3 p=position+offset(t+endPoint*speed*.68);
                gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
            }`,
            fragmentShader: /* glsl */ `
            varying float fade;
            void main(){gl_FragColor=vec4(1.,.62,.29,fade);}
        `,
        })
    );
    scene.add(trails);
    return { shell, trails };
}

// Reuse each slot for a storm, a collapsing lens, a sky beam or an eruption.
// A tangent frame keeps sparks, shock waves and forked bolts anchored to one fault.
function disturbance(T, scene, centers, quake, wave, slot) {
    const group = new T.Group();
    scene.add(group);
    const age = { value: 0 },
        kind = { value: 0 };
    const additive = {
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
    };
    const particles = new T.BufferGeometry(),
        seeds = [];
    for (let i = 0; i < 245; i++)
        seeds.push(Math.random() * 6.283, Math.random(), Math.random());
    particles.setAttribute("position", new T.Float32BufferAttribute(seeds, 3));
    const plume = new T.Points(
        particles,
        new T.ShaderMaterial({
            ...additive,
            uniforms: { age, kind },
            vertexShader: /* glsl */ `
            const float blastScale = ${blastScale};
            uniform float age,kind;
            varying float brightness,ember;
            void main(){
                ember=step(62.,float(gl_VertexID));
                float delay=position.z*.16;
                float chain=mod(float(gl_VertexID),4.);
                if(kind==3.) delay+=chain*.105;
                float t=clamp((age-delay)*(kind==3.?1.94:1.3),0.,1.);
                vec2 dir=vec2(cos(position.x),sin(position.x));
                float speed=.27+.8*position.y;
                vec2 lateral=dir*(.32+.27*ember)*speed*t;
                float h=t*(.96-.87*t)*(.5+position.z)*(.7+ember*.62);
                if(kind==1.) h*=.28;
                if(kind==2.) {
                    lateral=dir*speed*.49*(1.-smoothstep(0.,.67,t));
                    h=.19*speed*sin(4.68*t)*(1.-smoothstep(.38,.66,t));
                }
                if(kind==3.) {
                    float u=chain-.85;
                    lateral=lateral*.53+vec2(.17*u,.053*u*u);
                }
                lateral *= blastScale;
                vec3 p=vec3(lateral,blastScale*(h+.012)-.5*dot(lateral,lateral));
                vec4 mv=modelViewMatrix*vec4(p,1.);
                gl_Position=projectionMatrix*mv;
                float diameter=mix(.24+t*.33,.019,ember);
                gl_PointSize=max(1.,blastScale*min(120.,diameter * projectionMatrix[1][1]*260./max(.1,-mv.z)));
                brightness=smoothstep(0.,.09,t)*(1.-smoothstep(.24,1.,t))*mix(.18,1.,ember);
                if(kind==2.) brightness*=1.-smoothstep(.62,.73,t);
            }
        `,
            fragmentShader: /* glsl */ `
            uniform float kind;
            varying float brightness,ember;
            void main(){
                vec2 p=gl_PointCoord-.5;
                float glow=max(0.,1.-4.*dot(p,p));
                vec3 hue=kind==2.?vec3(.63,.26,1.):vec3(.19,.65,1.);
                if(kind==0.||kind==3.) hue=vec3(1.,.31,.045);
                gl_FragColor=vec4(mix(hue,vec3(1.,.95,.75),.6*ember),brightness*glow*glow);
            }
        `,
        })
    );
    plume.frustumCulled = false;
    const ring = new T.Mesh(
        new T.RingGeometry(0.966, 1, 80),
        new T.MeshBasicMaterial({ ...additive, side: T.DoubleSide })
    );
    const bolts = new T.LineSegments(
        new T.BufferGeometry(),
        new T.LineBasicMaterial({ ...additive, vertexColors: true })
    );
    // A thin tapered column with a white core, viewed from either side.
    const beam = new T.Mesh(
        new T.CylinderGeometry(0.025, 0.102, 1.48, 12, 1, true),
        new T.ShaderMaterial({
            ...additive,
            uniforms: { age },
            vertexShader: `
                varying float height, facing;
                void main(){
                    vec4 mv=modelViewMatrix*vec4(position,1.);
                    height=uv.y;
                    facing=dot(normalMatrix*normal,normalize(-mv.xyz));
                    gl_Position=projectionMatrix*mv;
                }`,
            fragmentShader: `
                uniform float age;
                varying float height, facing;
                void main(){
                    float core=pow(clamp(facing,0.,1.),32.);
                    float fade=smoothstep(0.,.08,age)*(1.-smoothstep(.19,.49,age));
                    float surge=1.-smoothstep(0.,.22,abs(height-age*3.2));
                    gl_FragColor=vec4(mix(vec3(.13,.58,1.),vec3(1.),core),
                        fade*(1.-height*height)*(.18*max(facing,0.)+.4*surge+core));
                }`,
        })
    );
    beam.rotation.x = Math.PI / 2;
    beam.scale.setScalar(blastScale);
    beam.position.z = 0.74 * blastScale;
    group.add(ring, bolts, plume, beam);
    // Seven leaders, each splitting into three forks with two fine tendrils.
    // Reuse a single draw and fade thinner channels towards their tips.
    const leaders = 7,
        steps = [24, 10, 5];
    const vertices = 2 * leaders * (steps[0] + 3 * (steps[1] + 2 * steps[2]));
    function channel(name) {
        const attr = new T.BufferAttribute(
            new Float32Array(vertices * 3),
            3
        ).setUsage(T.DynamicDrawUsage);
        bolts.geometry.setAttribute(name, attr);
        return attr;
    }
    const strike = channel("position"),
        glow = channel("color");
    bolts.frustumCulled = false;
    function fork() {
        let cursor = 0;
        function point(x, y, energy) {
            strike.setXYZ(cursor, x, y, Math.sqrt(1 - x * x - y * y) - 0.982);
            glow.setXYZ(cursor++, energy * 0.58, energy * 0.83, energy);
        }
        function branch(x, y, heading, length, depth) {
            const count = steps[depth];
            let angle = heading;
            const power = 1.3 * 0.55 ** depth;
            for (let i = 0; i < count; i++) {
                const energy = power * (1 - (0.79 * i) / count);
                point(x, y, energy);
                angle +=
                    (heading - angle) * 0.42 + (Math.random() - 0.5) * 1.02;
                const step = angle + (Math.random() - 0.5) * 1.7;
                x += Math.cos(step) * length;
                y += Math.sin(step) * length;
                point(x, y, energy);
                if (
                    (depth === 0 && i % 7 === 4) ||
                    (depth === 1 && i % 5 === 2)
                ) {
                    const split =
                        (0.57 + 0.67 * Math.random()) *
                        (Math.random() < 0.5 ? -1 : 1);
                    branch(x, y, angle + split, length * 0.65, depth + 1);
                }
            }
        }
        for (let i = 0; i < leaders; i++)
            branch(
                0,
                0,
                (i * 2 * Math.PI) / leaders + Math.random() * 0.6,
                0.014 + Math.random() * 0.009,
                0
            );
        strike.needsUpdate = glow.needsUpdate = true;
    }
    const axis = new T.Vector3(0, 0, 1);
    const eruption = 0,
        storm = 1,
        implosion = 2,
        chain = 3,
        column = 4;
    const kinds = [eruption, column, storm, implosion, chain];
    const colors = [0xffb857, 0x6bcaff, 0xc58aff];
    let next = 0,
        start = 0,
        duration = 1,
        beat = -1,
        count = 0;
    let waveDuration = 1;
    function schedule(seconds, eye) {
        const longitude = slot * 2.39996 + (Math.random() - 0.5) * 1.3;
        const target = new T.Vector3().setFromSphericalCoords(
            1,
            Math.PI / 2 + Math.random() * 1.8 - 0.9,
            longitude
        );
        // Spread three faults across the visible hemisphere.
        if (slot % 3 === 0)
            target
                .setFromSphericalCoords(
                    1,
                    Math.PI / 2 + (Math.random() - 0.5) * 1.65,
                    (slot / 3 - 1) * 0.69 + (Math.random() - 0.5) * 0.36
                )
                .applyQuaternion(
                    new T.Quaternion().setFromUnitVectors(
                        axis,
                        eye ? eye.clone().normalize() : axis
                    )
                );
        const [a, b] = [...centers].sort(
            (a, b) => target.dot(b) - target.dot(a)
        );
        group.position
            .copy(a)
            .add(b)
            .normalize()
            .lerp(target, 0.18)
            .normalize();
        group.quaternion.setFromUnitVectors(axis, group.position);
        quake.set(group.position.x, group.position.y, group.position.z, 0);
        kind.value = kinds[(count + slot * 2) % kinds.length];
        wave.w =
            kind.value === implosion
                ? 2
                : kind.value === column || kind.value === storm
                ? 1
                : 0;
        ring.material.color.setHex(colors[wave.w]);
        duration = 2.7 + Math.random() * 0.9;
        start = seconds + (count === 0 ? slot * 0.38 : 0);
        waveDuration =
            duration *
            ([eruption, chain, column].includes(kind.value)
                ? waveDurationFactor
                : 1);
        next = start + waveDuration + 0.35 + Math.random() * 1.35;
        beat = -1;
        count++;
    }
    return (seconds, active, eye) => {
        if (active && seconds >= next) schedule(seconds, eye);
        // Keep ignition and debris on their original clock. Only the pressure
        // front and its wake linger after the sparks burn out.
        const t = (seconds - start) / waveDuration;
        const ignition = Math.min(1, (seconds - start) / duration);
        group.visible = active && t >= 0 && t < 1;
        quake.w = wave.y = 0;
        if (!group.visible) return;
        age.value = ignition;
        plume.visible = ignition < 1;
        const lens = kind.value === implosion;
        const pulse = Math.sin(t * Math.PI);
        const collapse = Math.min(1, t / 0.58);
        const radius = lens
            ? 0.47 * (1 - collapse ** 2) + 0.04
            : 0.46 * (1 - (1 - Math.min(t * 1.6, 1)) ** 3);
        const flash = lens ? Math.exp(-Math.abs(t - 0.58) * 16) : (1 - t) ** 2;
        const strength =
            Math.min(1, ignition * 9) *
            (1 - T.MathUtils.smoothstep(t, 0.49, 1));
        wave.set(radius, strength, flash, wave.w);
        quake.w = lens
            ? flash
            : pulse * (kind.value === eruption ? 1.32 : 0.26);
        const worldRadius = radius * blastScale;
        ring.scale.setScalar(worldRadius);
        ring.position.z =
            Math.sqrt(1 - worldRadius ** 2) - 1 + 0.018 * blastScale;
        ring.material.opacity = lens ? strength * (0.48 + flash) : flash * 0.83;
        beam.visible = kind.value === column && ignition < 0.49;
        bolts.visible = kind.value === storm || (lens && flash > 0.25);
        if (bolts.visible) {
            const step = Math.floor(t * 9);
            if (step !== beat) {
                fork();
                beat = step;
            }
            bolts.material.opacity = lens
                ? flash
                : pulse * (0.68 + 0.32 * Math.sin(t * 22));
        }
    };
}
