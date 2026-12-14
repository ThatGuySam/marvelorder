import {
    Color3,
    DirectionalLight,
    Engine,
    FreeCamera,
    HemisphericLight,
    Mesh,
    MeshBuilder,
    PBRMaterial,
    Scene,
    ShaderMaterial,
    Vector3,
    VertexData,
} from "babylonjs";

export async function create(canvas, payload) {
    const engine = new Engine(canvas, true, { preserveDrawingBuffer: true });
    const scene = new Scene(engine);
    scene.useRightHandedSystem = true;
    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.009;
    scene.fogColor = Color3.FromHexString("#ffbd80").toLinearSpace();
    const camera = new FreeCamera("view", new Vector3(0, 1, 5), scene);
    camera.minZ = 0.05;
    camera.maxZ = 400;
    const fill = new HemisphericLight("fill", Vector3.Up(), scene);
    fill.diffuse = new Color3(0.82, 0.84, 1);
    fill.groundColor = new Color3(0.45, 0.27, 0.32);
    fill.intensity = 1.35;
    const sun = new DirectionalLight(
        "sun",
        new Vector3(0.65, -0.65, 0.73).normalize(),
        scene
    );
    sun.diffuse = new Color3(1, 0.72, 0.46);
    sun.intensity = 3.2;

    for (const {
        positions,
        normals,
        indices,
        colors,
        color,
        emissive,
    } of payload) {
        const mesh = new Mesh("terrain", scene);
        const data = new VertexData();
        Object.assign(data, { positions, normals, indices });
        if (colors) data.colors = colors;
        data.applyToMesh(mesh);
        mesh.freezeWorldMatrix();
        const material = new PBRMaterial("surface", scene);
        material.albedoColor = new Color3(...color);
        material.emissiveColor = new Color3(...emissive);
        material.roughness = 0.92;
        material.metallic = 0;
        material.backFaceCulling = false;
        mesh.material = material;
    }

    const sky = MeshBuilder.CreateSphere(
        "sky",
        { diameter: 700, segments: 24 },
        scene
    );
    sky.applyFog = false;
    sky.material = new ShaderMaterial(
        "sunset",
        scene,
        {
            vertexSource: `
      attribute vec3 position;
      uniform mat4 worldViewProjection;
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = worldViewProjection * vec4(position, 1.);
      }`,
            fragmentSource: `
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
        },
        { attributes: ["position"], uniforms: ["worldViewProjection"] }
    );
    sky.material.backFaceCulling = false;
    await scene.whenReadyAsync();
    return {
        draw(eye, target, fov) {
            const scale = Math.min(window.devicePixelRatio, 1.5);
            engine.setSize(
                Math.max(1, Math.round(canvas.clientWidth * scale)),
                Math.max(1, Math.round(canvas.clientHeight * scale))
            );
            camera.position.set(...eye);
            camera.setTarget(new Vector3(...target));
            camera.fov = (fov * Math.PI) / 180;
            sky.position.copyFrom(camera.position);
            scene.render();
        },
        dispose() {
            engine.dispose();
        },
    };
}
