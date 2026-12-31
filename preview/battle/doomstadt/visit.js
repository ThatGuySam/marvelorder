import { daylightCycle } from "./sunlight.js";
import { generate, makeCity, prepareTextures } from "./view.js";
import { quality } from "./quality.js";
import { controls } from "./controls.js";
import {
    applyView,
    between,
    decodeVisit,
    constrain,
    encodeVisit,
    focusAt,
    views,
} from "./camera.js";

const $ = (s) => document.querySelector(s);
const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function cityVisit({
    stage,
    canvas,
    reduced,
    framed,
    changed,
    back,
    failed,
    share,
    open,
}) {
    const globeLabel = stage.ariaLabel;
    const small =
        matchMedia("(pointer:coarse)").matches ||
        innerWidth < 690 ||
        navigator.deviceMemory <= 4;
    const network = navigator.connection;
    const conserve = network?.saveData || /2g|3g/.test(network?.effectiveType);
    let renderer, releaseGlobe, load, inputs, world, heights, connect, resolve;
    let detail;
    const graphics = new Promise((done) => {
        connect = (globe) => {
            renderer = globe;
            const gl = renderer.getContext();
            detail = quality(
                small,
                Math.min(
                    renderer.capabilities.maxTextureSize,
                    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
                    ...gl.getParameter(gl.MAX_VIEWPORT_DIMS)
                ),
                navigator.deviceMemory <= 2
            );
            done();
        };
    });
    const attached = new Promise((done) => {
        resolve = done;
    });
    let active = false,
        visible = false,
        session = 0,
        timeout,
        expire;
    let dark = false;
    const cycle = daylightCycle();
    let pose = views.skyline,
        shot = "skyline",
        flight,
        moveUntil = 0,
        dirty = true;
    const invalidate = () => {
        dirty = true;
        detail?.restart();
    };

    function terrain() {
        inputs ??= generate(small);
        return inputs;
    }
    // At most a small script and transferable buffers while idling on the
    // globe. Texture downloads and WebGL work wait for a sign of interest.
    function idle() {
        if (
            framed ||
            conserve ||
            navigator.deviceMemory <= 2 ||
            document.hidden ||
            inputs ||
            load
        )
            return;
        terrain().then(
            () => {
                if (!load) scheduleRelease();
            },
            () => {
                if (!load) inputs = null;
            }
        );
    }
    function attach(release) {
        performance.mark("doomstadt-attached");
        releaseGlobe = release;
        resolve();
        if ("requestIdleCallback" in window)
            requestIdleCallback(idle, { timeout: 4500 });
        else setTimeout(idle, 900);
    }
    async function build() {
        performance.mark("doomstadt-intent");
        const textures = prepareTextures(small);
        await graphics;
        const data = terrain().then((result) => {
            performance.mark("doomstadt-geometry");
            return result;
        });
        const model = makeCity(renderer, data, textures, small, invalidate);
        let deadline;
        try {
            await Promise.race([
                model.prepare(),
                new Promise((_, reject) => {
                    deadline = setTimeout(
                        () => reject(new Error("City preparation timed out")),
                        15500
                    );
                }),
            ]);
            heights = (await data).heights;
            // Decoding may complete later. Don't gate a visit on a slow image.
            await Promise.race([model.ready, later(185)]);
            world = model;
            performance.mark("doomstadt-prepared");
        } catch (error) {
            model.dispose();
            throw error;
        } finally {
            clearTimeout(deadline);
        }
    }
    function release() {
        clearTimeout(expire);
        world?.dispose();
        world = heights = inputs = load = null;
    }
    function scheduleRelease() {
        clearTimeout(expire);
        if (!active && (!load || world))
            expire = setTimeout(release, small ? 45000 : 120000);
    }
    function prepare() {
        clearTimeout(expire);
        if (world) scheduleRelease();
        load ??= build().then(scheduleRelease, (error) => {
            release();
            throw error;
        });
        return load;
    }
    function warm() {
        if (!conserve && !active) prepare().catch(() => {});
    }
    function reset() {
        active = visible = false;
        pauseOrbit();
        session++;
        clearTimeout(timeout);
        flight = null;
        input.reset();
        canvas.getAnimations().forEach((animation) => animation.cancel());
        delete document.body.dataset.city;
        stage.dataset.phase = "orbit";
        stage.ariaLabel = globeLabel;
        stage.removeAttribute("aria-busy");
        $("#city").hidden = true;
        world?.release();
        scheduleRelease();
    }
    function fail(error, id) {
        if (id !== session || !active) return;
        console.warn("Doomstadt could not be prepared", error);
        reset();
        failed();
    }
    function fly(to, duration) {
        if (reduced.matches) {
            pose = to;
            flight = null;
        } else flight = { from: pose, to, duration, start: performance.now() };
        invalidate();
    }
    function highlight(name) {
        if (shot === name && !active) return;
        shot = name;
        for (const btn of document.querySelectorAll("[data-shot]")) {
            btn.ariaPressed = String(btn.dataset.shot === name);
        }
    }
    // Only the two recording presets opt into motion. Manual and shared
    // camera coordinates stay still until the visitor presses play.
    const play = $("#cityOrbit");
    let turning = false,
        turnTime = 0,
        hallPhase = 0,
        hallCenter = 0;
    // The throne has a wall behind it. Sweep the audience side of the
    // dais, reversing gently before the eye reaches the colonnade.
    const arc = 0.31;
    function startTurn(delay = 0) {
        turnTime = performance.now() + delay;
        if (pose.inside) {
            hallCenter = Math.max(-1.32 + arc, Math.min(1.32 - arc, pose.yaw));
            hallPhase = Math.asin(
                Math.max(-1, Math.min(1, (pose.yaw - hallCenter) / arc))
            );
        }
    }
    function pauseOrbit() {
        if (!turning) return false;
        turning = false;
        play.ariaPressed = "false";
        play.title = "Start a slow orbit";
        invalidate();
        if (visible) changed();
        return true;
    }
    function beginOrbit() {
        turning = true;
        startTurn();
        play.ariaPressed = "true";
        play.title = "Pause orbit";
        invalidate();
    }
    function orbitPreset(name) {
        if (!reduced.matches && !turning && (name === "tower" || name === "jewel"))
            beginOrbit();
    }
    play.onclick = () => {
        if (!visible) return;
        if (turning) pauseOrbit();
        else beginOrbit();
    };
    function turn(ms) {
        // Limit the angle of a single frame when returning from a hidden
        // tab. Reduce the speed along with the field of view at close zoom.
        const dt = Math.max(0, Math.min(83, ms - turnTime));
        if (!dt) return;
        turnTime = ms;
        if (shot) highlight(null);
        const speed = 0.000031 * Math.min(1, pose.distance / 65);
        let yaw = pose.yaw + dt * speed;
        if (pose.inside) {
            hallPhase += (dt * speed) / arc;
            yaw = hallCenter + arc * Math.sin(hallPhase);
        }
        pose = constrain({ ...pose, yaw });
        invalidate();
    }
    function showStudy(enabled, inside) {
        if (!visible || dark !== enabled || inside)
            cycle.set(enabled, performance.now(), !visible || inside || reduced.matches);
        dark = enabled;
        const button = $("#cityDusk");
        button.hidden = !!inside;
        button.ariaPressed = String(dark);
        button.title = dark
            ? "Restore the white tower"
            : "Compare the earlier tower at dusk";
        $("#cityStudy").hidden = !!inside || !dark;
        invalidate();
    }
    $("#cityDusk").onclick = () => {
        if (!visible || pose.inside) return;
        showStudy(!dark, false);
        changed();
    };
    function choose(name) {
        if (!visible || !Object.hasOwn(views, name)) return;
        highlight(name);
        orbitPreset(name);
        const next = views[name];
        showStudy(dark, next.inside);
        if (!!pose.inside !== !!next.inside) {
            // The hall has its own metre-scale coordinate system. Cut
            // between the cameras instead of flying through solid walls.
            flight = null;
            pose = next;
            if (turning) startTurn(reduced.matches ? 0 : 240);
            invalidate();
            if (!reduced.matches)
                canvas.animate([{ opacity: 0.36 }, { opacity: 1 }], {
                    duration: 240,
                    easing: "ease-out",
                });
        } else {
            fly(next, 770);
            if (turning && !flight) startTurn();
        }
        changed();
    }
    function steer(to) {
        if (!visible) return;
        pauseOrbit();
        if (shot) highlight(null);
        flight = null;
        pose = to;
        moveUntil = performance.now() + 128;
        invalidate();
        changed();
    }
    function focus(u, v) {
        if (pose.inside) {
            const point = world.interiorFocus(u, v);
            if (point) {
                highlight(null);
                fly(
                    constrain({
                        ...pose,
                        x: point.x,
                        y: point.y,
                        z: point.z,
                        distance: pose.distance * 0.58,
                    }),
                    510
                );
                changed();
            }
            return;
        }
        const point = focusAt(world.camera, heights, u, v);
        if (!point) return;
        const distance = pose.distance * 0.42;
        highlight(null);
        fly(
            constrain({
                ...pose,
                ...point,
                distance,
                pitch: Math.max(0.18, pose.pitch),
            }),
            610
        );
        changed();
    }
    const input = controls({
        stage,
        framed,
        pose: () => pose,
        active: () => visible,
        steer,
        focus,
        pauseOrbit,
        choose,
        back,
    });
    $("#cityBack").onclick = back;
    $("#cityShare").onclick = () => {
        pauseOrbit();
        share(false);
    };
    $("#cityInfo").onclick = () => {
        pauseOrbit();
        open("cityNotes");
    };
    $("#cityPan").addEventListener("click", pauseOrbit);
    stage.addEventListener("contextmenu", (e) => {
        if (active) e.preventDefault();
    });
    async function enter(name, origin, earlier = false) {
        const id = ++session;
        clearTimeout(expire);
        performance.mark("doomstadt-enter");
        active = true;
        visible = false;
        highlight(Object.hasOwn(views, name) ? name : null);
        const destination = decodeVisit(name) || views.skyline;
        pose = destination;
        showStudy(earlier, pose.inside);
        document.body.dataset.city = "entering";
        $("#city").hidden = false;
        $("#cityStatus").textContent = "Approaching Doomstadt…";
        stage.setAttribute("aria-busy", "true");
        stage.ariaLabel =
            "Doomstadt. Drag to orbit, shift-drag or use two fingers to pan. Pinch to zoom. Tap once or press H to hide or show the controls. Double tap to focus. Press Escape to return to Battleworld.";
        stage.focus({ preventScroll: true });
        const duration = reduced.matches ? 0 : 285;
        if (duration && origin) {
            const x = innerWidth / 2 - origin.x,
                y = innerHeight / 2 - origin.y;
            canvas.animate(
                [
                    { transform: "none", filter: "none" },
                    {
                        transform: `translate(${3.9 * x}px, ${3.9 * y}px) scale(3.9)`,
                        filter: "brightness(1.42) blur(3px)",
                    },
                ],
                {
                    duration,
                    easing: "cubic-bezier(.32,.1,.59,.98)",
                    fill: "forwards",
                }
            );
        }
        timeout = setTimeout(() => fail("timeout", id), 18000);
        try {
            await Promise.all([prepare(), attached, later(duration)]);
            if (!active || id !== session) return;
            clearTimeout(timeout);
            canvas.getAnimations().forEach((animation) => animation.cancel());
            releaseGlobe();
            performance.mark("doomstadt-start");
            visible = true;
            orbitPreset(name);
            if (!reduced.matches && name === "skyline") {
                pose = { ...destination, pitch: 0.31, distance: 3160, fov: 31 };
                fly(destination, 795);
            }
            invalidate();
            stage.dataset.phase = "city";
            document.body.dataset.city = "ready";
            $("#cityStatus").textContent = "";
            stage.ariaBusy = "false";
            if (duration)
                canvas.animate([{ opacity: 0.48 }, { opacity: 1 }], {
                    duration: 190,
                    easing: "ease-out",
                });
        } catch (error) {
            fail(error, id);
        }
    }
    function frame(ms, stamp) {
        if (
            !visible ||
            (!dirty && !cycle.moving && !flight && !turning && detail.done && !stamp)
        )
            return false;
        try {
            if (flight) {
                const t =
                    stamp || reduced.matches
                        ? 1
                        : Math.max(
                              0,
                              Math.min(1, (ms - flight.start) / flight.duration)
                          );
                pose = t === 1 ? flight.to : between(flight.from, flight.to, t);
                if (t === 1) {
                    flight = null;
                    if (turning) startTurn();
                }
                invalidate();
            } else if (turning && !stamp) turn(ms);
            if (cycle.moving) invalidate();
            const dusk = cycle.advance(ms, stamp || reduced.matches);
            const moving = !stamp && (cycle.moving || flight || turning || ms < moveUntil);
            if (!dirty && moving) return false;
            const pass = detail.next(
                ms,
                moving,
                innerWidth,
                innerHeight,
                devicePixelRatio,
                !!stamp
            );
            if (!pass && !stamp) return false;
            if (pass) {
                if (renderer.getPixelRatio() !== pass.ratio)
                    renderer.setPixelRatio(pass.ratio);
                applyView(
                    world.camera,
                    pose,
                    innerWidth / innerHeight,
                    heights
                );
                dirty = false;
                world.render(pass.index, pose.inside, dusk);
            } else {
                // The browser may discard its canvas between frames.
                // Copy the complete accumulation for sharing without jitter.
                world.present();
            }
            if (stage.ariaBusy === "false") {
                stage.removeAttribute("aria-busy");
                performance.mark("doomstadt-frame");
                performance.measure(
                    "doomstadt-handoff",
                    "doomstadt-enter",
                    "doomstadt-frame"
                );
            }
            if (stamp && !pass)
                stamp(canvas, {
                    frame: {
                        left: 0,
                        top: 0,
                        width: innerWidth,
                        height: innerHeight,
                    },
                    pins: [],
                });
            return true;
        } catch (error) {
            fail(error, session);
            return false;
        }
    }
    return {
        connect,
        attach,
        warm,
        enter,
        input,
        frame,
        invalidate,
        reset,
        get preparing() {
            return !!load && !world;
        },
        get active() {
            return active;
        },
        get visible() {
            return visible;
        },
        get earlier() {
            return active && dark && !pose.inside;
        },
        get state() {
            return active ? shot || encodeVisit(flight?.to || pose) : null;
        },
        complete(ms) {
            detail.complete(ms);
        },
        get settled() {
            return detail.done;
        },
        restored() {
            detail.recover();
            world?.restore();
            invalidate();
        },
    };
}
