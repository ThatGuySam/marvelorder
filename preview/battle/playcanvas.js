import {
    Application,
    Color,
    CULLFACE_NONE,
    Entity,
    FOG_EXP2,
    Mesh,
    MeshInstance,
    SEMANTIC_POSITION,
    ShaderMaterial,
    StandardMaterial,
    Vec3,
} from "playcanvas";

export async function create(canvas, payload) {
    const app = new Application(canvas, {
        graphicsDeviceOptions: { antialias: true, preserveDrawingBuffer: true },
    });
    const device = app.graphicsDevice;
    const scene = app.scene;
    scene.fog.type = FOG_EXP2;
    scene.fog.density = 0.009;
    scene.fog.color = new Color().fromString("#ffbd80");
    scene.ambientLight = new Color(0.61, 0.6, 0.69);

    function add(name, component, options) {
        const node = new Entity(name, app);
        node.addComponent(component, options);
        app.root.addChild(node);
        return node;
    }

    const camera = add("view", "camera", { nearClip: 0.05, farClip: 400 });
    const sun = add("sun", "light", {
        type: "directional",
        color: new Color(1, 0.86, 0.7),
        intensity: 1.15,
    });
    sun.setEulerAngles(-56, 42, 0);

    const materials = [];
    const instances = [];
    for (const {
        positions,
        normals,
        indices,
        colors,
        color,
        emissive,
    } of payload) {
        const mesh = new Mesh(device);
        mesh.setPositions(positions);
        mesh.setNormals(normals);
        mesh.setIndices(indices);
        if (colors) mesh.setColors(colors);
        mesh.update();
        const material = new StandardMaterial();
        material.diffuse = new Color(...color).gamma();
        material.diffuseMapVertexColor = !!colors;
        material.emissive = new Color(...emissive).gamma();
        material.gloss = 0.08;
        material.cull = CULLFACE_NONE;
        material.update();
        materials.push(material);
        instances.push(new MeshInstance(mesh, material));
    }
    const terrain = add("terrain", "render", { meshInstances: instances });

    const sunset = new ShaderMaterial({
        uniqueName: "sunset",
        attributes: { position: SEMANTIC_POSITION },
        vertexGLSL: `
      attribute vec3 position;
      uniform mat4 matrix_model;
      uniform mat4 matrix_viewProjection;
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = matrix_viewProjection * matrix_model * vec4(position, 1.);
      }`,
        fragmentGLSL: `
      precision highp float;
      varying vec3 direction;
      void main() {
        vec3 d = normalize(direction);
        vec3 c = mix(vec3(1., .741, .502), vec3(.714, .384, .408), smoothstep(0., .32, d.y));
        c = mix(c, vec3(.196, .157, .282), smoothstep(.21, .82, d.y));
        float s = max(0., dot(d, normalize(vec3(-.65, .21, -.73))));
        c += vec3(.42, .32, .16) * pow(s, 16.);
        gl_FragColor = vec4(mix(c, vec3(1., .98, .84), smoothstep(.9986, .9988, s)), 1.);
      }`,
    });
    sunset.cull = CULLFACE_NONE;
    materials.push(sunset);
    const sky = add("sky", "render", { type: "sphere", material: sunset });
    sky.setLocalScale(700, 700, 700);

    return {
        draw(eye, target, fov) {
            const scale = Math.min(window.devicePixelRatio, 1.5);
            const width = Math.max(1, Math.round(canvas.clientWidth * scale));
            const height = Math.max(1, Math.round(canvas.clientHeight * scale));
            if (canvas.width !== width || canvas.height !== height)
                device.setResolution(width, height);
            camera.setPosition(...eye);
            camera.lookAt(new Vec3(...target));
            camera.camera.fov = fov;
            sky.setPosition(...eye);
            app.render();
        },
        dispose() {
            sky.destroy();
            terrain.destroy();
            for (const material of materials) material.destroy();
            app.destroy();
        },
    };
}
