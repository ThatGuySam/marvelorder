import { emptyPercent } from "./section.js";
import { embedMarkup, projectURL } from "./share-view.js";
import { needsSpoilers } from "./guides.js";

const $ = (s) => document.querySelector(s);
const palettes = {
    gold: ["white and gold", "#f6f5f2", "#deddda", "#c9c8c5", 0.45, 0.38],
    color: ["full color", "#123035", "#04090e", "#020305", 0.42, 0.43],
    metal: ["metal", "#514d4a", "#22232b", "#0b1018", 0.38, 0.24],
};

const scenes = {
    phoenix: "This camera follows the rise of a firebird on the night side.",
    impact: "This camera follows a shockwave across the night side.",
    lights: "Small clusters of lights trace the night side.",
    core: "Rows of ribs line the main opening.",
};

function detailFor(view, selected, guide) {
    if (selected)
        return selected.name + " is a suggested location on the globe.";
    if (guide?.comparison) {
        if (guide.reveal === 100)
            return "The earlier model placed a silver ledge on the back.";
        if (guide.reveal === 0)
            return "The new model places the silver ledge on the front.";
        return "Compare the earlier back with the current front. Look for the double stripe on the silver ledge.";
    }
    if (guide?.wall) {
        return (
            "A hypothetical slice with each wall spanning " +
            guide.wall +
            "% of the diameter, leaving " +
            emptyPercent(guide.wall) +
            "% empty."
        );
    }
    switch (guide?.name) {
        case "cutaway":
            return "The hollow and its depth are an artistic interpretation.";
        case "evidence":
            if (!guide.hatch)
                return "Three places named in the film. The pin positions are guesses.";
            return guide.step === "back"
                ? "Hatching marks the imagined far side of the model."
                : "The silver shelf, broken ribs and copper shoulder helped us match the references.";
        case "mystery":
            return "Two readings of the credits scene. The setting is unresolved.";
        case "reconstruction":
            return "A small turn of the front linked what looked like two separate cracks.";
        default:
            return (
                scenes[view] || "One globe carries three different finishes."
            );
    }
}

function frameDescription({ camera, view }, selected, guide, name, dots) {
    if (guide?.comparison) {
        if (guide.reveal === 100)
            return "Earlier back of the model. Two silver lines cross a shelf beside a turquoise opening.";
        if (guide.reveal === 0)
            return (
                "Today’s front in " +
                name +
                ". A stepped wall curves around the main opening."
            );
        return (
            "Earlier back on the left, current front in " +
            name +
            " on the right. A copper plate sits above the striped shelf."
        );
    }
    if (guide?.wall) {
        return (
            "A cross section of Battleworld in " +
            name +
            ". Layered rock surrounds an opening spanning " +
            emptyPercent(guide.wall) +
            "% of the diameter."
        );
    }
    const close = (camera?.zoom || 1) > 1.5 || Object.hasOwn(scenes, view);
    let alt =
        (close ? "Close view of" : "Globe of") +
        " Battleworld in " +
        name +
        ".";
    const labels = (guide?.marks || [])
        .filter(({ el }) => !el.hidden)
        .map(({ el }) => el.ariaLabel || el.textContent);
    if (guide?.name === "cutaway" && guide.cut && !guide.underRim) {
        alt +=
            " A section through the shell shows the artist’s interpretation of its layers.";
    } else if (guide?.underRim || view === "core") {
        alt += " Ribs of rock stand in front of a glowing cavity.";
    } else if (
        guide?.hatch &&
        guide.step === "back" &&
        Math.cos(camera?.yaw ?? Math.PI) < -0.7
    ) {
        alt += " Diagonal lines cross the imagined far side.";
    } else if (labels.length) {
        alt += " Map labels read " + labels.join(", ") + ".";
    } else if (selected && dots) {
        alt +=
            " The view is shared with the suggested location of " +
            selected.name +
            ".";
    } else if (!guide && dots) alt += " Dots mark possible locations.";
    return alt;
}

export function describe(state, selected, guide, dots = 0) {
    if (state.city && state.earlier)
        return {
            summary: "Doomstadt · Earlier tower study",
            caption:
                "Film spoilers. The dark Latverian tower on the same city plan as our Battleworld reconstruction. AI-assisted fan study by MarvelOrder. Not affiliated with Marvel.",
            alt: "Doomstadt at dusk. Cool lamps shine up the tower terrace and window lights trace the streets around it.",
        };
    if (state.city)
        return {
            summary: "Doomstadt · Film spoilers",
            caption:
                "Film spoilers. Doomstadt on Battleworld, inspired by Avengers: Doomsday and Secret Wars. AI-assisted fan reconstruction by MarvelOrder. Not affiliated with Marvel.",
            alt:
                {
                    skyline:
                        "A pale tower rises above a circle of walls, domes and woods in the mountains.",
                    tower: "Doomstadt Tower rises over the domes and ramparts of the city.",
                    jewel: "The tower’s glowing circular jewel above the rooftops of Doomstadt.",
                    gate: "A tree-lined avenue leads from the main gate to the flared base of the tower.",
                    crown: "An illuminated rose window cut into the two marble faces of Doomstadt Tower.",
                    court: "An empty gold throne framed by carved marble and amber windows above seven broad steps.",
                    garden: "The World Tree and two memorial pools behind the palace.",
                    market: "Doomstadt’s market square with a clock, three copper cupolas and a fountain.",
                    arena: "A tiered oval arena ringed by open arcades near the southwest wall of Doomstadt.",
                    map: "Four gates and avenues radiate from the tower at the heart of a circular city.",
                }[state.city] ||
                (state.city.startsWith("court,")
                    ? "An angled view inside Doomstadt’s white and gold throne room."
                    : "A view of the 3D reconstruction of Doomstadt on Battleworld."),
        };
    const spoiler =
        !!selected?.placement || needsSpoilers(guide?.name, guide?.step);
    const name = guide?.reveal === 100 ? "metal" : palettes[state.finish][0];
    const summary = guide?.title || selected?.name || "Battleworld";
    return {
        summary:
            summary +
            " · " +
            name +
            (spoiler ? " · Film spoilers" : ""),
        caption:
            (spoiler ? "Film spoilers. " : "") +
            "Battleworld in " +
            name +
            ". " +
            detailFor(state.view, selected, guide) +
            " AI-assisted fan reconstruction by MarvelOrder. Not affiliated with Marvel.",
        alt: frameDescription(state, selected, guide, name, dots),
    };
}

// Read the framebuffer on the same turn as the draw. This avoids keeping
// a second WebGL buffer alive for every reader just to allow still exports.
function still(canvas, { frame, cx, cy, radius, pins, guide, finish }) {
    const { left, top, width, height } = frame;
    const shot = document.createElement("canvas");
    const ratio = Math.min(
        canvas.width / innerWidth,
        4096 / Math.max(width, height)
    );
    shot.width = Math.round(width * ratio);
    shot.height = Math.round(height * ratio);
    const ctx = shot.getContext("2d");
    ctx.scale(ratio, ratio);
    const [, a, b, c, x, y] = palettes[finish];
    ctx.save();
    ctx.scale(width, height);
    const sky = ctx.createRadialGradient(x, y, 0, x, y, 0.84);
    sky.addColorStop(0, a);
    sky.addColorStop(0.68, b);
    sky.addColorStop(1, c);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1, 1);
    ctx.restore();
    ctx.save();
    ctx.translate(-left, -top);
    ctx.drawImage(canvas, 0, 0, innerWidth, innerHeight);
    function label(text, px, py, center = true) {
        ctx.font = "600 13px system-ui";
        const w = Math.min(width, ctx.measureText(text).width + 16);
        px = Math.min(
            left + width - w,
            Math.max(left, px - (center ? w / 2 : 0))
        );
        ctx.fillStyle = "#0b141bec";
        ctx.beginPath();
        ctx.roundRect(px, py - 13, w, 26, 9);
        ctx.fill();
        ctx.fillStyle = "#fff8e9";
        ctx.fillText(text, px + 8, py + 4, Math.max(1, w - 16));
    }
    if (guide?.comparison) {
        const side = radius / 0.47515;
        const split = cx + (guide.reveal / 100 - 0.5) * side;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, side * 0.484, 0, Math.PI * 2);
        ctx.clip();
        ctx.beginPath();
        ctx.rect(
            cx - side / 2,
            cy - side / 2,
            (side * guide.reveal) / 100,
            side
        );
        ctx.clip();
        ctx.drawImage(
            $("#archive img"),
            cx - side / 2,
            cy - side / 2,
            side,
            side
        );
        if (guide.reveal > 0 && guide.reveal < 100) {
            ctx.fillStyle = "white";
            ctx.fillRect(split - 1, cy - radius, 2, radius * 2);
        }
        ctx.restore();
        if (guide.reveal) label("Earlier back", left + 8, top + 23, false);
        if (guide.reveal < 100)
            label("Current front", left + width - 65, top + 23);
    }
    if (guide?.wall) label(emptyPercent(guide.wall) + "% empty", cx, cy);
    for (const { el } of pins) {
        if (el.hidden || !el.isConnected) continue;
        const box = el.getBoundingClientRect();
        const x = box.x + box.width / 2,
            y = box.y + box.height / 2;
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffc566";
        ctx.fill();
        ctx.strokeStyle = "#281c12";
        ctx.stroke();
        if (el.classList.contains("on")) label(el.ariaLabel, x, y - 24);
    }
    for (const { el, point } of guide?.marks || []) {
        if (el.hidden) continue;
        const box = el.getBoundingClientRect();
        const callout = el.classList.contains("callout");
        const x = box.x + box.width / 2,
            y = box.y + box.height / 2;
        if (callout) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(x, y, 1, box.height / 2 + 17);
        }
        label(el.ariaLabel || el.textContent || point.name, x, y);
    }
    label(
        "marvelorder.com  ·  Not affiliated with Marvel",
        left + width / 2,
        top + height - 19
    );
    ctx.restore();
    return shot;
}

let previewURL,
    generation = 0;
export function clearStill() {
    generation++;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = null;
    $("#preview img").removeAttribute("src");
    $("#download").hidden = true;
}

export function preparePublisher(state, selected, guide, embedFirst) {
    clearStill();
    const current = generation;
    const url = projectURL(state);
    const html = embedMarkup(projectURL({ ...state, embed: true }));
    const { summary } = describe(state, selected, guide);
    const box = $("#code"),
        feedback = $("#copyStatus");
    $("#shareSummary").textContent = summary;
    function describeFrame(dots) {
        const { caption, alt } = describe(state, selected, guide, dots);
        $("#description").textContent = alt;
        $("#caption").textContent = caption;
        $("#preview img").alt = alt;
        copy("#copyCaption", caption, "Caption");
        copy("#copyAlt", alt, "Image description");
    }
    $("#publisher details").open = false;
    feedback.textContent = "";
    function put(text, name) {
        box.value = text;
        box.ariaLabel = name;
        box.rows = text === html ? 4 : 2;
    }
    put(embedFirst ? html : url, embedFirst ? "Embed code" : "View link");
    function copy(id, text, name) {
        $(id).onclick = async () => {
            put(text, name);
            try {
                await navigator.clipboard.writeText(text);
                feedback.textContent = name + " copied.";
            } catch {
                box.focus();
                box.select();
                box.setSelectionRange(0, text.length);
                feedback.textContent = "Use Copy on the selected text.";
            }
        };
    }
    copy("#copyLink", url, "View link");
    copy("#copyEmbed", html, "Embed code");
    describeFrame(0);
    return async (canvas, layout) => {
        try {
            if (generation !== current) return;
            describeFrame(layout.pins.filter(({ el }) => !el.hidden).length);
            const image = still(canvas, {
                ...layout,
                guide,
                finish: state.finish,
            });
            const blob = await new Promise((resolve) => image.toBlob(resolve));
            if (generation !== current) return;
            if (!blob) throw Error("No image data");
            previewURL = URL.createObjectURL(blob);
            $("#preview img").src = previewURL;
            $("#download").href = previewURL;
            $("#download").hidden = false;
        } catch {
            feedback.textContent =
                "Still unavailable. The link and embed still work.";
        }
    };
}
