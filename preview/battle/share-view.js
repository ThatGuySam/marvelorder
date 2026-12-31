// Pure helpers for shared links and embeds. Nothing here touches the page.
const SITE = "https://marvelorder.com/battleworld/";
const FINISHES = ["gold", "color", "metal"];
const VIEWS = [
    "lights",
    "tabletop",
    "core",
    "phoenix",
    "impact",
    "ivory",
    "metal",
];
// Keep film names out of previews, address bars and embed snippets.
// The original hashes remain valid and still require consent on arrival.
const filmCodes = {
    "avalon-film": "film-1",
    "savage-land": "film-2",
    helios: "film-3",
};
export function readSlug(value) {
    return (
        Object.keys(filmCodes).find((id) => filmCodes[id] === value) ?? value
    );
}
const publicSlug = (value) =>
    Object.hasOwn(filmCodes, value) ? filmCodes[value] : value;
const EXPLORE = ["reconstruction", "evidence", "mystery", "cutaway"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STEP = /^(?:\d|[a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/;

// Six decimals stay well below 0.1 pixel at 12x, even on a 4K display.
const UNIT = 1e6;
const HALF_TURN = 3.141593;
const MAX_PITCH = 1.570796;
const MIN_ZOOM = 0.73;
const MAX_ZOOM = 12;
// The last number always has six decimals, so a cut-off link is detectable.
const POSE = /^(?:-?\d{1,2}(?:\.\d{1,6})?,){5}-?\d\.\d{6}$/;

// Adding zero turns -0 into 0.
const round = (v) => Math.round(v * UNIT) / UNIT + 0;
const trim = (v) => Math.trunc(v * UNIT) / UNIT + 0;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const wrap = (v) =>
    Math.abs(v) <= HALF_TURN ? v : Math.atan2(Math.sin(v), Math.cos(v));
// Match the pan limit in framing.js.
const focusLimit = (zoom) => Math.min(0.9, Math.max(0, 1 - 1 / zoom));
const inside = (x, y, limit) => Math.hypot(x, y) <= limit + 1e-9;

// Returns null if any value is missing or is not a finite number.
export function encodeCamera(camera) {
    const { yaw, pitch, roll, zoom, focus } = camera ?? {};
    const values = [yaw, pitch, roll, zoom, focus?.x, focus?.y];
    if (!values.every(Number.isFinite)) return null;

    const scale = round(clamp(zoom, MIN_ZOOM, MAX_ZOOM));
    const limit = focusLimit(scale);
    const distance = Math.hypot(focus.x, focus.y);
    const fit = distance > limit ? limit / distance : 1;
    let x = round(focus.x * fit);
    let y = round(focus.y * fit);
    // Rounding can step just outside the circle. Trim toward the center.
    if (!inside(x, y, limit)) {
        x = trim(focus.x * fit);
        y = trim(focus.y * fit);
    }
    return [
        round(wrap(yaw)),
        round(clamp(pitch, -MAX_PITCH, MAX_PITCH)),
        round(wrap(roll)),
        scale,
        x,
        y.toFixed(6),
    ].join(",");
}

export function decodeCamera(text) {
    if (typeof text !== "string" || !POSE.test(text)) return null;
    const [yaw, pitch, roll, zoom, x, y] = text
        .split(",")
        .map((v) => Number(v) + 0);
    if (
        Math.abs(yaw) > HALF_TURN ||
        Math.abs(pitch) > MAX_PITCH ||
        Math.abs(roll) > HALF_TURN ||
        zoom < MIN_ZOOM ||
        zoom > MAX_ZOOM ||
        !inside(x, y, focusLimit(zoom))
    )
        return null;
    return { yaw, pitch, roll, zoom, focus: { x, y } };
}

const matches = (pattern, v) =>
    typeof v === "string" && v.length <= 64 && pattern.test(v);

// Every value is checked against a safe set, so commas can stay readable.
export function projectURL({
    finish,
    pins = true,
    view,
    camera,
    location,
    explore,
    step,
    cut,
    embed,
    city,
    earlier,
} = {}) {
    const query = [];
    const named = VIEWS.includes(view);
    const pose = named ? null : encodeCamera(camera);
    if (named) query.push("view=" + view);
    query.push("finish=" + (FINISHES.includes(finish) ? finish : "gold"));
    // Named views hide pins by default, so always state the choice there.
    if (named || !pins) query.push("pins=" + (pins ? "1" : "0"));
    if (pose) query.push("pose=" + pose);
    if (EXPLORE.includes(explore)) query.push("explore=" + explore);
    if (matches(STEP, step)) query.push("step=" + publicSlug(step));
    if (Number.isInteger(cut) && cut >= 0 && cut <= 100)
        query.push("cut=" + (cut + 0));
    if (
        location === "doomstadt" &&
        typeof city === "string" &&
        /^[a-z0-9,.-]{1,90}$/.test(city)
    ) {
        query.push("city=" + city);
        if (earlier) query.push("tower=dark");
    }
    if (embed) query.push("embed=1");
    const hash = matches(SLUG, location) ? "#" + publicSlug(location) : "";
    return SITE + "?" + query.join("&") + hash;
}

const ENTITIES = {
    "&": "&amp;",
    '"': "&quot;",
    "'": "&#39;",
    "<": "&lt;",
    ">": "&gt;",
};
const escapeHTML = (text) =>
    String(text).replace(/[&"'<>]/g, (c) => ENTITIES[c]);

// The size attributes are a fallback for sites that remove inline styles.
export function embedMarkup(url) {
    const height = /[?&]explore=/.test(url) ? 650 : 460;
    return (
        '<iframe title="Battleworld" src="' +
        escapeHTML(url) +
        '" width="100%" height="' +
        height +
        '" loading="lazy" ' +
        'style="display:block;width:100%;height:auto;aspect-ratio:16/9;min-height:' +
        height +
        'px;border:0">' +
        "</iframe>"
    );
}
