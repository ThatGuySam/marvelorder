import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { backdrop } from "./backdrop.js";
import { flashUniforms } from "./plasma.js";

test("reuse only stationary terrain and refresh its color, depth and pose together", () => {
    const scene = new T.Scene(),
        camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
    const globe = new T.Group(),
        effects = new T.Group();
    scene.add(globe, effects);
    camera.position.z = 4;
    camera.updateMatrixWorld();
    const lights = flashUniforms(T);
    const hot = lights.radiance.value;
    hot[0].setRGB(1, 0.25, 0.1);
    const size = new T.Vector2(780, 1688);
    const calls = [];
    let target = null;
    const canvas = new EventTarget();
    const renderer = {
        domElement: canvas,
        getDrawingBufferSize: (out) => out.copy(size),
        setRenderTarget: (t) => {
            target = t;
        },
        render() {
            if (target) {
                assert.ok(target.depthTexture);
                assert.ok(globe.visible && !effects.visible);
                assert.ok(
                    lights.radiance.value.every((color) => color.getHex() === 0)
                );
                calls.push("save");
            } else {
                assert.ok(effects.visible);
                assert.equal(lights.radiance.value, hot);
                calls.push(globe.visible ? "direct" : "reuse");
            }
        },
    };
    const draw = backdrop(renderer, scene, camera, globe, effects, lights);
    const screen = scene.children.at(-1);
    function frame(active, moving, changed, ...expected) {
        draw(active, moving, changed);
        assert.ok(globe.visible && effects.visible && !screen.visible);
        assert.equal(target, null);
        assert.deepEqual(calls.splice(0), expected);
    }
    frame(false, false, true, "direct");
    frame(true, true, true, "direct");
    frame(true, false, false, "save", "reuse");
    const { backdropColor, backdropDepth, inverseView } =
        screen.material.uniforms;
    const depth = backdropDepth.value;
    const pose = inverseView.value.clone();
    frame(true, false, false, "reuse");
    globe.rotation.y = 0.3;
    globe.updateMatrixWorld();
    frame(true, false, true, "save", "reuse");
    assert.ok(!pose.equals(inverseView.value));
    assert.equal(depth, backdropDepth.value);
    canvas.dispatchEvent(new Event("webglcontextrestored"));
    assert.equal(backdropColor.value, null);
    assert.equal(backdropDepth.value, null);
    frame(true, false, false, "save", "reuse");
    assert.notEqual(depth, backdropDepth.value);
    size.set(412, 919);
    frame(true, false, false, "save", "reuse");
    assert.equal(backdropDepth.value.image.width, 412);
    frame(false, false, false, "direct");
    assert.equal(backdropDepth.value, null);
    size.set(3840, 2160);
    frame(true, false, false, "direct");
    assert.equal(backdropDepth.value, null);
});
