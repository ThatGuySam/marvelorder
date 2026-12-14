import * as T from "three";
import { planet } from "./planet.js";
import { landscape } from "./lands.js";
import { city } from "./cities.js";
import { realms, realm } from "./realms.js";

const sites = [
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
        "Suspended metal rings mark a solitary refuge above the Plain of Worms.",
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
        "A neighborhood carried here from Earth, down to its streets and apartment blocks.",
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
const slugs = ["doombase", "herobase", "magneto", "village", "denver", "tower"];
const eras = sites.map(() => "1984");
const extras = [
    [
        "manhattan",
        "Manhattan",
        "Look across the East River for the bridge and Avengers Tower. Two New Yorks share this domain in Ultimate End.",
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
        "A crimson palace rises above the water, surrounded by a whole court of smaller spires.",
        "2015",
    ],
    [
        "2099",
        "2099",
        "High above the streets, Alchemax has its very own Avengers.",
        "2015",
    ],
    ...realms,
];
extras.forEach(([id, title, caption, era], i) => {
    sites.push([
        title,
        ((i * 2.39996 + Math.PI) % (2 * Math.PI)) - Math.PI,
        Math.asin(1 - (2 * (i + 0.5)) / extras.length),
        caption,
    ]);
    eras.push(era);
    slugs.push(id);
});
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
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    dirty = true;
}
resize();
addEventListener("resize", resize);
function makeSite(i) {
    const surface = new T.Scene(),
        slug = slugs[i];
    const model =
        i === 4 || (i >= 6 && i < 10)
            ? city(T, slug)
            : i < 6
            ? landscape(T, i)
            : realm(T, slug);
    const horizon =
        {
            manhattan: 0x9acdef,
            denver: 0xbbe2ff,
            technopolis: 0xffad58,
            sinister: 0xfa927d,
            2099: 0x553977,
            village: 0xffdcab,
            tower: 0xabeefa,
            magneto: 0xaa7296,
        }[slug] ?? (i < 6 ? 0xffbd80 : 0xb7bbcd);
    surface.fog = new T.FogExp2(horizon, 0.012);
    const sun = new T.DirectionalLight(0xffd09c, 3.2);
    sun.position.set(-18, 18, -20);
    sun.castShadow = true;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
    if (slug === "2099") {
        sun.color.setHex(0x9ea1ff);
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
    sun.shadow.mapSize.set(1024, 1024);
    surface.add(model, sun, new T.HemisphereLight(0xd8deff, 0x80504e, 1.6));
    if (slug === "sinister" || slug === "technopolis") {
        const fill = new T.DirectionalLight(
            slug === "sinister" ? 0xff8770 : 0xffdcac,
            2.3
        );
        fill.position.set(8, 5, 9);
        surface.add(fill);
    }
    const sky = new T.Mesh(
        new T.SphereGeometry(180, 40, 24),
        new T.ShaderMaterial({
            side: T.BackSide,
            depthWrite: false,
            vertexShader:
                "varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
            uniforms: { horizon: { value: new T.Color(horizon) } },
            fragmentShader: `varying vec3 ray; uniform vec3 horizon;
 void main(){
 vec3 d=normalize(ray);
 float sun=max(0.,dot(d,normalize(vec3(-.65,.21,-.73))));
 vec3 sky=mix(horizon,horizon*.23,smoothstep(.0,.23,d.y));
 sky=mix(sky,vec3(.032,.022,.071),smoothstep(.15,.8,d.y));
 gl_FragColor=vec4(sky+vec3(1.,.65,.36)*(.52*pow(sun,12.)+2.*pow(sun,500.)),1.);
 #include <colorspace_fragment>
 }`,
        })
    );
    surface.add(sky);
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
function enter(i, next) {
    dispose(surface);
    surface = next;
    site = i;
    history.replaceState(
        null,
        "",
        location.pathname + location.search + (i >= 0 ? "#" + slugs[i] : "")
    );
    if (i >= 0) {
        yaw = 0.54;
        pitch = 0.29;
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
        pitch = site < 0 ? flight.b : 0.29;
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
            pitch = 0.29 + 0.99 * p;
            yaw = 0.54 - 0.3 * p;
        } else {
            radius = 3.4 - 2.31 * p;
            yaw = f.a;
            pitch = f.b;
        }
    }
    if (u === 1) flight = null;
}
let last = -Infinity;
function frame(t) {
    requestAnimationFrame(frame);
    const dt = clamp(t - last, 0, 42);
    if (
        !dirty &&
        !flight &&
        assembly === 1 &&
        (site >= 0 || paused || t - last < 32)
    )
        return;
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
            : portrait
            ? site === 6 || site === 8
                ? 6
                : 4.5
            : site >= 6 && site <= 9
            ? 5
            : 2.7,
        0
    );
    if (!orbit && !narrow)
        target.addScaledVector(vector(yaw - Math.PI / 2, 0, 1), radius * 0.16);
    const eye = vector(
        yaw,
        pitch,
        radius * (!orbit && portrait ? 1.55 : 1)
    ).add(target);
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
    if (orbit) wind(paused ? 0 : t / 1000, assembly, !paused && !flight);
    renderer.render(orbit ? space : surface, camera);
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
            orbit && !flight && assembly === 1 && point.dot(eye) > 1.12;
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
function zoom(f) {
    if (flight) return;
    radius = site < 0 ? clamp(radius * f, 1.45, 5) : clamp(radius * f, 9, 42);
    dirty = true;
}
function turn(x, y) {
    if (flight) return;
    yaw += x;
    pitch = clamp(pitch + y, site < 0 ? -1.35 : 0.08, 1.4);
    dirty = true;
}
stage.onpointerdown = (e) => {
    if (e.target.closest("button")) return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
};
stage.onlostpointercapture = (e) => pointers.delete(e.pointerId);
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
        zoom(distance(old) / distance(e));
    }
};
stage.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(e.deltaY * 0.001));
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
    assembly = 0;
    yaw = pitch = 0;
    radius = 3.4;
};
status.hidden = true;
if (embed) full.href = atlasURL(false);
const fromHash = () => travel(slugs.indexOf(location.hash.slice(1)), true);
if (location.hash) fromHash();
addEventListener("hashchange", fromHash);
requestAnimationFrame(frame);
