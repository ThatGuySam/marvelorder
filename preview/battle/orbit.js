import { createEvents, phoenix } from "./events.js";
import * as T from "three";
import { surface } from "./surface.js";
import { points } from "./atlas.js";
import { emptyPercent } from "./section.js";
import { clearGuide, guideName, needsSpoilers, renderGuide } from "./guides.js";
import { locations, locationCard, pinPosition } from "./locations.js";
import { clearStill, preparePublisher } from "./publisher.js";
import { decodeCamera, projectURL, readSlug } from "./share-view.js";
import { poses, reframe } from "./framing.js";
import { loadTerrainDetail, refinement } from "./refinement.js";
import { backdrop } from "./backdrop.js";
import { cityVisit } from "./doomstadt/visit.js";
import { decodeVisit } from "./doomstadt/camera.js";
const $ = (s) => document.querySelector(s),
    stage = $("#stage"),
    dialog = $("dialog");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const finishes = ["gold", "color", "metal"];
const clamp = T.MathUtils.clamp,
    rad = Math.PI / 180;
let previous = 0,
    zoom,
    yaw,
    pitch,
    roll,
    target = null,
    color = 0,
    selected,
    visible = true,
    radius,
    cy,
    focus,
    dirty = true;
function underRim(pitch, yaw, roll) {
    // Look under the upper ledge into the hollow. Rotating the target too
    // keeps the inside of the opening in frame on a narrow display.
    const center = new T.Vector3(-0.18, 0.17, 0.78).applyEuler(
        new T.Euler(pitch, yaw, roll, "ZXY")
    );
    return { x: center.x, y: center.y };
}
const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
camera.position.z = 4;
const group = new T.Group();
scene.add(group);
const uniforms = {
    mode: { value: 0 },
    cut: { value: 0 },
    hatch: { value: 0 },
    sampleBore: { value: 0 },
};
const canvas = document.createElement("canvas");
stage.append(canvas);
const embedded = new URLSearchParams(location.search).get("embed") === "1";
const framed = embedded && window.parent !== window;
let starting = true;
let sharedView, showcase;
let guide, beforeGuide, exportStill, frameBox, cx;
const invalidate = () => {
    dirty = true;
};
const { pins, open, guard, endPrompt } = locations({
    pick,
    go,
    share,
    invalidate,
    frameStart: () => framed && starting,
    hide() {
        if (beforeGuide?.selected?.placement) beforeGuide.selected = null;
        if (needsSpoilers(guide?.name, guide?.step)) leaveGuide(false);
        if (selected?.placement) {
            selected = null;
            target = null;
            locationCard(null);
            reflectURL();
        }
    },
});

const capital = points.find((p) => p.id === "doomstadt");
function closeCity() {
    clearTimeout(saveTimer);
    city.reset();
    resize();
    invalidate();
}
function backToGlobe() {
    if (history.state?.cityEntry) {
        history.back();
        return;
    }
    closeCity();
    pick(capital);
    stage.focus({ preventScroll: true });
}
const city = cityVisit({
    stage,
    canvas,
    framed,
    reduced,
    share,
    open,
    back: backToGlobe,
    changed: afterGesture,
    failed() {
        resize();
        pick(capital);
        $("#cityError").hidden = false;
        $("#enterCity").focus({ preventScroll: true });
    },
});
function requestCity(name = "skyline", restore = false, earlier = false) {
    if (city.active) return;
    city.warm();
    // On a direct city link the spoiler prompt can resolve before the
    // first globe frame. Do not flash the globe controls during that cut.
    if (restore) document.body.classList.add("cityPrompt");
    guard(
        () => {
            document.body.classList.remove("cityPrompt");
            dialog.close();
            if (guide) leaveGuide(false);
            clearTimeout(saveTimer);
            if (!restore) {
                reflectURL();
                try {
                    history.pushState(
                        { battleworld: true, cityEntry: true },
                        ""
                    );
                } catch {
                    /* The Back control also works in a sandboxed embed. */
                }
            }
            const pin = pins.find(({ p }) => p === capital)?.el;
            const box = pin && !pin.hidden ? pin.getBoundingClientRect() : null;
            const origin =
                box && box.width
                    ? {
                          x: box.left + box.width * 0.5,
                          y: box.top + box.height * 0.5,
                      }
                    : { x: innerWidth / 2, y: innerHeight / 2 };
            fingers.clear();
            sharedView = null;
            target = null;
            selected = capital;
            locationCard(capital);
            city.enter(name, origin, earlier);
            reflectURL();
        },
        () => {
            document.body.classList.remove("cityPrompt");
            if (restore) pick(capital);
        }
    );
}
for (const selector of ["#enterCity", "#tourCity"]) {
    const button = $(selector);
    button.onclick = () => requestCity();
    button.addEventListener("focus", city.warm);
    button.addEventListener("pointerenter", city.warm);
}
$("#pins").addEventListener("pointerover", (e) => {
    if (e.target.classList.contains("capital")) city.warm();
});
$("#explore").addEventListener("click", city.warm);

function cameraState() {
    return { yaw, pitch, roll, zoom, focus: { ...focus } };
}
function aim({ yaw: y, pitch: p, roll: r, zoom: z, focus: f }) {
    yaw = y;
    pitch = p;
    roll = r;
    zoom = z;
    focus = { ...f };
    target = null;
}
function linkState() {
    // A link copied during a fly-to should arrive at its destination too.
    const shot = target
        ? {
              yaw: target[0],
              pitch: target[1],
              roll: 0,
              zoom,
              focus: { x: 0, y: 0 },
          }
        : cameraState();
    const home =
        !guide &&
        !selected &&
        !shot.yaw &&
        !shot.pitch &&
        !shot.roll &&
        !shot.focus.x &&
        !shot.focus.y &&
        shot.zoom === 1;
    const centered =
        selected &&
        zoom === 1 &&
        Math.abs(shot.yaw + selected.lon * rad) +
            Math.abs(shot.pitch - selected.lat * rad) +
            Math.abs(shot.roll) <
            1e-6;
    return {
        finish: finishes[color],
        pins: visible,
        view: sharedView,
        camera: home || centered || guide?.locked ? null : shot,
        location: selected?.id,
        city: city.state,
        earlier: city.earlier,
        explore: guide?.name,
        step: guide?.step,
        cut: guide?.cut,
    };
}
function updateLink() {
    if (embedded) $("header a").href = projectURL(linkState());
}
let saveTimer;
function afterGesture() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(reflectURL, 190);
}
// Mark entries we can restore from their full URL. A fresh fragment
// navigation has no state and should still fly to the new location.
function remember(local = location.pathname + location.search + location.hash) {
    if (
        history.state?.battleworld &&
        local === location.pathname + location.search + location.hash
    )
        return;
    try {
        history.replaceState(
            {
                battleworld: true,
                cityEntry: city.active && !!history.state?.cityEntry,
            },
            "",
            local
        );
    } catch {
        // A sandboxed frame may allow display but restrict history.
    }
}
function reflectURL() {
    clearTimeout(saveTimer);
    const url = new URL(projectURL({ ...linkState(), embed: embedded }));
    const local = location.pathname + url.search + url.hash;
    remember(local);
    updateLink();
}
function leaveView() {
    sharedView = null;
}
function share(embedFirst) {
    // Finish centering a chosen location before freezing its camera.
    if (target) {
        aim({
            yaw: target[0],
            pitch: target[1],
            roll: 0,
            zoom,
            focus: { x: 0, y: 0 },
        });
        project();
    }
    const stamp = preparePublisher(linkState(), selected, guide, embedFirst);
    open("publisher");
    if (guide?.comparison && !$("#archive img").naturalWidth) {
        $("#archive img")
            .decode()
            .then(() => {
                if (dialog.open && !$("#publisher").hidden) {
                    exportStill = stamp;
                    invalidate();
                }
            })
            .catch(() => {
                $("#copyStatus").textContent = "Earlier image unavailable.";
            });
    } else {
        exportStill = stamp;
        invalidate();
    }
}
dialog.addEventListener("close", () => {
    if (dialog.open) return;
    exportStill = null;
    clearStill();
    invalidate();
});

function pick(p, camera) {
    const select = () => {
        dialog.close();
        if (guide) leaveGuide(false);
        sharedView = null;
        selected = p;
        locationCard(p);
        if (p === capital) city.warm();
        if (camera) {
            aim(camera);
            resize();
        } else if (p) {
            target = [-p.lon * rad, p.lat * rad];
        }
        invalidate();
        reflectURL();
    };
    if (p?.placement) guard(select, reflectURL);
    else select();
}

function go(name, step, cut, restored) {
    const enter = () => {
        if (!beforeGuide) {
            beforeGuide = {
                camera: cameraState(),
                selected,
                color,
                sharedView,
            };
        }
        selected = null;
        locationCard(null);
        sharedView = null;
        dialog.close();
        const beforeStep = guide?.name;
        guide = renderGuide(name, step, cut, {
            go,
            changed() {
                movingUntil = performance.now() + 100;
                invalidate();
                afterGesture();
            },
            pair: () => open("pair"),
        });
        for (const mark of guide.marks) mark.pos = pinPosition(mark.point);
        const [y, p, r] = guide.pose.map((v) => v * rad);
        const pose = {
            yaw: y,
            pitch: p,
            roll: r,
            zoom: guide.zoom,
            focus: { x: 0, y: 0 },
        };
        if (guide.underRim) pose.focus = underRim(p, y, r);
        aim((!guide.locked && restored?.camera) || pose);
        mode(
            restored?.finish ??
                (beforeStep === name && name === "cutaway"
                    ? color
                    : finishes.indexOf(guide.finish))
        );
        resize();
        reflectURL();
        if (!starting) $("#guideBody").focus({ preventScroll: true });
        $("#guide").scrollTop = 0;
    };
    if (needsSpoilers(name, step)) guard(enter, reflectURL);
    else enter();
}
function resetGuide() {
    beforeGuide = guide = null;
    clearGuide();
    $("#guide").before($("#tools"));
}
function leaveGuide(focusStage = true) {
    if (!guide) return;
    const prior = beforeGuide;
    resetGuide();
    aim(prior.camera);
    selected = prior.selected;
    locationCard(selected);
    sharedView = prior.sharedView;
    mode(prior.color);
    resize();
    reflectURL();
    if (focusStage) stage.focus({ preventScroll: true });
}
$("#exit").onclick = () => leaveGuide();
if (embedded) {
    const link = $("header a");
    link.target = "_blank";
    link.rel = "noopener";
    link.title = "Open this view on MarvelOrder";
    for (const anchor of document.querySelectorAll(
        '#journal a[href^="?view="]'
    ))
        anchor.href = anchor.search + "&embed=1";
}
if (framed) {
    document.body.classList.add("framed");
    stage.onblur = () => document.body.classList.remove("engaged");
    stage.onclick = () => document.body.classList.add("engaged");
}
$("#markers").onclick = () => {
    visible = !visible;
    $("#markers").ariaPressed = String(visible);
    if (!starting) reflectURL();
    dirty = true;
};
// One pass of light when revealing the color finish. Leave the
// settled globe idle until the next gesture or a close-up event.
const surgeDuration = 4.8;
let remaining = 0;
function mode(v) {
    remaining =
        !guide && v === 1 && zoom < 4 && !reduced.matches ? surgeDuration : 0;
    color = v;
    document.body.classList.toggle("dark", !!v);
    document.body.classList.toggle("metal", v === 2);
    finishes.forEach((id, i) => ($("#" + id).ariaPressed = String(i === v)));
    updateLink();
    dirty = true;
}
finishes.forEach(
    (id, i) =>
        ($("#" + id).onclick = () => {
            if (guide?.step === "earlier") go("reconstruction", "split-50");
            mode(i);
            reflectURL();
        })
);
function project() {
    Object.assign(camera, {
        left: focus.x - cx / radius,
        right: focus.x + (innerWidth - cx) / radius,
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
    cx = w / 2;
    cy = h * 0.5 + (w < 620 ? 12 : -10);
    radius = Math.min(w * 0.445, h * (h < 550 ? 0.32 : 0.355)) * zoom;
    frameBox = { left: 0, top: 0, width: w, height: h };
    if (guide) {
        const panel = $("#guide").getBoundingClientRect();
        const side =
            getComputedStyle($("#guide")).getPropertyValue("--dock").trim() !==
            "bottom";
        if (side !== ($("#tools").parentNode === document.body)) {
            if (side) $("#guide").before($("#tools"));
            else $("#guideTools").append($("#tools"));
        }
        const left = side ? panel.right + 10 : 0;
        const right = side && !guide.locked ? w - 63 : w;
        const top = $("nav").getBoundingClientRect().bottom + 5;
        const bottom =
            (side ? $("footer").getBoundingClientRect().top : panel.top) - 5;
        frameBox = {
            left,
            top,
            width: Math.max(1, right - left),
            height: Math.max(1, bottom - top),
        };
        cx = left + frameBox.width / 2;
        cy = top + frameBox.height / 2;
        radius =
            Math.max(
                1,
                Math.min(frameBox.width * 0.461, frameBox.height * 0.46)
            ) * zoom;
        if (guide.readout) {
            Object.assign(guide.readout.style, {
                left: cx + "px",
                top: cy + "px",
                fontSize: clamp(radius * 0.14, 15, 34) + "px",
            });
        }
        if (guide.comparison) {
            const size = radius / 0.47515;
            Object.assign($("#comparison").style, {
                width: size + "px",
                height: size + "px",
                left: cx - size / 2 + "px",
                top: cy - size / 2 + "px",
            });
        }
    }
    project();
}
function scale(v, from = { x: 0, y: 0 }, to = from) {
    if (guide?.locked) return;
    leaveView();
    const oldRadius = radius,
        was = zoom;
    zoom = clamp(zoom * v, 0.73, 12);
    afterGesture();
    resize();
    if (!target) {
        focus = reframe(focus, oldRadius, radius, zoom, from, to);
        project();
    }
    // Only cross into the city when zooming through its selected pin.
    // A pinch elsewhere on the planet still reaches the full globe range.
    if (!guide && selected === capital && was < 4.2 && zoom >= 4.2) {
        const here = pinPosition(capital).applyEuler(
            new T.Euler(pitch, yaw, roll, "ZXY")
        );
        const miss = Math.hypot(
            (here.x - focus.x) * radius - to.x,
            (here.y - focus.y) * radius - to.y
        );
        if (here.z > 0.18 && miss < Math.max(68, innerWidth * 0.073)) {
            fingers.clear();
            requestCity();
        }
    }
}
$("#plus").onclick = () => scale(1.5);
$("#minus").onclick = () => scale(1 / 1.5);
$("#reset").onclick = () => {
    if (guide) {
        go(guide.name, guide.step, guide.cut, { finish: color });
        return;
    }
    pick(null);
    target = [0, 0];
    focus = { x: 0, y: 0 };
    zoom = 1;
    resize();
    reflectURL();
};
function spin(x, y) {
    if (guide?.locked) return;
    leaveView();
    target = null;
    // Undo the photograph's roll before applying a screen-space drag.
    const c = Math.cos(roll),
        s = Math.sin(roll);
    yaw += (c * x - s * y) / radius;
    afterGesture();
    pitch = clamp(pitch + (s * x + c * y) / radius, -Math.PI / 2, Math.PI / 2);
    dirty = true;
}
const fingers = new Map();
let movingUntil = 0;
const pinch = () => {
    const [a, b] = fingers.values();
    return {
        span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX) * 0.5 - cx,
        y: cy - (a.clientY + b.clientY) * 0.5,
    };
};
stage.onpointerdown = (e) => {
    if (city.active) return city.input.down(e);
    if (guide?.locked) return;
    stage.focus({ preventScroll: true });
    stage.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
    target = null;
};
stage.onpointercancel =
    stage.onpointerup =
    stage.onlostpointercapture =
        (e) => (city.active ? city.input.up(e) : fingers.delete(e.pointerId));
stage.onpointermove = (e) => {
    if (city.active) return city.input.drag(e);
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
    if (city.active) return city.input.wheel(e);
    if (guide?.locked || (framed && document.activeElement !== stage)) return;
    e.preventDefault();
    movingUntil = performance.now() + 135;
    scale(Math.exp(-clamp(e.deltaY, -140, 140) * 0.002), {
        x: e.clientX - cx,
        y: cy - e.clientY,
    });
};
// The marker sits above the canvas. A wheel gesture directly on the
// selected tower should have the same focal point as a near miss.
$("#pins").onwheel = (event) => {
    if (selected === capital && event.target.classList.contains("capital"))
        stage.onwheel(event);
};
window.onkeydown = (e) => {
    if (dialog.open || !$("#frameGate").hidden) return;
    if (city.active) return city.input.key(e);
    if (e.key === "Escape") {
        if (guide) leaveGuide();
        else pick(null);
        return;
    }
    if (
        e.target instanceof HTMLInputElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
    )
        return;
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
const atHash = (camera) =>
    pick(
        points.find((p) => p.id === readSlug(location.hash.slice(1))),
        camera
    );
function restoreURL() {
    const params = new URLSearchParams(location.search);
    const requested = guideName(params.get("explore"));
    const opening = location.hash || requested ? null : params.get("view");
    const lights = opening === "lights";
    const tabletop = opening === "tabletop";
    const core = opening === "core";
    showcase = opening === "phoenix" ? phoenix : opening === "impact" ? 4 : -1;
    const impact = showcase >= 0;
    const ivory = opening === "ivory";
    const metal = opening === "metal";
    const preview = lights || tabletop || core || impact || ivory || metal;
    const preset = finishes.indexOf(params.get("finish"));
    sharedView = preview ? opening : null;
    zoom = impact ? 7.4 : lights ? 4 : core ? 2.72 : 1;
    [yaw, pitch, roll] = (
        Object.hasOwn(poses, opening) ? poses[opening] : [0, 0, 0]
    ).map((v) => v * rad);
    focus = impact
        ? { x: 0.675, y: -0.04 }
        : lights
          ? { x: 0.733, y: -0.022 }
          : { x: 0, y: 0 };
    if (core) focus = underRim(pitch, yaw, roll);
    const pinSetting = params.get("pins");
    visible = pinSetting !== "0" && (!preview || pinSetting === "1");
    $("#markers").ariaPressed = String(visible);
    mode(
        preset >= 0
            ? preset
            : tabletop || metal
              ? 2
              : ivory
                ? 0
                : preview || params.get("color") === "1"
                  ? 1
                  : 0
    );
    const custom = preview ? null : decodeCamera(params.get("pose"));
    resize();
    const visit = params.get("city");
    if (!requested && location.hash === "#doomstadt" && decodeVisit(visit)) {
        if (custom) {
            aim(custom);
            resize();
        }
        requestCity(visit, true, params.get("tower") === "dark");
    } else if (requested) {
        const depth = params.get("cut");
        go(
            requested,
            readSlug(params.get("step")),
            /^(100|\d{1,2})$/.test(depth) ? Number(depth) : undefined,
            { camera: custom, finish: preset >= 0 ? preset : undefined }
        );
    } else if (location.hash) atHash(custom);
    else if (custom) {
        aim(custom);
        resize();
        updateLink();
    }
}
window.onpopstate = (event) => {
    document.body.classList.remove("cityPrompt");
    clearTimeout(saveTimer);
    if (city.active) closeCity();
    if (!event.state?.battleworld) return;
    endPrompt();
    if (guide) resetGuide();
    selected = target = null;
    locationCard(null);
    restoreURL();
};
window.onhashchange = () => {
    if (!history.state?.battleworld) atHash();
};
remember();
restoreURL();
starting = false;
document.body.classList.remove("starting");
new ResizeObserver(() => {
    if (guide) resize();
}).observe($("#guide"));
try {
    const renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
    });
    city.connect(renderer);
    window.onresize = () => {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
        renderer.setSize(innerWidth, innerHeight);
        city.invalidate();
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
    let pendingDraw, cityStarted;
    canvas.addEventListener("webglcontextrestored", () => {
        pendingDraw = cityStarted = null;
        city.restored();
        dirty = true;
    });
    reduced.addEventListener("change", () => {
        dirty = true;
    });
    let establishing = showcase >= 0 && !reduced.matches;
    let openedAt;
    if (establishing) {
        // Start both independently. The 4K download never gates a launch.
        refine(performance.now(), radius * renderer.getPixelRatio(), false);
        await draw.prepare();
    }
    city.attach(draw.release);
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
            if (cityStarted != null && city.visible && !document.hidden)
                city.complete(performance.now() - cityStarted);
            cityStarted = null;
            gl.deleteSync(pendingDraw);
            pendingDraw = null;
        }
        if (city.visible) {
            const start = performance.now();
            if (city.frame(ms, exportStill)) {
                cityStarted = start;
                previous = ms;
                pendingDraw = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
                if (city.settled) exportStill = null;
            }
            return;
        }
        if (city.active && previous) return;
        const active =
            !guide &&
            !reduced.matches &&
            zoom > 4 &&
            (!dialog.open || !!exportStill);
        const full = Math.min(devicePixelRatio, 2.5);
        const moving =
            !exportStill &&
            (ms < movingUntil || (!!target && !reduced.matches));
        // Scale the live buffer only on large displays during gestures.
        // Keep the original projection, mesh and streaming thresholds.
        // A canvas resize can flush the queue of city shaders and stall
        // the globe while it turns to the pin. Keep the current buffer
        // until the city is ready, unless a full-size still was requested.
        const ratio =
            city.preparing && !exportStill
                ? renderer.getPixelRatio()
                : moving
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
        uniforms.hatch.value = guide?.hatch ? ratio : 0;
        uniforms.cut.value =
            guide?.cut && !guide.underRim ? guide.cut / 100 : 0;
        const isolated = !!guide?.wall;
        uniforms.sampleBore.value = isolated
            ? emptyPercent(guide.wall) / 100
            : 0;
        if (globe.material.visible === isolated) {
            globe.material.visible = !isolated;
            for (const part of globe.children) part.visible = !isolated;
        }
        globe.userData.section.visible = isolated || uniforms.cut.value > 0;
        if (changed) updateLink();
        for (const { p, el, pos } of pins) {
            v.copy(pos).applyQuaternion(group.quaternion);
            const x = cx + radius * (v.x - focus.x),
                y = cy - radius * (v.y - focus.y);
            el.hidden =
                !!guide ||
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
        if (guide) {
            for (const { el, pos } of guide.marks) {
                v.copy(pos).applyQuaternion(group.quaternion);
                const x = cx + radius * (v.x - focus.x);
                const y = cy - radius * (v.y - focus.y);
                el.hidden =
                    v.z < 0.14 ||
                    x < 6 ||
                    x > innerWidth - 6 ||
                    y < frameBox.top ||
                    y > frameBox.top + frameBox.height;
                if (el.hidden) continue;
                const edge = el.offsetWidth / 2 + 5;
                el.style.left =
                    clamp(
                        x,
                        frameBox.left + edge,
                        frameBox.left + frameBox.width - edge
                    ) + "px";
                el.style.top = y + "px";
            }
        }
        // A cold shader or texture upload can stall a whole second.
        // Keep the flash visible and the advancing front continuous.
        const dt = clamp(ms - previous, 0, 100) / 1000;
        if (active && !dialog.open) effectTime += dt;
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
        if (exportStill) {
            exportStill(canvas, { frame: frameBox, cx, cy, radius, pins });
            exportStill = null;
        }
        // Very large displays retain the steady glow without forcing a
        // new terrain render on every frame of the pulse.
        if (!cached) remaining = 0;
        if (moving || refining) {
            pendingDraw = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        }
    }
    requestAnimationFrame(frame);
} catch (err) {
    if (city.active) closeCity();
    dialog.close();
    document.body.classList.remove("awaiting");
    document.body.classList.add("still");
    console.error(err);
}
