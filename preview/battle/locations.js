import { remember, remembered, retired } from "./spoilers.js";
import * as T from "three";
import { comics, points, transcript } from "./atlas.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog");
const search = $('#list input[type="search"]');

export function pinPosition(p) {
    return p.position
        ? new T.Vector3(...p.position)
        : new T.Vector3().setFromSphericalCoords(
              1,
              Math.PI / 2 - p.lat * T.MathUtils.DEG2RAD,
              p.lon * T.MathUtils.DEG2RAD
          );
}

// A shared link never carries the sender’s spoiler choice.
export function locations({ pick, go, hide, share, invalidate, frameStart }) {
    let spoilers = false;
    let pending;
    const pins = [];
    const offered = () => (spoilers ? points : comics);

    function list() {
        const query = search.value.trim().toLowerCase();
        const rows = $("#rows");
        rows.replaceChildren();
        for (const p of offered()) {
            if (!(p.name + " " + p.group).toLowerCase().includes(query))
                continue;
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

    function consent(show, save = true) {
        const finished = retired();
        if (finished) show = true;
        else if (save) remember(show);
        spoilers = show;
        if (!show) hide();
        for (const group of document.querySelectorAll("[data-film]"))
            group.hidden = !show;
        for (const toggle of document.querySelectorAll("[data-consent]")) {
            toggle.hidden = finished;
            toggle.textContent = show
                ? "Hide film spoilers"
                : "Show film spoilers";
            toggle.ariaPressed = String(show);
            toggle.onclick = () => consent(!spoilers);
        }
        if (show) $("#speech").href = transcript;
        else $("#speech").removeAttribute("href");
        $("#count").textContent = offered().length;
        $("#pins").replaceChildren();
        pins.length = 0;
        for (const p of offered()) {
            const el = document.createElement("button");
            el.className = "pin" + (p.placement ? " film" : "");
            el.ariaLabel = p.name;
            if(p.id==="doomstadt")el.classList.add("capital");
            el.onclick = () => pick(p);
            el.hidden = true;
            $("#pins").append(el);
            pins.push({ p, el, pos: pinPosition(p) });
        }
        if (!show) search.value = "";
        list();
        invalidate();
    }

    function open(id) {
        for (const section of dialog.querySelectorAll(":scope > section"))
            section.hidden = section.id !== id;
        if (id === "list") {
            search.value = "";
            list();
        }
        const title = $("#" + id + " h2");
        title.id = id + "Title";
        dialog.setAttribute("aria-labelledby", title.id);
        dialog.classList.toggle("wide", id === "pair");
        if (!dialog.open) dialog.showModal();
        $("#dismiss").focus({ preventScroll: true });
        dialog.scrollTop = 0;
    }

    function guard(accept, decline) {
        if (!spoilers && retired()) consent(true, false);
        if (spoilers) return accept();
        pending = { accept, decline };
        if (frameStart()) {
            // A modal dialog opened on load can steal focus from the article.
            // Leave the reader in control until they interact with the frame.
            $("#frameGate").append($("#consent"));
            $("#frameGate").hidden = $("#consent").hidden = false;
            document.body.classList.add("awaiting");
            return;
        }
        open("consent");
    }

    function endPrompt() {
        if (!$("#frameGate").hidden) {
            dialog.append($("#consent"));
            $("#frameGate").hidden = $("#consent").hidden = true;
            document.body.classList.remove("awaiting");
        }
        const previous = pending;
        pending = null;
        dialog.close();
        return previous;
    }
    function dismiss() {
        endPrompt()?.decline?.();
    }
    dialog.oncancel = (e) => {
        e.preventDefault();
        dismiss();
    };
    $("#avoid").onclick = $("#dismiss").onclick = dismiss;
    $("#allow").onclick = () => {
        const previous = endPrompt();
        consent(true);
        previous.accept();
    };
    search.oninput = list;
    $("#index").onclick = () => open("list");
    $("#notes").onclick = $("#menuNotes").onclick = () => open("journal");
    $("#explore").onclick = $("#guideTitle").onclick = () => open("menu");
    $("#spoken").onclick = () => go("evidence", "names");
    for (const b of document.querySelectorAll("#menu [data-mode]"))
        b.onclick = () => go(b.dataset.mode);
    $("#clear").onclick = () => pick(null);
    $("#embed").onclick = () => share(true);
    $("#share").onclick = () => share(false);
    consent(retired() || remembered(), false);
    return { pins, guard, open, endPrompt };
}

export function locationCard(point) {
    const card = $("#detail");
    card.hidden = !point;
    $("#enterCity").hidden=point?.id!=="doomstadt";
    $("#cityError").hidden=true;
    $("#era").textContent = point ? point.group + " · Fan estimate" : "";
    $("#detail h2").textContent = point?.name || "";
    $("#detail p").textContent = point?.text || "";
    $("#placement").textContent = point?.placement || "";
    $("#placement").hidden = !point?.placement;
    const source = $("#detail a");
    source.textContent = point?.placement
        ? "Read the dialogue ↗"
        : "View source ↗";
    if (point) source.href = point.url;
    else source.removeAttribute("href");
}
