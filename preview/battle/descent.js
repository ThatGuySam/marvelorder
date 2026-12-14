import * as T from "three";

// Keep both scales in the same gesture. Render a lower-resolution globe only
// inside the atmospheric overlap, never a second full-size surface scene.
export function crossing(renderer, space) {
    const target = new T.WebGLRenderTarget(1, 1);
    const overlay = new T.Scene(),
        camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const film = new T.MeshBasicMaterial({
        map: target.texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
    });
    overlay.add(new T.Mesh(new T.PlaneGeometry(2, 2), film));
    return (eye, alpha) => {
        const size = renderer.getDrawingBufferSize(new T.Vector2());
        const ratio = Math.min(1, 720 / Math.max(size.x, size.y));
        target.setSize(Math.round(size.x * ratio), Math.round(size.y * ratio));
        renderer.setRenderTarget(target);
        renderer.render(space, eye);
        renderer.setRenderTarget(null);
        film.opacity = alpha;
        renderer.autoClear = false;
        renderer.render(overlay, camera);
        renderer.autoClear = true;
    };
}

export function nearest(pins, camera, x, y) {
    const picker = new T.Raycaster();
    picker.setFromCamera(
        new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
        camera
    );
    const point =
        picker.ray.intersectSphere(
            new T.Sphere(new T.Vector3(), 1.02),
            new T.Vector3()
        ) || camera.position;
    let best = -Infinity,
        index = 0;
    pins.forEach(({ point: p }, i) => {
        const score = p.dot(point);
        if (score > best) {
            best = score;
            index = i;
        }
    });
    return index;
}
