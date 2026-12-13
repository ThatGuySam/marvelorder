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
const modePlans = {
    before: [
        ["First Steps", 617126, 0, "Meet the Fantastic Four"],
        ["Thunderbolts", 986056, 1, "Catch up with the new team"],
        ["Brave New World", 822119, 2, "Follow Sam Wilson"],
        ["X-Men", 36657, 1, "Meet the original cast"],
        ["X2", 36658, 2, "More time with the mutants"],
        ["Infinity War", 299536, 2, "Revisit the Avengers"],
        ["Endgame", 299534, 2, "Finish the double feature"],
    ],
    after: [
        ["X-Men", 36657, 0, "Meet the original cast"],
        ["X2", 36658, 2, "Continue the original story"],
        ["Days of Future Past", 127585, 1, "Connect the two casts"],
        ["First Steps", 617126, 1, "Revisit the Fantastic Four"],
        ["Thunderbolts", 986056, 2, "More about the team"],
        [
            "Multiverse of Madness",
            453395,
            0,
            "Explore incursions before Secret Wars",
        ],
        ["Infinity War", 299536, 2, "Revisit the Avengers"],
        ["Endgame", 299534, 2, "Finish the double feature"],
    ],
};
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
function plan() {
    return modePlans[mode].map(([label, id, level, reason]) => {
        const r = catalog.find((x) => x.tmdb === "movie/" + id);
        const picked =
            choices[mode].get(r.slug) ??
            (level <= Number($("#depth").value) && !watched(r));
        return { r, reason, picked };
    });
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
function render() {
    const route = $("#route"),
        opened = new Set(
            [...route.querySelectorAll("details[open]")].map((d) => d.id)
        );
    route.replaceChildren();
    const steps = plan(),
        picks = steps.filter((s) => s.picked);
    $("#level").value = ["Quick", "Balanced", "Thorough"][$("#depth").value];
    for (const key of Object.keys(modePlans))
        $("#" + key).setAttribute("aria-pressed", key === mode);
    let branch;
    for (const { r, reason, picked } of steps) {
        if (picked) branch = null;
        else if (!branch) {
            branch = node("details", route);
            branch.id = "extra-" + r.slug;
            branch.open = opened.has(branch.id);
            node("summary", branch, "Optional stops");
        }
        card(branch || route, r, reason, picked ? "Skip" : "Add", () => {
            choices[mode].set(r.slug, !picked);
            render();
        });
    }
    if (!picks.length)
        node("p", route, "All clear. Open an optional stop to add a rewatch.");
    $("#estimate").textContent = estimate(picks.length);
    const pending = picks.filter((s) => !list.includes(s.r.slug));
    $("#save").disabled = !pending.length;
    $("#save").textContent = pending.length
        ? "Save to my list"
        : picks.length
        ? "✓ Saved"
        : "Nothing to add";
    $("#save").onclick = () => {
        if (persist([...list, ...pending.map((s) => s.r.slug)]))
            $("#mine").scrollIntoView();
    };
    $("#saved").replaceChildren();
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
    for (const r of rows)
        card($("#saved"), r, "", "Remove", () =>
            persist(list.filter((id) => id !== r.slug))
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
    const box = $("#results");
    box.replaceChildren();
    const q = $("#search").value.trim().toLowerCase();
    const matches = catalog.filter(
        (r) => name(r).toLowerCase().includes(q) || r.date?.slice(0, 4) === q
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
                more();
            });
        }
    }
    more();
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
            render();
        };
    $("#depth").oninput = $("#pace").onchange = render;
    $("#search").oninput = results;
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
