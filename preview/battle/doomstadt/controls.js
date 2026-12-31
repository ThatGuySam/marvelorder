import { constrain, translate, travel } from "./camera.js";

const $ = (s) => document.querySelector(s);

export function controls({
    stage,
    framed,
    pose,
    active,
    steer,
    focus,
    pauseOrbit,
    choose,
    back,
}) {
    const pointers = new Map();
    const pan = $("#cityPan");
    const overlay = $("#city");
    let hideTimer;
    function showTools() {
        clearTimeout(hideTimer);
        overlay.classList.remove("viewOnly");
    }
    function toggleTools() {
        prior = null;
        if (overlay.classList.toggle("viewOnly"))
            stage.focus({ preventScroll: true });
    }
    // Another control may be pressed before the double-tap interval ends.
    overlay.addEventListener("pointerdown", showTools);
    let hand = false,
        tap,
        prior;
    function reset() {
        showTools();
        prior = tap = null;
        pointers.clear();
        setHand(false);
    }
    function setHand(value) {
        hand = value;
        pan.ariaPressed = String(hand);
        stage.classList.toggle("panning", hand);
    }
    pan.onclick = () => setHand(!hand);
    const pinch = () => {
        const [a, b] = pointers.values();
        return {
            span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
            x: (a.clientX + b.clientX) * 0.5,
            y: (a.clientY + b.clientY) * 0.5,
        };
    };
    function shift(...deltas) {
        steer(translate(pose(), innerWidth, innerHeight, ...deltas));
    }
    function move(dx, dy, slide) {
        const p = pose();
        const speed = 3.74 / Math.max(455, innerHeight);
        if (slide) shift(dx, dy);
        else
            steer(
                constrain({
                    ...p,
                    yaw: p.yaw - dx * speed,
                    pitch: p.pitch + dy * speed,
                })
            );
    }
    function down(e) {
        if (!active()) return;
        clearTimeout(hideTimer);
        const paused = pauseOrbit();
        if (paused) showTools();
        stage.focus({ preventScroll: true });
        stage.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, e);
        tap = !paused && pointers.size === 1 && e.button === 0 ? e : null;
        if (!tap) prior = null;
    }
    function drag(e) {
        const last = pointers.get(e.pointerId);
        if (!last || !active()) return;
        const start = pointers.size === 2 ? pinch() : null;
        pointers.set(e.pointerId, e);
        const dx = e.clientX - last.clientX,
            dy = e.clientY - last.clientY;
        if (!dx && !dy) return;
        if (
            tap &&
            Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 5
        )
            tap = prior = null;
        if (start) {
            const end = pinch();
            if (start.span > 2 && end.span > 2)
                shift(
                    end.x - start.x,
                    end.y - start.y,
                    end.span / start.span,
                    start.x,
                    start.y
                );
        } else if (pointers.size === 1)
            move(dx, dy, hand || e.shiftKey || !!(e.buttons & 6));
    }
    function up(e) {
        if (!pointers.delete(e.pointerId)) return;
        if (
            tap &&
            e.type === "pointerup" &&
            e.timeStamp - tap.timeStamp < 340 &&
            active()
        ) {
            if (
                prior &&
                e.timeStamp - prior.timeStamp < 360 &&
                Math.hypot(
                    e.clientX - prior.clientX,
                    e.clientY - prior.clientY
                ) < 26
            ) {
                focus(e.clientX / innerWidth, e.clientY / innerHeight);
                prior = null;
            } else {
                prior = e;
                hideTimer = setTimeout(toggleTools, 360);
            }
        }
        tap = null;
    }
    function wheel(e) {
        if (!active() || (framed && document.activeElement !== stage)) return;
        e.preventDefault();
        clearTimeout(hideTimer);
        const delta =
            e.deltaY *
            (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1);
        const factor = Math.exp(
            -Math.max(-170, Math.min(170, delta)) * (e.ctrlKey ? 0.008 : 0.0021)
        );
        shift(0, 0, factor, e.clientX, e.clientY);
    }
    const zoom = (sign) => shift(0, 0, sign > 0 ? 1.42 : 1 / 1.42);
    function key(e) {
        if (e.key === "Escape") return back();
        if (e.ctrlKey || e.metaKey || e.altKey || !active()) return;
        clearTimeout(hideTimer);
        if (e.key === "Tab") showTools();
        if (e.key.toLowerCase() === "h") {
            if (!e.repeat) toggleTools();
            return;
        }
        const strafe = {
            w: [0, 1, 0],
            s: [0, -1, 0],
            a: [-1, 0, 0],
            d: [1, 0, 0],
            r: [0, 0, 1],
            f: [0, 0, -1],
        }[e.key.toLowerCase()];
        if (strafe) {
            e.preventDefault();
            steer(travel(pose(), ...strafe, e.shiftKey));
            return;
        }
        const step = 46;
        const delta = {
            ArrowLeft: [step, 0],
            ArrowRight: [-step, 0],
            ArrowUp: [0, step],
            ArrowDown: [0, -step],
        }[e.key];
        if (delta) {
            e.preventDefault();
            move(...delta, hand || e.shiftKey);
        } else if (["+", "=", "-"].includes(e.key)) {
            e.preventDefault();
            zoom(e.key === "-" ? -1 : 1);
        } else if (e.key === "Home" || e.key === "0") {
            e.preventDefault();
            choose("skyline");
        } else if (e.key.toLowerCase() === "p") setHand(!hand);
    }
    $("#cityPlus").onclick = () => zoom(1);
    $("#cityMinus").onclick = () => zoom(-1);
    for (const btn of document.querySelectorAll("[data-shot]"))
        btn.onclick = () => choose(btn.dataset.shot);
    return { key, wheel, up, drag, down, reset };
}
