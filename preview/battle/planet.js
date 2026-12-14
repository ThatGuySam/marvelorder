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

const ground = /* glsl */ `
  ${sunlight}
  uniform highp sampler3D volume;
  uniform vec3 centers[26];
  uniform float wind;

  vec4 field(vec3 p) {
    return texture(volume, p / 64.) - .5;
  }

  void main() {
    vec3 n = normalize(world);
    vec3 eye = normalize(cameraPosition - world);
    float mu = dot(n, sun);
    float limb = 1. - clamp(dot(n, eye), 0., 1.);
    float day = smoothstep(-.18, .27, mu);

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
    for (int j = 0; j < 9; j++) {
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
    air.xz = mat2(cos(wind), -sin(wind), sin(wind), cos(wind)) * air.xz;
    vec3 flow = field(air * 3.6 + 12.).rgb;
    vec3 q = (air + .22 * flow + .065 * field(air * 13.).rgb) * vec3(6., 13., 6.);
    float vapor = 0.;
    weight = .66;
    for (int j = 0; j < 7; j++) {
      vapor += weight * field(q).a;
      q = q.zxy * 2.14 + 3.7;
      weight *= .68;
    }
    float cloud = smoothstep(.046, .36, vapor) * .83;
    color *= 1. - .24 * smoothstep(.005,.14,vapor);
    color = mix(color, vec3(.78,.86,.95) * (ambient + key * max(mu,0.)), cloud);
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
  void main() {
    vec3 ray = normalize(world - cameraPosition);
    vec3 tangent = cameraPosition - dot(cameraPosition,ray) * ray;
    float altitude = max(length(tangent) - 1., 0.);
    float facing = dot(normalize(tangent), sun);
    float flare = pow(max(0., facing), 24.);
    vec3 light = airLight(facing) * (.87 * exp(-altitude * 143.) + .048 * exp(-altitude * 33.));
    light += vec3(.31,.099,.02) * flare * exp(-altitude * 12.);
    gl_FragColor = vec4(light, 1. - smoothstep(.19,.31,altitude));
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
    scene.add(
        new THREE.Mesh(
            sphere,
            new THREE.ShaderMaterial({
                vertexShader: sphereVertex,
                fragmentShader: ground,
                uniforms: {
                    wind,
                    volume: { value: volume },
                    centers: { value: centers },
                },
            })
        )
    );
    const halo = new THREE.Mesh(
        sphere,
        new THREE.ShaderMaterial({
            vertexShader: sphereVertex,
            fragmentShader: atmosphere,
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
    return (seconds) => {
        wind.value = seconds * 0.0028;
    };
}
