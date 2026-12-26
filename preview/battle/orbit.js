import { createEvents, phoenix } from "./events.js";
import * as T from "three";
import { surface } from "./surface.js";
import { points } from "./atlas.js";
import { poses, reframe } from "./framing.js";
import { loadTerrainDetail, refinement } from "./refinement.js";
import { backdrop } from "./backdrop.js";
const $ = (s) => document.querySelector(s),
    stage = $("#stage"),
    dialog = $("dialog");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const initial = new URLSearchParams(location.search);
const opening = location.hash ? null : initial.get("view");
const lights = opening === "lights";
const tabletop = opening === "tabletop";
const core = opening === "core";
const showcase =
    opening === "phoenix" ? phoenix : opening === "impact" ? 4 : -1;
const impact = showcase >= 0;
const ivory = opening === "ivory";
const metal = opening === "metal";
const preview = lights || tabletop || core || impact || ivory || metal;
const finishes = ["gold", "color", "metal"];
const clamp = T.MathUtils.clamp,
    rad = Math.PI / 180;
let previous = 0,
    zoom = impact ? 7.4 : lights ? 4 : core ? 2.72 : 1,
    [yaw, pitch, roll] = (
        Object.hasOwn(poses, opening) ? poses[opening] : [0, 0, 0]
    ).map((v) => v * rad),
    target = null,
    color = 0,
    selected,
    visible = true,
    radius,
    cy,
    focus = impact
        ? { x: 0.675, y: -0.04 }
        : lights
        ? { x: 0.733, y: -0.022 }
        : { x: 0, y: 0 },
    dirty = true;
if (core) {
    // Look under the upper ledge into the hollow. Rotating the target too
    // keeps the inside of the opening in frame on a narrow display.
    const center = new T.Vector3(-0.18, 0.17, 0.78).applyEuler(
        new T.Euler(pitch, yaw, roll, "ZXY")
    );
    focus = { x: center.x, y: center.y };
}
const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
camera.position.z = 4;
const group = new T.Group();
scene.add(group);
const uniforms = { mode: { value: 0 } };
const canvas = document.createElement("canvas");
stage.append(canvas);
const pins = points.map((p) => {
    const el = document.createElement("button");
    el.className = "pin" + (p.group === "Doomsday" ? " film" : "");
    el.ariaLabel = p.name;
    el.onclick = () => pick(p);
    $("#pins").append(el);
    return {
        p,
        el,
        pos: new T.Vector3().setFromSphericalCoords(
            1,
            Math.PI / 2 - p.lat * rad,
            p.lon * rad
        ),
    };
});
// A shared opening replays the same shot until the viewer leaves its pose.
let sharedView = preview ? opening : null;
function leaveView() {
    if (!sharedView) return;
    sharedView = null;
    updateLink();
}
function viewLink(embed) {
    const params = new URLSearchParams();
    if (sharedView) params.set("view", sharedView);
    params.set("finish", finishes[color]);
    if (!visible || sharedView) params.set("pins", visible ? "1" : "0");
    if (embed) params.set("embed", "1");
    return "?" + params + location.hash;
}
function updateLink() {
    if (!initial.has("embed")) return;
    const link = $("header a");
    link.href = location.origin + location.pathname + viewLink(false);
    link.target = "_blank";
    link.rel = "noopener";
}
function pick(p) {
    dialog.close();
    sharedView = null;
    selected = p;
    dirty = true;
    $("#detail").hidden = !p;
    history.replaceState(
        null,
        "",
        location.pathname + location.search + (p ? "#" + p.id : "")
    );
    updateLink();
    if (!p) return;
    target = [-p.lon * rad, p.lat * rad];
    $("#era").textContent = p.group + " · Fan estimate";
    $("aside h2").textContent = p.name;
    $("aside p").textContent = p.text;
    $("aside a").href = p.url;
}
$("#count").textContent = points.length;
function list() {
    const query = $("input").value.toLowerCase();
    const rows = $("#rows");
    rows.replaceChildren();
    for (const p of points.filter((p) =>
        (p.name + " " + p.group).toLowerCase().includes(query)
    )) {
        const b = document.createElement("button");
        b.textContent = p.name;
        const s = document.createElement("small");
        s.textContent = p.group;
        b.append(s);
        b.onclick = () => pick(p);
        rows.append(b);
    }
    if (!rows.children.length) rows.textContent = "No matching locations";
}
$("input").oninput = list;
function open(notes) {
    $("#list").hidden = notes;
    $("#journal").hidden = !notes;
    $("input").value = "";
    list();
    dialog.showModal();
    dialog.scrollTop = 0;
}
$("#embed").onclick = () => {
    const box = $("textarea");
    box.value =
        '<iframe title="Battleworld" src="https://marvelorder.com/battleworld/' +
        viewLink(true).replaceAll("&", "&amp;") +
        '" width="100%" height="600"></iframe>';
    box.hidden = false;
    box.select();
    box.scrollIntoView();
};
if (initial.has("embed")) {
    for (const link of document.querySelectorAll('#journal a[href^="?view="]'))
        link.href = link.search + "&embed=1";
}
$("#index").onclick = () => open(false);
$("#notes").onclick = () => open(true);
$("#dismiss").onclick = () => dialog.close();
$("#clear").onclick = () => pick(null);
$("#markers").onclick = () => {
    visible = !visible;
    $("#markers").ariaPressed = String(visible);
    updateLink();
    dirty = true;
};
// One pass of light when revealing the color finish. Leave the
// settled globe idle until the next gesture or a close-up event.
const surgeDuration = 4.8;
let remaining = 0;
function mode(v) {
    remaining = v === 1 && zoom < 4 && !reduced.matches ? surgeDuration : 0;
    color = v;
    document.body.classList.toggle("dark", !!v);
    document.body.classList.toggle("metal", v === 2);
    finishes.forEach((id, i) => ($("#" + id).ariaPressed = String(i === v)));
    updateLink();
    dirty = true;
}
finishes.forEach((id, i) => ($("#" + id).onclick = () => mode(i)));
const preset = finishes.indexOf(initial.get("finish"));
mode(
    preset >= 0
        ? preset
        : tabletop || metal
        ? 2
        : ivory
        ? 0
        : preview || initial.get("color") === "1"
        ? 1
        : 0
);
if (initial.get("pins") === "0" || (preview && initial.get("pins") !== "1"))
    $("#markers").click();
function project() {
    Object.assign(camera, {
        left: focus.x - innerWidth / 2 / radius,
        right: focus.x + innerWidth / 2 / radius,
        top: focus.y + cy / radius,
        bottom: focus.y + (cy - innerHeight) / radius,
    });
    camera.updateProjectionMatrix();
    dirty = true;
}
function resize() {
    document.body.classList.toggle("close", zoom > 1.18);
    const w = innerWidth,
        h = innerHeight;
    cy = h * 0.5 + (w < 620 ? 12 : -10);
    radius = Math.min(w * 0.445, h * (h < 550 ? 0.32 : 0.355)) * zoom;
    project();
}
function scale(v, from = { x: 0, y: 0 }, to = from) {
    leaveView();
    const oldRadius = radius;
    zoom = clamp(zoom * v, 0.73, 12);
    resize();
    if (!target) {
        focus = reframe(focus, oldRadius, radius, zoom, from, to);
        project();
    }
}
$("#plus").onclick = () => scale(1.5);
$("#minus").onclick = () => scale(1 / 1.5);
$("#reset").onclick = () => {
    pick(null);
    target = [0, 0];
    focus = { x: 0, y: 0 };
    zoom = 1;
    resize();
};
function spin(x, y) {
    leaveView();
    target = null;
    // Undo the photograph's roll before applying a screen-space drag.
    const c = Math.cos(roll),
        s = Math.sin(roll);
    yaw += (c * x - s * y) / radius;
    pitch = clamp(pitch + (s * x + c * y) / radius, -Math.PI / 2, Math.PI / 2);
    dirty = true;
}
const fingers = new Map();
let movingUntil = 0;
const pinch = () => {
    const [a, b] = fingers.values();
    return {
        span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX - innerWidth) * 0.5,
        y: cy - (a.clientY + b.clientY) * 0.5,
    };
};
stage.onpointerdown = (e) => {
    stage.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
    target = null;
};
stage.onpointercancel =
    stage.onpointerup =
    stage.onlostpointercapture =
        (e) => fingers.delete(e.pointerId);
stage.onpointermove = (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    movingUntil = performance.now() + 135;
    const start = fingers.size === 2 ? pinch() : null;
    fingers.set(e.pointerId, e);
    if (start) {
        const end = pinch();
        if (start.span > 2 && end.span > 2)
            scale(end.span / start.span, start, end);
    } else if (fingers.size === 1)
        spin(e.clientX - last.clientX, e.clientY - last.clientY);
};
stage.onwheel = (e) => {
    e.preventDefault();
    movingUntil = performance.now() + 135;
    scale(Math.exp(-clamp(e.deltaY, -140, 140) * 0.002), {
        x: e.clientX - innerWidth / 2,
        y: cy - e.clientY,
    });
};
window.onkeydown = (e) => {
    if (dialog.open) return;
    if (e.key === "Escape") pick(null);
    if (["+", "="].includes(e.key)) scale(1.25);
    if (e.key === "-") scale(0.8);
    const move = {
        ArrowLeft: [-35, 0],
        ArrowRight: [35, 0],
        ArrowUp: [0, -35],
        ArrowDown: [0, 35],
    }[e.key];
    if (move) {
        e.preventDefault();
        spin(...move);
    }
};
const atHash = () => pick(points.find((p) => p.id === location.hash.slice(1)));
window.onhashchange = atHash;
if (location.hash) atHash();
try {
    const renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
    });
    window.onresize = () => {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
        renderer.setSize(innerWidth, innerHeight);
        resize();
    };
    window.onresize();
    const loader = new T.TextureLoader();
    const loadFine = () => loadTerrainDetail(loader);
    const tex = await loader.loadAsync("base.png").catch(loadFine);
    let detailChanged = false;
    const canRefine =
        tex.image.width < 4096 && renderer.capabilities.maxTextureSize >= 4096;
    const refine = refinement(
        tex,
        uniforms,
        () => {
            detailChanged = true;
        },
        canRefine ? loadFine : null
    );
    const globe = surface(tex, uniforms),
        effects = new T.Group();
    group.add(globe, effects);
    const events = createEvents(effects, uniforms);
    const draw = backdrop(
        renderer,
        scene,
        camera,
        globe,
        effects,
        uniforms,
        tex
    );
    const gl = renderer.getContext();
    let pendingDraw;
    canvas.addEventListener("webglcontextrestored", () => {
        pendingDraw = null;
        dirty = true;
    });
    reduced.addEventListener("change", () => {
        dirty = true;
    });
    let establishing = impact && !reduced.matches;
    let openedAt;
    if (establishing) {
        // Start both independently. The 4K download never gates a launch.
        refine(performance.now(), radius * renderer.getPixelRatio(), false);
        await draw.prepare();
    }
    $("#loading").hidden = true;
    stage.dataset.phase = "orbit";
    const v = new T.Vector3();
    let effectTime = 0;
    function frame(ms) {
        requestAnimationFrame(frame);
        if (gl.isContextLost()) return;
        // A dense view can take several refresh intervals to shade. Keep
        // accumulating input, but skip obsolete poses and blend steps until
        // the previous draw has finished. Never block the browser thread.
        if (pendingDraw) {
            if (
                ms - previous < 250 &&
                gl.clientWaitSync(pendingDraw, 0, 0) === gl.TIMEOUT_EXPIRED
            )
                return;
            gl.deleteSync(pendingDraw);
            pendingDraw = null;
        }
        const active = !reduced.matches && zoom > 4 && !dialog.open;
        const full = Math.min(devicePixelRatio, 2.5);
        const moving = ms < movingUntil || (!!target && !reduced.matches);
        // Scale the live buffer only on large displays during gestures.
        // Keep the original projection, mesh and streaming thresholds.
        const ratio = moving
            ? Math.min(
                  full,
                  Math.max(
                      Math.min(1, 0.75 * full),
                      0.5 * full,
                      Math.sqrt(1000000 / (innerWidth * innerHeight))
                  )
              )
            : full;
        if (renderer.getPixelRatio() !== ratio) {
            renderer.setPixelRatio(ratio);
            dirty = true;
        }
        if (
            !dirty &&
            !detailChanged &&
            !target &&
            ((!active && !remaining) || ms - previous < 33)
        )
            return;
        const changed = dirty || !!target;
        dirty = false;
        const detail = detailChanged;
        detailChanged = false;
        camera.userData.pixelRadius = radius * full;
        // No fade is needed when the detail is ready before the first paint.
        refine(ms, camera.userData.pixelRadius, !previous || reduced.matches);
        if (target) {
            const dx = Math.atan2(
                    Math.sin(target[0] - yaw),
                    Math.cos(target[0] - yaw)
                ),
                dy = target[1] - pitch;
            const t =
                reduced.matches ||
                (ms - previous > 130 && target.moving) ||
                Math.abs(dx) +
                    Math.abs(dy) +
                    Math.abs(roll) +
                    Math.hypot(focus.x, focus.y) <
                    0.001
                    ? 1
                    : 0.18;
            target.moving = true;
            yaw += dx * t;
            pitch += dy * t;
            roll *= 1 - t;
            focus.x *= 1 - t;
            focus.y *= 1 - t;
            project();
            if (t === 1) target = null;
        }
        group.rotation.set(pitch, yaw, roll, "ZXY");
        uniforms.mode.value = color;
        for (const { p, el, pos } of pins) {
            v.copy(pos).applyQuaternion(group.quaternion);
            const x = innerWidth / 2 + radius * (v.x - focus.x),
                y = cy - radius * (v.y - focus.y);
            el.hidden =
                !visible ||
                v.z < 0.18 ||
                x < 10 ||
                x > innerWidth - 10 ||
                y < 10 ||
                y > innerHeight - 10;
            if (el.hidden) continue;
            el.classList.toggle("on", p === selected);
            el.style.transform =
                "translate(" + (x - 13) + "px," + (y - 13) + "px)";
        }
        // A cold shader or texture upload can stall a whole second.
        // Keep the flash visible and the advancing front continuous.
        const dt = clamp(ms - previous, 0, 100) / 1000;
        if (active) effectTime += dt;
        remaining =
            reduced.matches || dialog.open ? 0 : Math.max(0, remaining - dt);
        const refining =
            uniforms.fine.value !== tex && uniforms.refinement.value < 1;
        // Count from the first visible terrain, after the cold draw.
        // Hold only linked shots. Finish a blend already underway, but
        // start on the base map if the larger download takes too long.
        if (establishing && previous) {
            openedAt ??= ms;
            const ready = uniforms.fine.value !== tex || !canRefine;
            if (
                !active ||
                !sharedView ||
                (!refining && ms - openedAt >= (ready ? 720 : 1600))
            )
                establishing = false;
        }
        previous = ms;
        const cached = draw(
            active,
            moving,
            changed,
            (sites) =>
                events(
                    effectTime,
                    zoom,
                    active && !establishing,
                    -1,
                    camera,
                    sites,
                    sharedView ? showcase : -1
                ),
            remaining ? 1 - remaining / surgeDuration : 0,
            detail
        );
        // Very large displays retain the steady glow without forcing a
        // new terrain render on every frame of the pulse.
        if (!cached) remaining = 0;
        if (moving || refining) {
            pendingDraw = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        }
    }
    requestAnimationFrame(frame);
} catch (err) {
    $("#loading").textContent =
        "Globe unavailable. Open Locations to browse the atlas.";
    console.error(err);
}
