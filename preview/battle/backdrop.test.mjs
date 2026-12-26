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
    lights.firelight.value.w = 0.47;
    const size = new T.Vector2(780, 1688);
    const calls = [];
    let target = null,
        alpha = 1;
    const canvas = new EventTarget();
    const renderer = {
        domElement: canvas,
        capabilities: { maxTextureSize: 4096 },
        getClearAlpha: () => alpha,
        setClearAlpha: (value) => {
            alpha = value;
        },
        getDrawingBufferSize: (out) => out.copy(size),
        setRenderTarget: (t) => {
            target = t;
        },
        render() {
            if (target && lights.smokePass.value === 1) {
                assert.equal(alpha, 0);
                assert.equal(target.depthBuffer, false);
                assert.ok(target.width * target.height <= 1048576);
                assert.ok(!globe.visible && effects.visible && !screen.visible);
                assert.equal(lights.rockDepth.value.image.width, size.x);
                assert.equal(lights.smokeTexel.value.x, 1 / target.width);
                assert.equal(lights.smokeTexel.value.y, 1 / target.height);
                calls.push("smoke");
            } else if (target) {
                assert.ok(target.depthTexture);
                assert.ok(globe.visible && !effects.visible);
                assert.ok(
                    lights.radiance.value.every((color) => color.getHex() === 0)
                );
                assert.equal(lights.firelight.value.w, 0);
                calls.push("save");
            } else {
                assert.ok(effects.visible);
                assert.equal(lights.radiance.value, hot);
                assert.equal(lights.firelight.value.w, 0.47);
                assert.equal(alpha, 1);
                if (lights.smokePass.value === 2) {
                    assert.ok(
                        screen.visible && screen.material.uniforms.smoke.value
                    );
                    calls.push("composite");
                } else calls.push(globe.visible ? "direct" : "reuse");
            }
        },
    };
    const draw = backdrop(renderer, scene, camera, globe, effects, lights);
    const screen = scene.children.at(-1);
    function frame(active, moving, changed, ...expected) {
        draw(active, moving, changed);
        assert.ok(globe.visible && effects.visible && !screen.visible);
        assert.equal(target, null);
        assert.equal(lights.smokePass.value, 0);
        assert.deepEqual(calls.splice(0), expected);
    }
    // A single surge can use cached depth at orbital zoom, even on
    // a drag. End the pulse without retaining the offscreen textures.
    assert.equal(draw(false, false, true, null, 0.2), true);
    assert.deepEqual(calls.splice(0), ["save", "reuse"]);
    assert.equal(draw(false, false, false, null, 0.4), true);
    assert.deepEqual(calls.splice(0), ["reuse"]);
    assert.equal(draw(false, true, true, null, 0.6), true);
    assert.deepEqual(calls.splice(0), ["save", "reuse"]);
    assert.equal(screen.material.uniforms.surge.value, 0.6);
    frame(false, false, false, "direct");
    assert.equal(screen.material.uniforms.surge.value, 0);
    assert.equal(screen.material.uniforms.backdropDepth.value, null);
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
    size.set(4250, 1200);
    frame(true, false, false, "direct");
    size.set(3840, 2160);
    frame(true, false, false, "save", "reuse");
    frame(true, false, false, "reuse");
    assert.equal(backdropDepth.value.image.width, 3840);
    assert.equal(backdropDepth.value.image.height, 2160);
    lights.wave.value[0].x = 0.12;
    frame(true, false, false, "smoke", "composite");
    lights.wave.value[0].x = 0;
    frame(true, false, false, "reuse");
    size.set(4096, 2160);
    frame(true, false, false, "direct");
    assert.equal(draw(false, false, false, null, 0.3), false);
    assert.deepEqual(calls.splice(0), ["direct"]);
    assert.equal(screen.material.uniforms.smoke.value, null);
    assert.equal(backdropDepth.value, null);
});

test("prepare the opening for the device's actual render targets and leave the screen bound", async () => {
    const scene = new T.Scene(),
        camera = new T.OrthographicCamera();
    const globe = new T.Group(),
        effects = new T.Group();
    scene.add(globe, effects);
    const lights = flashUniforms(T);
    for (const [w, h, cached, smoke] of [
        [390, 844, true, false],
        [2880, 1800, true, true],
        [4500, 1400, false, false],
        [4096, 2160, false, false],
    ]) {
        const programs = [];
        let target = null;
        const renderer = {
            domElement: new EventTarget(),
            capabilities: { maxTextureSize: 4096 },
            getDrawingBufferSize: (out) => out.set(w, h),
            setRenderTarget(next) {
                target = next;
            },
            async compileAsync(object, view, world) {
                assert.equal(view, camera);
                assert.equal(world, scene);
                if (target)
                    assert.deepEqual([target.width, target.height], [w, h]);
                const name =
                    object === globe
                        ? "ground"
                        : object === effects
                        ? "effect"
                        : "composite";
                programs.push(name + (target ? " texture" : " screen"));
            },
        };
        const draw = backdrop(renderer, scene, camera, globe, effects, lights);
        assert.equal(programs.length, 0);
        await draw.prepare();
        assert.equal(target, null);
        assert.ok(
            programs.includes(cached ? "ground texture" : "ground screen")
        );
        assert.ok(programs.includes("effect screen"));
        assert.equal(programs.includes("effect texture"), smoke);
        assert.equal(programs.includes("composite screen"), cached);
    }
});

test("a late map covers every row and a pose change cancels the partial refresh", () => {
    const scene = new T.Scene(),
        camera = new T.OrthographicCamera();
    const globe = new T.Group(),
        effects = new T.Group();
    scene.add(globe, effects);
    const lights = flashUniforms(T);
    lights.refinement = { value: 0 };
    lights.fine = { value: new T.Texture() };
    lights.detailBand = { value: new T.Vector2() };
    let current,
        depth,
        uploads = 0;
    const updates = [];
    const renderer = {
        domElement: new EventTarget(),
        capabilities: { maxTextureSize: 4096 },
        getDrawingBufferSize: (size) => size.set(779, 1529),
        setRenderTarget(target) {
            current = target;
        },
        initTexture(texture) {
            assert.equal(texture, lights.fine.value);
            uploads++;
        },
        render() {
            if (!current) return;
            depth ??= current.depthTexture;
            assert.equal(current.depthTexture, depth);
            updates.push(
                current.scissorTest ? current.scissor.toArray() : "full"
            );
        },
    };
    const draw = backdrop(renderer, scene, camera, globe, effects, lights);
    function step(progress, changed = false) {
        lights.refinement.value = progress;
        draw(true, false, changed, null, 0, true);
        assert.equal(current, null);
        assert.equal(lights.refinement.value, progress);
        assert.equal(lights.detailBand.value.lengthSq(), 0);
    }
    draw(true, false, true);
    step(0);
    assert.equal(uploads, 1);
    assert.deepEqual(updates.splice(0), ["full"]);
    for (const t of [0.06, 0.175, 0.61, 0.93, 0.992, 1]) step(t);
    let end = 0;
    for (const [x, y, w, h] of updates.splice(0)) {
        assert.equal(x, 0);
        assert.equal(w, 779);
        assert.equal(y % 2, 0);
        assert.ok(y <= end && h > 0 && y + h >= end);
        end = y + h;
    }
    assert.equal(end, 1529);
    step(0);
    step(0.2);
    assert.equal(updates.length, 1);
    assert.notEqual(updates.pop(), "full");
    step(0.5, true);
    step(1);
    assert.deepEqual(updates, ["full", "full"]);
});
