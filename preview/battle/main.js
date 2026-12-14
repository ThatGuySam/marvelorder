import * as T from "three";
import { planet } from "./planet.js";
import { landscape } from "./lands.js";
import { bake } from "./payload.js";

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
    model,
    alt,
    flight,
    revision = 0,
    dirty = true;
const slugs = ["doombase", "herobase", "magneto", "village", "denver", "tower"];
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
    surface = new T.Scene();
    model = landscape(T, i);
    surface.fog = new T.FogExp2(0xffbd80, 0.009);
    const sun = new T.DirectionalLight(0xffd09c, 3.2);
    sun.position.set(-18, 18, -20);
    sun.castShadow = true;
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
    const sky = new T.Mesh(
        new T.SphereGeometry(180, 40, 24),
        new T.ShaderMaterial({
            side: T.BackSide,
            depthWrite: false,
            vertexShader:
                "varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
            fragmentShader: `varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 float sun=max(0.,dot(d,normalize(vec3(-.65,.21,-.73))));
 vec3 sky=mix(vec3(1.,.51,.22),vec3(.48,.12,.17),smoothstep(.0,.23,d.y));
 sky=mix(sky,vec3(.032,.022,.071),smoothstep(.15,.8,d.y));
 gl_FragColor=vec4(sky+vec3(1.,.65,.36)*(.52*pow(sun,12.)+2.*pow(sun,500.)),1.);
 #include <colorspace_fragment>
 }`,
        })
    );
    surface.add(sky);
}
function clearAlt() {
    ++revision;
    alt?.dispose();
    alt = null;
    stage.querySelectorAll(".alt").forEach((c) => c.remove());
    renderer.domElement.hidden = false;
    status.hidden = true;
    dirty = true;
}
async function compare() {
    clearAlt();
    const id = revision;
    if (!select.selectedIndex || site < 0) return;
    status.textContent = "Loading " + select.value + "…";
    status.hidden = false;
    const c = document.createElement("canvas");
    c.className = "alt";
    try {
        const lib = await (select.selectedIndex === 1
            ? import("./babylon.js")
            : import("./playcanvas.js"));
        if (id !== revision) return;
        stage.append(c);
        const engine = await lib.create(c, bake(T, model));
        if (id !== revision) {
            engine.dispose();
            c.remove();
            return;
        }
        alt = engine;
        renderer.domElement.hidden = true;
        status.hidden = true;
        dirty = true;
    } catch (e) {
        console.error(e);
        if (id === revision) {
            clearAlt();
            select.selectedIndex = 0;
            status.textContent = "Renderer unavailable. Using Three.js.";
            status.hidden = false;
            setTimeout(() => {
                if (revision === id + 1) status.hidden = true;
            }, 3000);
        }
    }
}
select.onchange = compare;
function enter(i) {
    clearAlt();
    surface?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh || o.isLight) o.dispose?.();
    });
    surface = model = null;
    site = i;
    history.replaceState(
        null,
        "",
        location.pathname + location.search + (i >= 0 ? "#" + slugs[i] : "")
    );
    if (i >= 0) {
        makeSite(i);
        yaw = 0.54;
        pitch = 0.29;
        radius = 18;
        compare();
    } else {
        yaw = 0;
        pitch = 0;
        radius = 3.4;
    }
    $("#tag").textContent = i < 0 ? tag : "BATTLEWORLD　/　SITE " + number(i);
    $("h1").textContent = i < 0 ? heading : sites[i][0];
    $("#copy").textContent = i < 0 ? intro : sites[i][3];
    back.hidden = $("label").hidden = i < 0;
    pins.forEach(({ item }, j) =>
        item.toggleAttribute("aria-current", j === i)
    );
    if (i >= 0)
        pins[i].item.scrollIntoView({ inline: "nearest", block: "nearest" });
    dirty = true;
}
function travel(i) {
    if (i === site) return;
    if (reduced.matches) {
        flight = null;
        $("#mist").style.opacity = 0;
        enter(i);
        return;
    }
    const [_, a, b] = sites[i < 0 ? site : i];
    const delta = a - yaw;
    flight = {
        i,
        start: performance.now(),
        yaw,
        pitch,
        radius,
        turn: Math.atan2(Math.sin(delta), Math.cos(delta)),
        b,
    };
}
function animate(t) {
    const f = flight;
    const u = clamp((t - f.start) / 1650, 0, 1);
    const smooth = (x) => x * x * (3 - 2 * x);
    const k = smooth(Math.min(u * 2, 1));
    $("#mist").style.opacity = smooth(
        clamp((0.32 - Math.abs(u - 0.5)) / 0.24, 0, 1)
    );
    $("#mist svg").style.transform =
        "scale(" + (1 + 2 * u * u) + ") translateX(" + -6 * u + "%)";
    if (u < 0.5) {
        if (site < 0) {
            yaw = f.yaw + f.turn * k;
            pitch = T.MathUtils.lerp(f.pitch, f.b, k);
        } else pitch = T.MathUtils.lerp(f.pitch, 1.28, k);
        radius = T.MathUtils.lerp(f.radius, site < 0 ? 1.08 : 58, k * k);
    } else {
        if (!f.entered) {
            enter(f.i);
            f.entered = true;
        }
        const p = 1 - smooth(2 * u - 1);
        if (site >= 0) {
            radius = 18 + 40 * p;
            pitch = 0.29 + 0.99 * p;
            yaw = 0.54 - 0.3 * p;
        } else {
            radius = 3.4 - 2.31 * p;
            yaw = f.yaw * p;
            pitch = f.b * p;
        }
    }
    if (u === 1) flight = null;
}
let last = -Infinity;
function frame(t) {
    requestAnimationFrame(frame);
    if (!dirty && !flight && (site >= 0 || reduced.matches || t - last < 66))
        return;
    if (flight) animate(t);
    dirty = false;
    last = t;
    const orbit = site < 0,
        w = innerWidth,
        h = innerHeight,
        narrow = w < 761;
    const portrait = w / h < 0.85;
    const target = new T.Vector3(0, orbit ? 0 : portrait ? 4.5 : 2.7, 0);
    if (!orbit && !narrow)
        target.addScaledVector(vector(yaw - Math.PI / 2, 0, 1), radius * 0.16);
    const eye = vector(
        yaw,
        pitch,
        radius * (!orbit && portrait ? 1.55 : 1)
    ).add(target);
    if (alt) {
        alt.draw(eye.toArray(), target.toArray(), 48);
        return;
    }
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
    wind(t / 1000);
    renderer.render(orbit ? space : surface, camera);
    for (const { pin, point } of pins) {
        pin.hidden = !orbit || !!flight || point.dot(eye) < 1.12;
        if (!pin.hidden) {
            const v = point.clone().project(camera);
            pin.style.left = ((v.x + 1) * w) / 2 - 23 + "px";
            pin.style.top = ((1 - v.y) * h) / 2 - 23 + "px";
        }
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
status.hidden = true;
const fromHash = () => enter(slugs.indexOf(location.hash.slice(1)));
if (location.hash) fromHash();
addEventListener("hashchange", () => {
    flight = null;
    $("#mist").style.opacity = 0;
    fromHash();
});
requestAnimationFrame(frame);
