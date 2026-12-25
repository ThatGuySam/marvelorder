import assert from "node:assert/strict";
import test from "node:test";
import { reframe } from "./framing.js";
import { createEvents } from "./events.js";
import { flashUniforms } from "./plasma.js";
import * as T from "three";

test("zoom and moving pinch midpoint retain the same off-center terrain", () => {
    const from = { x: 137, y: -52 };
    const to = { x: 105, y: -36 };
    let focus = reframe({ x: 0, y: 0 }, 180, 900, 5, from);
    focus = reframe(focus, 900, 1440, 8, from, to);
    for (const k of ["x", "y"]) {
        assert.ok(Math.abs((from[k] / 180 - focus[k]) * 1440 - to[k]) < 1e-8);
    }
    const centered = reframe(focus, 1440, 180, 1, to);
    assert.equal(Math.hypot(centered.x, centered.y), 0);
});

test("zoom stays on the disc and local events follow an offset camera", () => {
    const focus = reframe({ x: 0, y: 0 }, 180, 2160, 12, { x: 890, y: -700 });
    assert.ok(Math.hypot(focus.x, focus.y) <= 0.90001);
    const lights = flashUniforms(T);
    const group = new T.Group();
    group.rotation.set(0.4, -1.3, 0);
    const fire = createEvents(group, lights, () => 0.46);
    const view = new T.OrthographicCamera(
        focus.x - 0.09,
        focus.x + 0.09,
        focus.y + 0.19,
        focus.y - 0.19,
        0.01,
        12
    );
    const contact = new T.Vector3(focus.x + 0.071, focus.y + 0.144, 0.486);
    fire(0.1, 12, true, 4, view, () => [contact]);
    const center = new T.Vector3()
        .copy(lights.flash.value[0])
        .applyQuaternion(group.quaternion);
    assert.ok(center.distanceTo(contact) < 0.0033);
    assert.ok(Math.hypot(center.x - focus.x, center.y - focus.y) > 0.15);
    fire.dispose();
});
