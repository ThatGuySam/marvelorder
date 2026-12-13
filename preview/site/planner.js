import { mountSchedule } from "./schedule.js";
import { titles, saveTitles } from "./watch.js";
import { name, titlePath, liveRows } from "./routes.js";
import { timelineURL, limit } from "./share.js";
import { mountAccount } from "./account.js";
import "./localforage.js";

const $ = (s) => document.querySelector(s);
const minutes = JSON.parse($("main").dataset.minutes);
const store = window.localforage;
const seenKey = (r) => "seen-" + r.tmdb.split("/")[1];
const seen = new Set();
// Editorial weights, not a studio checklist. Order controls placement, not priority.
// Each threshold introduces one more film, even on a very slow scrub.
const films = [
    [36657, 0.83, 0.95, "Meet the original X-Men"],
    [36658, 0.51, 0.67, "Follow the original team"],
    [49538, 0.25, 0.43, "Meet the younger cast"],
    [127585, 0.64, 0.79, "Connect both casts"],
    [263115, 0.08, 0.23, "Follow Logan’s story"],
    [24428, 0.33, 0.11, "See the Avengers assemble"],
    [99861, 0.12, 0.03, "Meet Vision"],
    [271110, 0.39, 0.31, "See the team split"],
    [284052, 0.19, 0.48, "Meet Doctor Strange"],
    [299536, 0.57, 0.55, "Revisit the Avengers"],
    [299534, 0.72, 0.73, "Finish the double feature"],
    [634649, 0.45, 0.61, "Explore parallel worlds"],
    [453395, 0.78, 0.89, "Learn about incursions"],
    [505642, 0.04, 0.17, "Return to Wakanda"],
    [533535, 0.61, 0.83, "Catch up with the mutants"],
    [822119, 0.68, 0.37, "Follow Sam Wilson"],
    [986056, 0.89, 0.77, "Meet the new team"],
    [617126, 0.96, 0.85, "Meet the Fantastic Four"],
];
const doom = [1003596, 1, 1, "Your starting point"];
const modePlans = {
    before: [...films, [...doom.slice(0, 3), "Your destination"]],
    after: [doom, ...films],
};
const updateSchedule = mountSchedule($("#schedule"));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let mode = "before",
    list = [],
    catalog = [],
    bySlug;
const choices = { before: new Map(), after: new Map() };
const message = (text) => ($("#notice").textContent = text);
const node = (tag, parent, text, cls) => {
    const e = document.createElement(tag);
    e.textContent = text || "";
    e.className = cls || "";
    parent.append(e);
    return e;
};
function button(parent, label, click, cls) {
    const b = node("button", parent, label, cls);
    b.onclick = click;
    return b;
}
function persist(next) {
    try {
        saveTitles(next);
        list = [...new Set(next)];
        render();
        return true;
    } catch {
        message("Your list couldn’t be saved. Check browser storage.");
        return false;
    }
}
const watched = (r) => seen.has(seenKey(r));
function card(parent, r, reason, action, run) {
    const wrap = node("div", parent, "", "pick");
    wrap.dataset.id = r.slug;
    const logo = button(
        wrap,
        r.logo ? "" : watched(r) ? "✓" : "Seen?",
        async () => {
            const key = seenKey(r),
                next = !seen.has(key);
            logo.disabled = true;
            try {
                await store.setItem(key, next);
                if (next) seen.add(key);
                else seen.delete(key);
                render();
            } catch {
                message("Seen history couldn’t be saved.");
                logo.disabled = false;
            }
        },
        "logo"
    );
    logo.setAttribute(
        "aria-label",
        "Seen " + name(r) + (r.type === "tv" ? " (whole series)" : "")
    );
    logo.setAttribute("aria-pressed", watched(r));
    if (r.logo) {
        const img = node("img", logo);
        img.alt = "";
        img.src = r.logo;
        img.loading = "lazy";
    }
    const info = button(
        wrap,
        name(r) + " ⓘ",
        () => {
            const d = $("dialog");
            d.querySelector("h2").textContent = name(r);
            d.querySelector("p").textContent = r.description || reason;
            d.querySelector("a").href = titlePath(r);
            d.showModal();
        },
        "info"
    );
    node(
        "small",
        info,
        [
            r.date?.slice(0, 4) || "TBA",
            minutes[r.slug] && minutes[r.slug] + " min",
            watched(r) && "Seen",
        ]
            .filter(Boolean)
            .join(" · ")
    );
    if (reason) node("small", info, reason);
    const toggle = button(wrap, action, run);
    toggle.setAttribute("aria-label", action + " " + name(r));
    return toggle;
}
function estimate(n) {
    const days = Number($("#pace").value);
    return (
        n +
        " " +
        (n === 1 ? "film" : "films") +
        (n
            ? " · " +
              (days === 1
                  ? n + " nights"
                  : Math.ceil((n * days) / 7) + " weeks"
              )
                  .replace(/^1 weeks$/, "1 week")
                  .replace(/^1 nights$/, "1 night")
            : "")
    );
}
function plan() {
    const depth = Number($("#depth").value);
    return modePlans[mode].flatMap(([id, before, after, reason]) => {
        const r = catalog.find((x) => x.tmdb === "movie/" + id);
        if (!r) return [];
        const score = mode === "before" ? before : after;
        const picked =
            id === doom[0] ||
            (choices[mode].get(r.slug) ??
                (depth >= Number((1 - score).toFixed(3)) && !watched(r)));
        return [{ r, reason, picked, score }];
    });
}

// Keep scrolling independent of layout changes. Only animate cards that moved.
function rail(box, fill, reset = false) {
    const scroll = reset ? 0 : box.scrollLeft;
    const old = new Map(
        [...box.querySelectorAll(".pick")].map((el) => [el.dataset.id, el])
    );
    const focused = box.contains(document.activeElement)
        ? document.activeElement
        : null;
    const fragment = document.createDocumentFragment();
    fill(fragment);
    const next = [...fragment.querySelectorAll(".pick")];
    const keys = new Set(next.map((el) => el.dataset.id));
    const bounds = box.getBoundingClientRect();
    const moving =
        !reduced.matches &&
        !reset &&
        bounds.height &&
        bounds.bottom > 0 &&
        bounds.top < innerHeight;
    const prior = new Map();
    if (moving)
        for (const [key, el] of old) {
            const rect = el.getBoundingClientRect();
            if (rect.right < bounds.left || rect.left > bounds.right) continue;
            prior.set(key, rect.left);
            if (!keys.has(key)) {
                const ghost = el.cloneNode(true);
                ghost.inert = true;
                ghost.setAttribute("aria-hidden", "true");
                ghost.style.cssText =
                    "position:fixed;pointer-events:none;z-index:3;left:" +
                    rect.left +
                    "px;top:" +
                    rect.top +
                    "px;width:" +
                    rect.width +
                    "px";
                document.body.append(ghost);
                ghost.animate(
                    [
                        { opacity: 1 },
                        {
                            opacity: 0,
                            transform: "translateY(-9px) scale(.85)",
                        },
                    ],
                    { duration: 155, easing: "ease-in" }
                ).onfinish = () => ghost.remove();
            }
        }
    box.replaceChildren(fragment);
    box.scrollLeft = scroll;
    if (moving)
        for (const el of next) {
            const key = el.dataset.id;
            const dx = prior.get(key) - el.getBoundingClientRect().left;
            if (!old.has(key))
                el.animate(
                    [
                        {
                            opacity: 0,
                            transform: "translateY(14px) scale(.86)",
                        },
                        {
                            opacity: 1,
                            transform: "translateY(-2px) scale(1.02)",
                            offset: 0.73,
                        },
                        { transform: "none" },
                    ],
                    { duration: 300, easing: "ease-out" }
                );
            else if (dx)
                el.animate(
                    [
                        { transform: "translateX(" + dx + "px)" },
                        { transform: "none" },
                    ],
                    { duration: 230, easing: "ease-out" }
                );
        }
    if (focused && focused !== box) {
        const item = next.find(
            (el) => el.dataset.id === focused.closest(".pick")?.dataset.id
        );
        (
            item?.querySelector(
                focused.className
                    ? "." + focused.className
                    : "button:last-child"
            ) || box
        ).focus({ preventScroll: true });
    }
}
function scrub() {
    const value = Number($("#depth").value);
    const pct = Math.round(value * 100) + "%";
    $("#level").value = pct;
    $("#scrub").style.setProperty("--depth", value * 100 + "%");
    for (const tick of $("#ticks").children)
        tick.classList.toggle("on", Number(tick.dataset.at) <= value);
}
let signature = "";
function renderPlan(reset = false) {
    const steps = plan(),
        picks = steps.filter((s) => s.picked);
    const key = JSON.stringify([
        mode,
        picks.map((s) => s.r.slug),
        list,
        [...seen],
    ]);
    if (!reset && key === signature) return;
    signature = key;
    for (const id of Object.keys(modePlans))
        $("#" + id).setAttribute("aria-pressed", id === mode);
    for (const [id, included] of [
        ["route", true],
        ["optional", false],
    ]) {
        rail(
            $("#" + id),
            (fragment) => {
                for (const { r, reason, picked, score } of steps.filter(
                    (s) => s.picked === included
                )) {
                    const anchor = score === 1;
                    const b = card(
                        fragment,
                        r,
                        reason,
                        anchor
                            ? watched(r)
                                ? "Unmark"
                                : "Mark seen"
                            : picked
                            ? "Skip"
                            : "+ Add",
                        () => {
                            if (anchor)
                                return b.parentNode
                                    .querySelector(".logo")
                                    .click();
                            choices[mode].set(r.slug, !picked);
                            renderPlan();
                        }
                    );
                    b.parentNode.dataset.score = score;
                }
            },
            reset
        );
    }
    $("#extras").hidden = picks.length === steps.length;
    $("#extras summary").textContent =
        "Optional stops · " + (steps.length - picks.length);
    $("#estimate").textContent = estimate(picks.length);
    const pending = picks.filter((s) => !list.includes(s.r.slug));
    $("#save").disabled = !pending.length;
    $("#save").textContent = pending.length ? "Save to my list" : "✓ Saved";
    $("#save").onclick = () => {
        if (persist([...list, ...pending.map((s) => s.r.slug)]))
            $("#mine").scrollIntoView();
    };
}
function render() {
    signature = "";
    renderPlan();
    $("#exports").replaceChildren();
    const rows = list.map((id) => bySlug.get(id)).filter(Boolean);
    $("#count").textContent = "(" + rows.length + ")";
    const films = rows.filter((r) => !watched(r) && r.type === "movie");
    const other = rows.filter((r) => !watched(r) && r.type !== "movie").length;
    $("#summary").textContent = rows.length
        ? estimate(films.length) +
          (other ? " + " + other + " TV entries" : "") +
          " remaining. Saved in this browser."
        : "Save a route or search below to start from scratch.";
    rail($("#saved"), (fragment) => {
        for (const r of rows)
            card(fragment, r, "", "Remove", () =>
                persist(list.filter((id) => id !== r.slug))
            );
    });
    updateSchedule(
        rows.filter((r) => !watched(r)),
        Number($("#pace").value)
    );
    for (let i = 0; i < rows.length; i += limit) {
        const part = rows.slice(i, i + limit);
        const a = node(
            "a",
            $("#exports"),
            "Edit, share or export" +
                (rows.length > limit
                    ? " · " + (i + 1) + "–" + (i + part.length)
                    : "") +
                " →"
        );
        a.href = timelineURL(part, { label: "My watchlist" });
    }
    results();
}
function results() {
    rail($("#results"), (box) => {
        const q = $("#search").value.trim().toLowerCase();
        const matches = catalog.filter(
            (r) =>
                name(r).toLowerCase().includes(q) || r.date?.slice(0, 4) === q
        );
        if (!matches.length) node("p", box, "No titles found.");
        let index = 0;
        function more() {
            for (const r of matches.slice(index, index + 10)) {
                const added = list.includes(r.slug);
                card(box, r, "", added ? "Saved" : "Add", () =>
                    persist([...list, r.slug])
                ).disabled = added;
            }
            index += 10;
            if (matches.length > index) {
                const b = button(box, "More titles", () => {
                    b.remove();
                    box = $("#results");
                    more();
                });
            }
        }
        more();
    });
}
async function start() {
    catalog = liveRows(
        await (await fetch(new URL("./catalog.json", import.meta.url))).json()
    );
    bySlug = new Map(catalog.map((r) => [r.slug, r]));
    list = titles();
    const allowed = new Set(catalog.map(seenKey));
    await store.iterate((value, key) => {
        if (value && allowed.has(key)) seen.add(key);
    });
    for (const key in modePlans)
        $("#" + key).onclick = () => {
            mode = key;
            ticks();
            renderPlan(true);
        };
    function ticks() {
        $("#ticks").replaceChildren();
        for (const s of plan()) {
            const tick = node("i", $("#ticks"));
            tick.dataset.at = (1 - s.score).toFixed(3);
            tick.style.left = Number(tick.dataset.at) * 100 + "%";
        }
        scrub();
    }
    ticks();
    $("#depth").oninput = () => {
        scrub();
        renderPlan();
    };
    $("#pace").onchange = render;
    $("#search").oninput = () => {
        $("#results").scrollLeft = 0;
        results();
    };
    render();
    addEventListener("storage", () => {
        list = titles();
        render();
    });
    await mountAccount($("#account"), {
        read: () => ({ list: titles(), seen: [...seen] }),
        write: async (state) => {
            const next = new Set(state.seen.filter((k) => allowed.has(k)));
            for (const k of new Set([...seen, ...next]))
                if (next.has(k) !== seen.has(k))
                    await store.setItem(k, next.has(k));
            seen.clear();
            next.forEach((k) => seen.add(k));
            saveTitles(state.list);
            list = titles();
            render();
        },
    });
}
start().catch(() =>
    message("Couldn’t load your watchlist. Check browser storage and reload.")
);
