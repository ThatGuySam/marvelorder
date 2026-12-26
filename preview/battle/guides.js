import { emptyPercent, modeledWall, slicePose } from "./section.js";
import { points, spoken } from "./atlas.js";
import { renderMystery, story } from "./mystery.js";
import { poses } from "./framing.js";

const $ = (s) => document.querySelector(s);
const names = {
    reconstruction: "Reconstruction",
    evidence: "Evidence overlay",
    mystery: "The mystery",
    cutaway: "Cutaway",
};

export function guideName(value) {
    return Object.hasOwn(names, value) ? value : null;
}

export function needsSpoilers(name, step) {
    return name === "mystery" || (name === "evidence" && isSpoken(step));
}

const isSpoken = (step) =>
    step === "names" || spoken.some(({ id }) => id === step);
const review =
    "https://github.com/ThatGuySam/marvelorder/blob/main/docs/research/battleworld-v2.md";

// Points are in the model's frame, in radii. The shelf's reflection
// shifts when the camera moves. Attach the label to the plate itself.
const landmarks = [
    {
        id: "ledge",
        name: "Twin stripes",
        position: [0.295, 0.272, 0.925],
        text: "Two reflections cross a single shelf in the metal reference. Switch finishes to follow its pointed tip.",
        link: "#how-the-views-line-up",
    },
    {
        id: "ribs",
        name: "Broken ribs",
        position: [-0.365, 0.185, 0.814],
        text: "Pale uprights line the opening. We built two rows with gaps. The pictures leave their depth open.",
        link: "#what-the-video-adds",
    },
    {
        id: "copper",
        name: "Copper shoulder",
        position: [0.782, 0.307, 0.515],
        text: "The bronze patch sits above the ledge in the metal view. It helped us line up the plates. The lower bend is still uncertain.",
        link: "#landmark-checks",
    },
];

function element(parent, tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
}

function button(parent, text, onclick, cls) {
    const b = element(parent, "button", text, cls);
    b.onclick = onclick;
    return b;
}

function source(parent, label, href) {
    const a = element(parent, "a", label + " ↗");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
}

function mark(view, point, label, action, active) {
    const el = action
        ? button($("#annotations"), label, action)
        : element($("#annotations"), "span", label);
    el.className = "annotation" + (active ? " selected" : "");
    if (action) el.ariaLabel = point.name;
    if (point.position) el.classList.add("callout");
    el.hidden = true;
    view.marks.push({ point, el });
}

function reconstruction(root, view, { go, changed, pair }) {
    const { step } = view;
    const split = /^split-(100|\d{1,2})$/.exec(step);
    view.finish = "metal";
    if (step === "turn") {
        view.pose = poses.tabletop;
        element(root, "h2", "A turn of 20°");
        element(
            root,
            "p",
            "The metal view fits here, close to the front. We merged two pairs of plate ends and took the second hook off the back."
        );
        const actions = element(root, "div", "", "actions");
        button(actions, "Compare again", () => go("reconstruction"));
        button(
            actions,
            "See the back",
            () => go("evidence", "back"),
            "primary"
        );
        return;
    }
    // Old and new renders have the same fitted radius. Keep the camera
    // fixed until the reader leaves the comparison for the live turn.
    view.locked = true;
    view.comparison = true;
    $("#comparison").hidden = false;
    const archive = $("#archive img");
    if (!archive.hasAttribute("src")) archive.src = "earlier-back.jpg";
    $("#stripe").hidden = !!split;
    $("#divider").hidden = !split;
    $("#compareLabels").lastElementChild.hidden = !split;
    const range = $("#divider input");
    function reveal(value) {
        view.reveal = Number(value);
        $("#comparison").style.setProperty("--split", value + "%");
        range.value = value;
        range.ariaValueText = value + "% earlier back";
        if (split) view.step = "split-" + value;
    }
    reveal(split ? split[1] : "100");
    range.oninput = () => {
        reveal(range.value);
        changed();
    };
    const match = () => go("reconstruction", "split-50");
    $("#stripe").onclick = match;
    if (split) {
        element(root, "h2", "The same shelf?");
        element(
            root,
            "p",
            "Drag the line. Follow the two silver bands and the copper plate above them. Try another finish on the right."
        );
    } else {
        view.step = "earlier";
        element(root, "h2", "The crack we drew twice");
        element(
            root,
            "p",
            "Our first model put this silver ledge on the back. Tap the two bright stripes to see where it went."
        );
    }
    const actions = element(root, "div", "", "actions");
    button(actions, "Both stills", pair);
    button(
        actions,
        split ? "See the turn" : "Reveal the match",
        split ? () => go("reconstruction", "turn") : match,
        "primary"
    );
}

function evidence(root, view, { go }) {
    const step = view.step;
    const names = isSpoken(step);
    const back = step === "back";
    const next = (id) => () => go("evidence", id);
    const bar = element(root, "div", "", "actions tabs");
    for (const [id, title, on] of [
        ["ledge", "Landmarks", !back && !names],
        ["back", "Far side", back],
        ["names", "Film names", names],
    ]) {
        const b = button(bar, title, next(id));
        b.ariaPressed = String(on);
    }
    view.hatch = !names;
    if (back) {
        view.finish = "color";
        view.pose = [180, 0, 0];
        element(root, "h2", "Beyond the photos");
        const p = element(root, "p");
        element(p, "span", "", "hatchKey").ariaHidden = "true";
        p.append(
            "Stripes mark our invented far side. We continued the smaller faults here. Turn the globe to find the edge of the hatching. "
        );
        source(p, "Method", review + "#how-the-views-line-up");
    } else if (names) {
        view.finish = "color";
        view.pose = [25, 14, 0];
        const selected = spoken.find((p) => p.id === step);
        for (const p of spoken) {
            mark(
                view,
                p,
                p.id === "helios" ? "Helios" : p.name,
                next(p.id),
                p === selected
            );
        }
        element(root, "h2", selected?.name || "Three spoken places");
        const p = element(
            root,
            "p",
            selected
                ? selected.text + " " + selected.placement + " "
                : "Reed names these places. We chose all three positions. Tap a name to see why. "
        );
        source(p, "Dialogue", spoken[0].url);
    } else {
        view.finish = "metal";
        const active = landmarks.find((p) => p.id === step) || landmarks[0];
        view.step = active.id;
        for (const [i, p] of landmarks.entries())
            mark(view, p, String(i + 1), next(p.id), p === active);
        const i = landmarks.indexOf(active);
        element(root, "h2", i + 1 + ". " + active.name);
        const p = element(root, "p", active.text + " ");
        source(p, "Notes", review + active.link);
    }
}

function study(root, view, { go, changed }, wall) {
    view.locked = true;
    view.pose = slicePose;
    const label = element($("#annotations"), "strong", "", "voidLabel");
    view.readout = label;
    element(root, "h2", "How hollow could it be?");
    element(
        root,
        "p",
        "We hid the far wall. Change the thickness of each side to see how much of the diameter stays open. We chose " +
            modeledWall +
            "% per side."
    );
    const bar = element(root, "label", "", "depth");
    element(bar, "span", "Wall");
    const input = element(bar, "input");
    input.type = "range";
    input.min = 20;
    input.max = 40;
    input.step = 0.5;
    input.value = wall;
    input.ariaLabel = "Thickness of each shell wall";
    const output = element(bar, "output");
    const update = () => {
        view.wall = Number(input.value);
        view.step = "study-" + 2 * view.wall;
        output.textContent = view.wall + "%";
        input.ariaValueText =
            output.textContent +
            " per wall, " +
            emptyPercent(view.wall) +
            "% empty";
        label.textContent = emptyPercent(view.wall) + "%";
        label.ariaLabel = emptyPercent(view.wall) + "% empty";
    };
    update();
    input.oninput = () => {
        update();
        changed();
    };
    const actions = element(root, "div", "", "actions");
    button(actions, "Our model", () => {
        input.value = modeledWall;
        input.oninput();
    });
    button(
        actions,
        "Back to globe",
        () => go("cutaway", "slice", view.cut),
        "primary"
    );
}

function cutaway(root, view, { go, changed }) {
    view.finish = "color";
    const width = /^study-([4-7]\d|80)$/.exec(view.step);
    if (width || view.step === "study")
        return study(
            root,
            view,
            { go, changed },
            width ? Number(width[1]) / 2 : modeledWall
        );
    const underneath = view.step === "rim";
    const face = view.step === "face";
    view.step = underneath ? "rim" : face ? "face" : "slice";
    view.pose = face ? [-53, 9, 0] : [-21, 0, 0];
    if (underneath) {
        view.pose = poses.core;
        view.zoom = 2.72;
        view.underRim = true;
        element(root, "h2", "Under the lip");
        element(
            root,
            "p",
            "Turn a little to see the two rows of ribs slide past the light. We imagined an open space behind them."
        );
        button(
            root,
            "Return to slice",
            () => go("cutaway", "slice", view.cut),
            "primary"
        );
        return;
    }
    element(root, "h2", "A possible interior");
    const p = element(
        root,
        "p",
        "Shadows suggest depth. We chose a hollow spanning 45% of the diameter. "
    );
    source(p, "How we chose", review + "#how-deep-is-the-opening");
    const label = element(root, "label", "", "depth");
    element(label, "span", "Slice");
    const range = element(label, "input");
    range.type = "range";
    range.min = 0;
    range.max = 100;
    range.value = view.cut;
    range.ariaLabel = "Slice depth";
    const output = element(label, "output");
    function setDepth() {
        view.cut = Number(range.value);
        output.textContent =
            view.cut === 0
                ? "Intact"
                : view.cut === 100
                ? "Full"
                : view.cut + "%";
        range.ariaValueText = output.textContent;
    }
    setDepth();
    range.oninput = () => {
        setDepth();
        changed();
    };
    const actions = element(root, "div", "", "actions");
    button(actions, "Under the rim", () => go("cutaway", "rim", view.cut));
    button(actions, "Isolate slice", () => go("cutaway", "study", view.cut));
    button(
        actions,
        face ? "See the edge" : "Face the cut",
        () => go("cutaway", face ? "slice" : "face", view.cut),
        "primary"
    );
}

function mystery(root, view, { go }) {
    view.finish = "color";
    if (!Object.hasOwn(story, view.step)) view.step = "start";
    const advance = (step) => go("mystery", step);
    renderMystery(root, view.step, {
        advance,
        show(where, labels) {
            const both = where === "both";
            for (const [i, id] of ["savage-land", "greenland"].entries()) {
                const point = points.find((p) => p.id === id);
                if (both || where === id) {
                    if (!both) view.pose = [-point.lon, point.lat, 0];
                    if (labels) {
                        mark(view, point, point.name);
                    } else {
                        const [label, target] = story.start.actions[i];
                        mark(view, { ...point, name: label }, "AB"[i], () =>
                            advance(target)
                        );
                    }
                }
            }
            if (both) view.pose = [35, 22, 0];
        },
    });
}

export function clearGuide() {
    $("#comparison").hidden = true;
    $("#annotations").replaceChildren();
    $("#guideBody").replaceChildren();
    $("#guide").hidden = true;
    delete document.body.dataset.guide;
    document.body.classList.remove("locked");
}

export function renderGuide(name, step, cut, actions) {
    clearGuide();
    const title = names[name];
    const view = {
        name,
        title,
        step,
        marks: [],
        pose: [0, 0, 0],
        zoom: 1,
        cut: name === "cutaway" ? cut ?? 88 : undefined,
    };
    document.body.dataset.guide = name;
    $("#guide").hidden = false;
    $("#guideTitle").textContent = title;
    ({ reconstruction, evidence, mystery, cutaway })[name](
        $("#guideBody"),
        view,
        actions
    );
    document.body.classList.toggle("locked", !!view.locked);
    return view;
}
