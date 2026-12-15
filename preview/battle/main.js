import { atmosphere } from "./optics.js";
import { crossing, nearest } from "./descent.js";
import * as T from "three";
import { planet } from "./planet.js";
import { landscape } from "./lands.js";
import { city } from "./cities.js";
import { realms, realm } from "./realms.js";

import { referenceURL } from "./references.js";
const original = [
    [
        "Doombase",
        -0.51,
        0.33,
        "An emerald citadel rises from the fissures of the Volcanic Plains.",
    ],
    [
        "Herobase",
        0.32,
        0.52,
        "Look for the cluster of ivory domes on the Heroes’ Plain.",
    ],
    [
        "Magneto’s fortress",
        0.61,
        -0.09,
        "Twin steel wings stretch over the pink coils and steaming pools of the Plain of Worms.",
    ],
    [
        "Zsaji’s village",
        -0.24,
        -0.41,
        "The healer’s village shelters among the rolling hills.",
    ],
    [
        "Denver",
        2.24,
        0.38,
        "A patchwork of fields surrounds a neighborhood carried here from Earth.",
    ],
    [
        "Tower of Doom",
        -2.4,
        -0.27,
        "A golden spire marks the last chapter of Doom’s rise to power.",
    ],
];
const $ = (s) => document.querySelector(s);
const stage = $("#stage"),
    select = $("select"),
    status = $("output"),
    back = $("#back");
const heading = $("h1").textContent,
    intro = $("#copy").textContent,
    tag = $("#tag").textContent;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const number = (i) => String(i + 1).padStart(2, "0");
const vector = (a, b, r) =>
    new T.Vector3().setFromSphericalCoords(r, Math.PI / 2 - b, a);
const clamp = T.MathUtils.clamp;
const space = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.01, 400);
let renderer;
try {
    renderer = new T.WebGLRenderer({ antialias: true });
} catch (e) {
    status.textContent = "Enable WebGL 2 to explore Battleworld.";
    throw e;
}
renderer.setClearColor(0x03050b);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
stage.append(renderer.domElement);
const blend = crossing(renderer, space);
const wind = planet(T, space);
let site = -1,
    yaw = 0,
    pitch = 0,
    radius = 3.4,
    surface,
    flight,
    dirty = true,
    paused = reduced.matches,
    assembly = paused || location.hash ? 1 : 0;
const originals = [
    "doombase",
    "herobase",
    "magneto",
    "village",
    "denver",
    "tower",
];

const extras = [
    [
        "manhattan",
        "Manhattan",
        "Look across the East River for the bridge and the pink dome. Two New Yorks share this domain in Ultimate End.",
        "2015",
    ],
    [
        "technopolis",
        "Technopolis",
        "Skyways connect the foundries of a city where even breathing requires a suit of armor.",
        "2015",
    ],
    [
        "sinister",
        "Bar Sinister",
        "Crimson crystal spires line the water’s edge.",
        "2015",
    ],
    [
        "2099",
        "2099",
        "Illuminated billboards face each other above the traffic.",
        "2015",
    ],
    ...realms,
];
// Preserve original globe coordinates even when another site is hidden.
const catalog = [
    ...original.map((row, i) => [originals[i], "1984", row]),
    ...extras.map(([slug, title, copy, era], i) => [
        slug,
        era,
        [
            title,
            ((i * 2.39996 + Math.PI) % (2 * Math.PI)) - Math.PI,
            Math.asin(1 - (2 * (i + 0.5)) / extras.length),
            copy,
        ],
    ]),
].filter(([slug]) => referenceURL(slug));
const slugs = catalog.map((row) => row[0]);
const eras = catalog.map((row) => row[1]);
const sites = catalog.map((row) => row[2]);
const citySlugs = new Set([
    "denver",
    "manhattan",
    "technopolis",
    "sinister",
    "2099",
]);
const embed = new URLSearchParams(location.search).get("embed") === "1";
const full = $("header a");
if (embed) {
    full.target = "_blank";
    full.rel = "noopener";
    full.textContent = "Full atlas ↗";
}
function atlasURL(embedded) {
    return (
        "https://marvelorder.com/battleworld/" +
        (embedded ? "?embed=1" : "") +
        (site < 0 ? "" : "#" + slugs[site])
    );
}
$("#embed").onclick = async () => {
    const field = $("textarea");
    field.value =
        '<iframe title="Battleworld by MarvelOrder" loading="lazy" width="100%" height="640" src="' +
        atlasURL(true) +
        '"></iframe>';
    field.hidden = false;
    field.select();
    try {
        await navigator.clipboard.writeText(field.value);
        $("#embed").textContent = "Copied iframe";
    } catch {
        $("#embed").textContent = "Copy selected code";
    }
};
for (const era of new Set(eras)) {
    const group = document.createElement("optgroup");
    group.label =
        era === "Related"
            ? "Related worlds"
            : era === "Manhattan"
            ? "2015 · Manhattan"
            : "Secret Wars · " + era;
    sites.forEach(([name], i) => {
        if (eras[i] === era)
            group.append(new Option(number(i) + " · " + name, i));
    });
    select.append(group);
}
select.onchange = () => travel(Number(select.value));
const pins = sites.map(([name, a, b], i) => {
    const pin = document.createElement("button"),
        item = document.createElement("button");
    pin.className = "pin";
    pin.title = name;
    pin.setAttribute("aria-label", "Visit " + name);
    pin.textContent = number(i);
    item.innerHTML = "<small>" + number(i) + "</small>" + name;
    pin.onclick = item.onclick = () => travel(i);
    $("nav").append(item);
    stage.append(pin);
    return { pin, item, point: vector(a, b, 1.02) };
});
function resize() {
    renderer.setPixelRatio(
        Math.min(
            devicePixelRatio,
            innerWidth < 761 ? 1.25 : 1.5,
            (innerWidth < 761 ? 1080 : 1700) / Math.max(innerWidth, innerHeight)
        )
    );
    renderer.setSize(innerWidth, innerHeight, false);
    dirty = true;
}
resize();
addEventListener("resize", resize);
function makeSite(i) {
    const surface = new T.Scene(),
        slug = slugs[i];
    const model = citySlugs.has(slug)
        ? city(T, slug)
        : originals.includes(slug)
        ? landscape(T, originals.indexOf(slug))
        : realm(T, slug);
    const horizon =
        {
            manhattan: 0xb6ddda,
            1602: 0x8996a4,
            eye: 0x99bdc3,
            greenland: 0xd3b699,
            killville: 0xef7896,
            doomstadt: 0x90bfaa,
            doomgard: 0x7086a7,
            sentinel: 0x487199,
            apocalypse: 0x9daba3,
            "spider-island": 0xffad58,
            egyptia: 0x352b29,
            hydra: 0x594653,
            deadlands: 0x696878,
            xandar: 0xadd1de,
            "new-mars": 0xfed490,
            utopolis: 0xc29b94,
            doombase: 0xb77355,
            limbo: 0xbc5755,
            denver: 0xffeda0,
            technopolis: 0xffad58,
            sinister: 0x7bb5ed,
            2099: 0xffab66,
            village: 0xffdcab,
            tower: 0xabeefa,
            magneto: 0xcdbadf,
            swamp: 0xdea6b9,
            shield: 0xc39794,
            weirdworld: 0xc2deae,
            attilan: 0x678ca6,
            "valley-doom": 0xffcb82,
        }[slug] ?? (originals.includes(slug) ? 0xffbd80 : 0xb7bbcd);
    const haze = {
        1602: 0.029,
        deadlands: 0.048,
        manhattan: 0.017,
        eye: 0.022,
        doomstadt: 0.023,
        "new-mars": 0.021,
        weirdworld: 0.022,
        doomgard: 0.025,
    };
    surface.fog = new T.FogExp2(horizon, haze[slug] ?? 0.009);
    const sun = new T.DirectionalLight(0xffd09c, 3.2);
    sun.position.set(-18, 18, -20);
    sun.castShadow = true;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
    if (slug === "2099") {
        sun.color.setHex(0xffba91);
        sun.intensity = 1.7;
    }
    Object.assign(sun.shadow.camera, {
        left: -16,
        right: 16,
        top: 16,
        bottom: -16,
        far: 75,
    });
    sun.shadow.normalBias = 0.035;
    const mapSize = innerWidth < 761 ? 768 : 1024;
    sun.shadow.mapSize.set(mapSize, mapSize);
    surface.add(model, sun, new T.HemisphereLight(0xd8deff, 0x80504e, 1.6));
    if (
        !["sentinel", "egyptia", "attilan", "hydra", "killville"].includes(slug)
    ) {
        const fill = new T.DirectionalLight(
            slug === "sinister"
                ? 0xffbbce
                : slug === "technopolis"
                ? 0xffdcac
                : 0xfff3e7,
            citySlugs.has(slug) ? 2.3 : 1.9
        );
        fill.position.set(8, 5, 9);
        surface.add(fill);
    }
    const air = atmosphere(surface, model, horizon, slug);
    surface.userData.update = (seconds, eye, target) => {
        air(seconds, eye, target);
        model.userData.update?.(seconds);
    };
    return surface;
}
const warmTarget = new T.WebGLRenderTarget(16, 16);
function dispose(scene) {
    scene?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh || o.isLight) o.dispose?.();
    });
}
// Pitch in radians for each establishing view, from waterline to aerial.
function landingPitch(i) {
    return (
        {
            sinister: 0.09,
            technopolis: 0.08,
            2099: 0.08,
            1602: 0.095,
            magneto: 0.1,
            swamp: 0.09,
            manhattan: 0.29,
            regency: 0.09,
            "spider-island": 0.08,
            "kun-lun": 1.04,
            doomgard: 0.94,
            doomstadt: 1.02,
            eye: 0.35,
            monarchy: 0.82,
            arcadia: 0.84,
            attilan: 0.92,
            sentinel: 0.62,
            warzone: 0.73,
            perfection: 0.68,
            quack: 0.64,
            egyptia: 0.12,
            "new-mars": 0.095,
            greenland: 0.09,
            killville: 0.08,
            hydra: 0.08,
            hala: 0.12,
            deadlands: 0.1,
            westchester: 0.12,
            marville: 0.11,
            utopolis: 0.14,
            flame: 0.1,
            limbo: 0.14,
            wastelands: 0.1,
        }[slugs[i]] ?? 0.29
    );
}
function enter(i, next) {
    if (surface !== saved) dispose(surface);
    surface = next;
    site = i;
    history.replaceState(
        null,
        "",
        location.pathname + location.search + (i >= 0 ? "#" + slugs[i] : "")
    );
    if (i >= 0) {
        yaw = 0.54;
        pitch = landingPitch(i);
        radius = 18;
    } else {
        yaw = flight?.a ?? 0;
        pitch = flight?.b ?? 0;
        radius = 3.4;
    }
    $("#tag").textContent =
        i < 0
            ? tag
            : (eras[i] === "Manhattan"
                  ? "2015 · MANHATTAN"
                  : eras[i].toUpperCase()) +
              "　/　SITE " +
              number(i);
    $("h1").textContent = i < 0 ? heading : sites[i][0];
    $("#copy").textContent = i < 0 ? intro : sites[i][3];
    back.hidden = i < 0;
    const source = $("#source");
    source.hidden = i < 0;
    if (i >= 0) source.href = referenceURL(slugs[i]);
    else source.removeAttribute("href");
    select.value = String(i);
    if (embed) full.href = atlasURL(false);
    $("textarea").hidden = true;
    $("#embed").textContent = "Copy embed code";
    $("#replay").hidden = i >= 0;
    pins.forEach(({ item }, j) =>
        item.toggleAttribute("aria-current", j === i)
    );
    pins[Math.max(i, 0)].item.scrollIntoView({
        inline: "nearest",
        block: "nearest",
    });
    dirty = true;
}
function travel(i, instant = false) {
    if (saved && saved !== surface) dispose(saved);
    saved = null;
    if (path && site < 0) {
        yaw = sites[path.i][1];
        pitch = sites[path.i][2];
        radius = 2;
    }
    path = null;
    delete stage.dataset.approach;
    $("#tag").textContent = site < 0 ? tag : $("#tag").textContent;

    if (flight && i === flight.i) return;
    if (flight && !flight.entered) {
        dispose(flight.next);
        if (i === site) {
            yaw = flight.yaw;
            pitch = flight.pitch;
            radius = flight.radius;
        }
    } else if (flight && i === site) {
        radius = site < 0 ? 3.4 : 18;
        pitch = site < 0 ? flight.b : landingPitch(site);
        yaw = site < 0 ? flight.a : 0.54;
    }
    flight = null;
    assembly = 1;
    $("#mist").style.opacity = 0;
    dirty = true;
    if (i === site) {
        select.value = String(i);
        return;
    }
    const next = i < 0 ? null : makeSite(i);
    if (instant || reduced.matches || paused) {
        enter(i, next);
        return;
    }
    if (next) {
        // Upload geometry and render the static shadow map before starting the clock.
        const warmCamera = new T.PerspectiveCamera(65, 1, 0.01, 400);
        warmCamera.position.set(8, 15, 20);
        warmCamera.lookAt(0, 2, 0);
        renderer.setRenderTarget(warmTarget);
        try {
            renderer.render(next, warmCamera);
        } finally {
            renderer.setRenderTarget(null);
        }
    }
    const [, a, b] = sites[i < 0 ? site : i];
    const delta = a - yaw;
    flight = {
        i,
        next,
        a,
        b,
        elapsed: 0,
        yaw,
        pitch,
        radius,
        turn: Math.atan2(Math.sin(delta), Math.cos(delta)),
    };
}
function animate(dt) {
    const f = flight;
    f.elapsed += dt;
    const u = Math.min(f.elapsed / 1650, 1);
    const smooth = (x) => x * x * (3 - 2 * x);
    const k = smooth(Math.min(u * 2, 1));
    $("#mist").style.opacity = smooth(
        clamp((0.32 - Math.abs(u - 0.5)) / 0.24, 0, 1)
    );
    $("#mist canvas").style.transform =
        "scale(" + (1 + 2 * u * u) + ") translateX(" + -6 * u + "%)";
    if (u < 0.5) {
        if (site < 0) {
            yaw = f.yaw + f.turn * k;
            pitch = T.MathUtils.lerp(f.pitch, f.b, k);
        } else pitch = T.MathUtils.lerp(f.pitch, 1.28, k);
        radius = T.MathUtils.lerp(f.radius, site < 0 ? 1.08 : 58, k * k);
    } else {
        if (!f.entered) {
            enter(f.i, f.next);
            f.entered = true;
        }
        const p = 1 - smooth(2 * u - 1);
        if (site >= 0) {
            radius = 18 + 40 * p;
            pitch = T.MathUtils.lerp(landingPitch(site), 1.28, p);
            yaw = 0.54 - 0.3 * p;
        } else {
            radius = 3.4 - 2.31 * p;
            yaw = f.a;
            pitch = f.b;
        }
    }
    if (u === 1) flight = null;
}
let last = -Infinity,
    elapsed = 0;
const gate = 1.86,
    overlap = 0.36;
let path, saved;
function orbitPose(cam, w, h, a, b, r, offset) {
    cam.position.copy(vector(a, b, r));
    cam.lookAt(0, 0, 0);
    cam.fov =
        (2 * Math.atan(0.414 * Math.max(1, (h / w) * 0.92)) * 180) / Math.PI;
    cam.setViewOffset(
        w,
        h,
        w >= 761 ? -0.14 * w * offset : 0,
        w < 761 ? -0.036 * h * offset : 0,
        w,
        h
    );
    cam.updateMatrixWorld();
}
const highCamera = camera.clone();

function frame(t) {
    requestAnimationFrame(frame);
    const dt = clamp(t - last, 0, 42);
    if (!dirty && !flight && assembly === 1 && (paused || t - last < 32))
        return;
    if (!paused) elapsed += dt / 1000;
    if (flight) animate(dt);
    assembly = Math.min(1, assembly + dt / 3000);
    dirty = false;
    last = t;
    const orbit = site < 0,
        w = innerWidth,
        h = innerHeight,
        narrow = w < 761;
    const portrait = w / h < 0.85;
    const target = new T.Vector3(
        0,
        orbit
            ? 0
            : slugs[site] === "attilan"
            ? 7.9
            : portrait
            ? ["manhattan", "sinister"].includes(slugs[site])
                ? 6
                : 4.5
            : citySlugs.has(slugs[site]) && slugs[site] !== "denver"
            ? 5
            : slugs[site] === "killville"
            ? 4.6
            : 2.7,
        0
    );
    if (!orbit && !narrow)
        target.addScaledVector(vector(yaw - Math.PI / 2, 0, 1), radius * 0.16);
    const eye = vector(
        yaw,
        pitch,
        radius *
            (slugs[site] === "attilan"
                ? portrait
                    ? 1.97
                    : 1.29
                : !orbit && portrait
                ? slugs[site] === "sinister"
                    ? 1.84
                    : 1.55
                : slugs[site] === "manhattan"
                ? 1.38
                : ["sinister", "1602"].includes(slugs[site])
                ? 1.16
                : 1)
    ).add(target);
    camera.near = orbit ? 0.01 : 0.12;
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.fov = orbit
        ? (2 * Math.atan(0.414 * Math.max(1, (h / w) * 0.92)) * 180) / Math.PI
        : 48;
    camera.setViewOffset(
        w,
        h,
        orbit && !narrow ? -0.14 * w : 0,
        orbit && narrow ? -0.036 * h : 0,
        w,
        h
    );
    camera.updateMatrixWorld();
    if (orbit) {
        if (path) orbitPose(camera, w, h, yaw, pitch, radius, 1 - path.depth);
        wind(elapsed, assembly, !paused && !flight, camera.position);
        renderer.render(space, camera);
    } else {
        surface.userData.update(elapsed, camera, target);
        renderer.render(surface, camera);
        if (path && path.depth < 1 + overlap) {
            const u = (path.depth - 1) / overlap;
            orbitPose(
                highCamera,
                w,
                h,
                sites[site][1],
                sites[site][2],
                1.13 - 0.095 * u,
                0
            );
            wind(elapsed, 1, false, highCamera.position);
            blend(highCamera, 1 - T.MathUtils.smoothstep(u, 0, 1));
        }
    }
    const phase = flight
        ? "flight"
        : assembly < 1
        ? "formation"
        : orbit
        ? "orbit"
        : "surface";
    if (stage.dataset.phase !== phase) stage.dataset.phase = phase;
    const occupied = [];
    for (const { pin, point } of pins) {
        const visible =
            orbit &&
            !path &&
            !flight &&
            assembly === 1 &&
            point.dot(eye) > 1.12;
        if (visible) {
            const v = point.clone().project(camera);
            const x = ((v.x + 1) * w) / 2,
                y = ((1 - v.y) * h) / 2;
            if (
                x > 24 &&
                x < w - 24 &&
                y > 72 &&
                y < h - 155 &&
                !(narrow ? y < 192 : x < w * 0.36) &&
                !occupied.some(([a, b]) => Math.hypot(a - x, b - y) < 64)
            ) {
                occupied.push([x, y]);
                pin.hidden = false;
                pin.style.left = x - 23 + "px";
                pin.style.top = y - 23 + "px";
                continue;
            }
        }
        if (!pin.hidden) pin.hidden = true;
    }
}
const pointers = new Map();
// Log distance is additive, so reversing a pinch retraces its path even
// across multiple gestures. Lock the destination only at the approach gate.
function zoom(f, x = innerWidth / 2, y = innerHeight / 2) {
    if (flight || !Number.isFinite(f) || f <= 0) return;
    assembly = 1;
    dirty = true;
    if (!path) {
        if (site < 0) {
            if (radius * f >= gate) {
                radius = Math.min(5, radius * f);
                return;
            }
            const i = nearest(pins, camera, x, y);
            path = { i, yaw, pitch, depth: Math.log(gate / radius) / 0.58 };
        } else {
            if (radius * f <= 22) {
                radius = Math.max(7, radius * f);
                return;
            }
            path = {
                i: site,
                yaw: sites[site][1],
                pitch: sites[site][2],
                depth: 2 + Math.log(22 / radius) / 0.58,
                lowYaw: yaw,
                lowPitch: pitch,
            };
        }
    }
    const p = path;
    p.depth -= Math.log(f) / 0.58;
    const [, a, b] = sites[p.i];
    const u = clamp(p.depth, 0, 1),
        k = T.MathUtils.smoothstep(u, 0, 1);
    if (p.depth < 1) {
        if (site < 0 && !saved && p.depth > 0.48) saved = makeSite(p.i);
        if (site >= 0) {
            saved = surface;
            enter(-1, null);
        }
        const angle = a - p.yaw;
        yaw = p.yaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * k;
        pitch = T.MathUtils.lerp(p.pitch, b, k);
        radius = gate * Math.exp(-0.498 * p.depth);
        $("#tag").textContent = "Approaching · " + sites[p.i][0];
        if (p.depth <= 0) {
            radius = Math.min(5, gate * Math.exp(-0.58 * p.depth));
            path = null;
            dispose(saved);
            saved = null;
            $("#tag").textContent = tag;
        }
    } else {
        if (site < 0) {
            enter(p.i, saved || makeSite(p.i));
            saved = null;
        }
        const v = T.MathUtils.smoothstep(p.depth, 1, 2);
        radius = Math.max(
            7,
            22 * Math.exp((2 - p.depth) * (p.depth > 2 ? 0.58 : 1.08))
        );
        pitch = T.MathUtils.lerp(1.38, p.lowPitch ?? landingPitch(p.i), v);
        yaw = T.MathUtils.lerp(0.24, p.lowYaw ?? 0.54, v);
        if (p.depth >= 2) path = null;
    }
    $("#mist").style.opacity =
        path?.depth > 0
            ? 0.38 * Math.max(0, 1 - Math.abs(path.depth - 1.16) / 0.45)
            : 0;
    if (path) stage.dataset.approach = slugs[p.i];
    else delete stage.dataset.approach;
}
function turn(x, y) {
    if (flight || path) return;
    yaw += x;
    pitch = clamp(pitch + y, site < 0 ? -1.35 : 0.08, 1.4);
    dirty = true;
}
stage.onpointerdown = (e) => {
    if (pointers.size >= 2) return;
    if (e.target.closest("button") && e.pointerType === "mouse") return;
    if (!e.target.closest("button")) stage.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
        for (const id of [pointers.keys().next().value, e.pointerId])
            if (stage.hasPointerCapture(id) === false && e.isTrusted)
                stage.setPointerCapture(id);
    }
    pointers.set(e.pointerId, e);
};
stage.onpointercancel =
    stage.onpointerup =
    stage.onlostpointercapture =
        (e) => {
            if (
                e.type !== "lostpointercapture" ||
                !stage.hasPointerCapture(e.pointerId)
            )
                pointers.delete(e.pointerId);
        };
stage.onpointermove = (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 1)
        turn(
            (old.clientX - e.clientX) * 0.007,
            (e.clientY - old.clientY) * 0.006
        );
    else {
        const other = [...pointers.values()].find((p) => p !== e);
        const distance = (p) =>
            Math.max(
                1,
                Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY)
            );
        zoom(
            distance(old) / distance(e),
            (e.clientX + other.clientX) / 2,
            (e.clientY + other.clientY) / 2
        );
    }
};
stage.onwheel = (e) => {
    e.preventDefault();
    zoom(
        Math.exp(clamp(e.deltaY * (e.ctrlKey ? 0.01 : 0.001), -0.45, 0.45)),
        e.clientX,
        e.clientY
    );
};
$("#plus").onclick = () => zoom(0.83);
$("#minus").onclick = () => zoom(1.2);
back.onclick = () => travel(-1);
$("#notes").onclick = () => $("dialog").showModal();
addEventListener("keydown", (e) => {
    if ($("dialog").open || e.target === select) return;
    if (e.key === "Escape") travel(-1);
    if (e.key === "+" || e.key === "-") zoom(e.key === "+" ? 0.83 : 1.2);
    if (e.key.startsWith("Arrow"))
        turn(
            { ArrowRight: 0.15, ArrowLeft: -0.15 }[e.key] || 0,
            { ArrowDown: -0.15, ArrowUp: 0.15 }[e.key] || 0
        );
});
// Rasterize cloud noise once so zooming the veil stays a compositor operation.
const veil = $("#mist canvas"),
    ctx = veil.getContext("2d");
for (let size = 4; size <= 128; size *= 2) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const c = tile.getContext("2d");
    for (let x = 0; x < size; x++)
        for (let y = 0; y < size; y++) {
            c.fillStyle = "rgba(255,255,255," + Math.random() ** 3 + ")";
            c.fillRect(x, y, 1, 1);
        }
    ctx.globalAlpha = 1.7 / Math.sqrt(size);
    ctx.drawImage(tile, 0, 0, veil.width, veil.height);
}
function pause(value) {
    paused = value;
    $("#pause").textContent = paused ? "Resume motion" : "Pause motion";
    if (paused) {
        assembly = 1;
        if (flight) flight.elapsed = 1650;
    }
    dirty = true;
}
pause(paused);
reduced.onchange = () => pause(reduced.matches);
$("#pause").onclick = () => pause(!paused);
$("#replay").onclick = () => {
    if (flight) return;
    $("dialog").close();
    pause(false);
    travel(-1, true);
    assembly = 0;
    yaw = pitch = 0;
    radius = 3.4;
};
status.hidden = true;
if (embed) full.href = atlasURL(false);
function fromHash() {
    const i = slugs.indexOf(location.hash.slice(1));
    if (i < 0 && location.hash)
        history.replaceState(null, "", location.pathname + location.search);
    travel(i, true);
}
if (location.hash) fromHash();
addEventListener("hashchange", fromHash);
requestAnimationFrame(frame);
