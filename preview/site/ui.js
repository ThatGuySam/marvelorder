import { trailerURL } from "./routes.js";
import { guides, correctionURL } from "./guides.js";
import { cinema } from "./cinema.js";
import {
    phases,
    phasePath,
    titlePath,
    name,
    when,
    liveRows,
    inMCU,
    locationIndex,
} from "./routes.js";
const $ = (q) => document.querySelector(q);
const dialog = $("dialog"),
    article = $("article");
export const records = await fetch("/catalog.json")
    .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
    })
    .catch(() => fetch("/data.json").then((r) => r.json()));
export const data = liveRows(records);
const path = () => location.pathname.replace(/\/?$/, "/");
// The homepage answers at / and at its earlier address.
const isHome = (p) => p === "/" || p === "/timeline/";
const homePath = isHome(path()) ? path() : "/";
const homeTitle = document.title;
const scrollMode = new URLSearchParams(location.search).get("scroll");
export const nativeScroll = scrollMode !== "legacy";
const scope = new URLSearchParams(location.search).get("scope");
export const initialScope = ["mcu","studios"].includes(scope) ? scope : "all";
// The timeline opens on the next title. One with only a year sorts before every month of that
// year, so it counts only when nothing has a month or a day.
export function openingIndex(rows) {
    const today = new Date().toISOString().slice(0, 10);
    const next = (length) => rows.findIndex((r) => r.mcu && r.date.length >= length && r.date >= today);
    return [7, 4].map(next).find((index) => index >= 0) ?? rows.findLastIndex((r) => r.date);
}
export const collection = key => key === "all" ? data : data.filter(key === "mcu" ? inMCU : r=>r.mcu);
const routeURL = (url) => {
    const key = new URLSearchParams(location.search).get("scope");
    if (key === "mcu" || key === "studios")
        return url + "?scope=" + key + (["native", "legacy"].includes(scrollMode) ? "&scroll=" + scrollMode : "");
    if (!nativeScroll) return url + "?scroll=legacy";
    return scrollMode === "native" ? url + "?scroll=native" : url;
};
const initial = locationIndex(collection(initialScope), path());
if (initial >= 0) window.initialIndex = initial;
function node(tag, value, parent = article, klass = "") {
    const n = document.createElement(tag);
    if (value) n.textContent = value;
    n.className = klass;
    parent.append(n);
    return n;
}
function action(label, fn, parent = article, klass = "") {
    const b = node("button", label, parent, klass);
    b.onclick = fn;
    return b;
}
function link(label, url, parent = article) {
    const a = node("a", label, parent);
    a.href = url;
    return a;
}
function panel(kind, title) {
    dialog.className = kind;
    article.replaceChildren();
    node("h2", title).id = "panel-title";
    if (!dialog.open) dialog.showModal();
    article.scrollTop = 0;
}
const fold = (s) =>
    s
        .normalize("NFD")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
// Match src/components/seen-button.vue. Seasons share the listing's TMDB ID.
const seenKey = (r) => "seen-" + r.tmdb.split("/")[1];
async function seenStore() {
    await import("./localforage.js");
    return window.localforage;
}
function seenActions(r, openList) {
    const bar = node("div", "", article, "seen-actions");
    const toggle = action("Loading…", () => update(true), bar);
    action("Seen list", openList, bar);
    const series = r.type === "tv" || r.season;
    async function update(change) {
        toggle.disabled = true;
        try {
            const store = await seenStore();
            const key = seenKey(r);
            let seen = Boolean(await store.getItem(key));
            if (change) seen = await store.setItem(key, !seen);
            toggle.setAttribute("aria-pressed", String(seen));
            toggle.textContent = seen
                ? (series ? "✓ Series seen" : "✓ Seen")
                : (series ? "Mark series as seen" : "Mark as seen");
            toggle.disabled = false;
        } catch {
            toggle.textContent = "Storage unavailable";
        }
    }
    update(false);
}

export function installUI(api) {
    async function openSeenList() {
        if (active) close();
        panel("menu", "Seen list");
        const summary = node("p", "Loading…", article, "meta");
        const list = node("div", "");
        try {
            const store = await seenStore();
            const seen = new Set();
            await store.iterate((value, key) => {
                if (key.startsWith("seen-") && value) seen.add(key);
            });
            if (!list.isConnected) return;
            const listings = new Map();
            for (const row of records) {
                const key = seenKey(row);
                if (!listings.has(key)) listings.set(key, row);
            }
            const watched = [...listings].filter(([key]) => seen.has(key));
            summary.textContent = watched.length + " of " + listings.size +
                " titles seen on this browser. Each series counts once.";
            if (!watched.length) node("p", "Open a title and mark it as seen to add it here.", list);
            for (const [, row] of watched)
                action("✓  " + row.title + (row.date ? " · " + row.date.slice(0, 4) : ""), () => details(row), list);
        } catch {
            summary.textContent = "Can’t read your seen list in this browser.";
        }
    }

    let active = null,
        returnPath = "";
    const titleFor = (p) => phases[p] + " — Marvel Order";
    let dispose;
    const pager = node("div", "", dialog, "pager");
    dialog.insertBefore(pager, article);
    const previous = action("‹   Previous", () => adjacent(-1), pager);
    const next = action("Next   ›", () => adjacent(1), pager);
    function adjacent(delta) {
        if (!active) return;
        const rows = api.getRows().includes(active) ? api.getRows() : data;
        const index = rows.indexOf(active);
        if (index >= 0 && rows[index + delta]) details(rows[index + delta], false, delta);
    }
    dialog.addEventListener("keydown", (e) => {
        if (!active || e.metaKey || e.altKey || e.ctrlKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            adjacent(e.key === "ArrowLeft" ? -1 : 1);
        }
    });
    function close() {
        dispose?.();
        dispose = null;
        api.highlight(null);
        dialog.close();
        if (active) {
            const back = returnPath || phasePath(api.getPhase());
            history.replaceState(null, "", routeURL(back));
            document.title = isHome(back)
                ? homeTitle
                : titleFor(api.getRows()[api.getIndex()]?.phase ?? 6);
            active = null;
        }
    }
    $("#close").onclick = close;
    dialog.oncancel = (e) => {
        e.preventDefault();
        close();
    };
    dialog.onclick = (e) => {
        if (e.target === dialog) close();
    };
    const grip = $("#grip");
    let start;
    grip.onpointerdown = (e) => {
        grip.setPointerCapture(e.pointerId);
        start = { y: e.clientY, time: e.timeStamp };
    };
    grip.onpointermove = (e) => {
        if (!start) return;
        const delta = Math.max(0, e.clientY - start.y);
        dialog.style.transform = "translateY(" + delta + "px)";
    };
    grip.onpointercancel = () => {
        start = null;
        dialog.style.transform = "";
    };
    grip.onpointerup = (e) => {
        if (!start) return;
        const delta = e.clientY - start.y;
        if (
            Math.abs(delta) < 6 ||
            delta > dialog.offsetHeight * 0.24 ||
            delta / (e.timeStamp - start.time) > 0.65
        )
            close();
        else
            dialog.animate(
                [
                    { transform: dialog.style.transform || "none" },
                    { transform: "none" },
                ],
                { duration: 210, easing: "cubic-bezier(.23,1,.32,1)" }
            );
        grip.onpointercancel();
    };
    grip.onclick = (e) => {
        if (!e.detail) close();
    };
    function details(r, fromRoute = false, direction = 0) {
        if (!active)
            returnPath = fromRoute
                ? phasePath(api.getRows()[api.getIndex()]?.phase ?? r.phase)
                : path();
        active = r;
        api.highlight(r);
        panel("details", name(r));
        if (
            document.activeElement === grip ||
            document.activeElement === $("#close")
        )
            dialog.focus({ preventScroll: true });
        dispose?.();
        dispose = cinema(r, article, api.getMoving());
        const rows = api.getRows().includes(r) ? api.getRows() : data;
        const index = rows.indexOf(r);
        previous.disabled = index <= 0;
        next.disabled = index < 0 || index >= rows.length - 1;
        previous.title = index > 0 ? name(rows[index - 1]) : "";
        next.title = rows[index + 1] ? name(rows[index + 1]) : "";
        article.scrollTop = 0;
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
            article.animate(
                [
                    {
                        opacity: 0.4,
                        transform: direction
                            ? "translateX(" + direction * 12 + "px)"
                            : "translateY(6px)",
                    },
                    { opacity: 1, transform: "none" },
                ],
                { duration: 220, easing: "ease-out" }
            );
        const meta = node(
            "p",
            [
                r.type === "tv" || r.season ? "Series" : "Film",
                r.archived ? "Archive" : phases[r.phase],
                when(r),
            ].join("  ·  "),
            article,
            "meta"
        );
        if (
            r.status &&
            r.date &&
            !["scheduled", "announced"].includes(r.status.toLowerCase())
        )
            meta.append(" · " + r.status);
        if (r.originalTitle && r.originalTitle !== r.title)
            node("p", "Original title: " + r.originalTitle, article, "meta");
        if (/^\d{4}-\d{2}-\d{2}$/.test(r.date)) {
            const days = Math.ceil((Date.parse(r.date + "T00:00:00Z") - Date.now()) / 86400000);
            if (days > 0)
                node("p", "Releases in " + days + (days === 1 ? " day" : " days"), article, "meta");
        }
        seenActions(r, openSeenList);
        const save = action("Save to my list", async () => {
            const { addTitles } = await import("./watch.js");
            save.textContent = addTitles([r.slug]) ? "✓ Saved to my list" : "Storage unavailable";
        });
        link("My watchlist", new URL("./planner/", import.meta.url));
        if (r.description) node("p", r.description);
        if (r.phase === 8)
            node(
                "small",
                "Mutant Saga is our label for the post–Secret Wars era. Inclusion here doesn’t establish story continuity."
            );
        const youtube = trailerURL(r);
        if (youtube) {
            const watch = link("Watch on YouTube ↗", youtube);
            watch.target = "_blank";
            watch.rel = "noopener";
        }
        if (/^https:\/\/(?:www\.amazon\.com|amzn\.to)\//.test(r.amazon || "")) {
            const a = link("Watch on Prime Video ↗", r.amazon);
            a.target = "_blank";
            a.rel = "sponsored noopener";
        }
        // A title without a page of ours leads to its source, so once is enough.
        if (r.source && r.source !== r.url) {
            const source = link("Release source ↗", r.source);
            source.target = "_blank";
            source.rel = "noopener";
        }
        const url = link(
            r.url.includes("marvelorder.com/")
                ? "Original listing ↗"
                : "More information ↗",
            r.url
        );
        url.target = "_blank";
        url.rel = "noopener";
        const correction = link(
            "Suggest a correction on GitHub ↗",
            correctionURL(name(r), titlePath(r))
        );
        correction.target = "_blank";
        correction.rel = "noopener";
        import("./corrections.js").then(m => { if(correction.isConnected) m.mountCorrection(correction); });
        if (r.editUrl) {
            const edit = link("Edit on GitHub ↗", r.editUrl);
            edit.target = "_blank";
            edit.rel = "noopener";
        }
        if (!r.archived)
            action(
                "Locate on timeline",
                () => {
                    close();
                    if (!api.getRows().includes(r)) api.setScope("all");
                    api.jump(api.getRows().indexOf(r));
                },
                article,
                "primary"
            );
        action("Copy link", async (e) => {
            const b = e.currentTarget;
            try {
                await navigator.clipboard.writeText(location.href);
                b.textContent = "Link copied";
            } catch {
                b.textContent = location.href;
            }
        });
        if (!fromRoute) history.replaceState(null, "", routeURL(titlePath(r)));
        document.title = name(r) + " — Marvel Order";
    }
    let landed;
    function sync(p, i) {
        if (active || !phases[p] || /\/for\/[^/]+\/$/.test(location.pathname) || /^#(studio|embed)=/.test(location.hash)) return;
        // Search engines and shared links see the address and title at rest. The
        // homepage keeps its own in the era it opens on, and the logo leads back.
        if (isHome(path())) landed ??= p;
        const home = p === landed;
        const next = home ? homePath : phasePath(p);
        if (path() !== next) history.replaceState(null, "", routeURL(next));
        document.title = home ? homeTitle : titleFor(p);
    }
    function route() {
        const item = records.find((r) => titlePath(r) === path());
        if (item) {
            details(item, true);
            return;
        }
        if (dialog.open) {
            active = null;
            close();
        }
        const i = locationIndex(api.getRows(), path());
        if (i >= 0) api.jump(i);
    }
    const initialItem = records.find((r) => titlePath(r) === path());
    if (initialItem) queueMicrotask(() => details(initialItem, true));
    addEventListener("popstate", route);
    $("#home").onclick = () => {
        api.jump(openingIndex(api.getRows()));
    };
    $("#catalog").onclick = () => {
        panel("menu", "Release order");
        for (const [label, v] of [
            ["All Marvel", "all"],
            ["Marvel Studios", "studios"],
            ["MCU only", "mcu"],
        ])
            action(label + (v === api.getScope() ? "  ✓" : ""), () => {
                close();
                api.setScope(v);
            });
        link("My watchlist", new URL("./planner/", import.meta.url));
        action("Seen list", openSeenList);
        link("Full list of titles", "/#directory");
        node("h3", "Viewing guides");
        for (const guide of guides) link(guide.label, guide.path);
        node("h3", "Jump to an era");
        for (const p of new Set(api.getRows().map((r) => r.phase))) {
            const a = link(phases[p], routeURL(phasePath(p)));
            a.onclick = (e) => {
                if (e.metaKey || e.ctrlKey) return;
                e.preventDefault();
                close();
                api.jump(api.getRows().findIndex((r) => r.phase === p));
            };
        }
    };
    $("#find").onclick = () => {
        panel("search", "Search Marvel Order");
        const input = node("input");
        input.type = "search";
        input.placeholder = "Title, year or season";
        input.setAttribute("aria-label", input.placeholder);
        input.setAttribute("role", "combobox");
        input.setAttribute("aria-controls", "matches");
        input.setAttribute("aria-expanded", "true");
        const label = node("small", ""),
            list = node("div", "", article, "results");
        list.id = "matches";
        list.setAttribute("role", "listbox");
        let selected = 0,
            results = [];
        function select(i) {
            selected = Math.min(results.length - 1, Math.max(i, 0));
            Array.from(list.children).forEach((b, j) =>
                b.setAttribute("aria-selected", j === selected)
            );
            if (selected >= 0) {
                input.setAttribute(
                    "aria-activedescendant",
                    "result-" + selected
                );
                list.children[selected].scrollIntoView({ block: "nearest" });
            }
        }
        function render() {
            const query = input.value.trim(),
                terms = query.split(/\s+/).map(fold);
            results = query
                ? (api.getScope() === "mcu" ? api.getRows() : records)
                      .filter((r) => {
                          const str = fold(
                              name(r) + " " + r.date + " " + phases[r.phase]
                          );
                          return terms.every((t) => str.includes(t));
                      })
                      .sort(
                          (a, b) =>
                              Number(fold(b.title).startsWith(fold(query))) -
                              Number(fold(a.title).startsWith(fold(query)))
                      )
                : api
                      .getRows()
                      .slice(
                          Math.max(0, api.getIndex() - 2),
                          api.getIndex() + 7
                      );
            label.textContent = query
                ? results.length
                    ? results.length + " matching releases"
                    : "No matches. Try a shorter title."
                : "Near you on the timeline";
            list.replaceChildren();
            for (const [i, r] of results.entries()) {
                const b = action("", () => details(r), list);
                b.id = "result-" + i;
                b.setAttribute("role", "option");
                if (r.logo) {
                    const im = node("img", "", b);
                    im.alt = "";
                    im.loading = "lazy";
                    im.src = r.logo;
                }
                const copy = node("span", name(r), b);
                node("small", when(r), copy);
            }
            select(0);
        }
        input.oninput = render;
        input.onkeydown = (e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                select(selected + (e.key === "ArrowDown" ? 1 : -1));
            }
            if (e.key === "Enter" && results[selected]) {
                e.preventDefault();
                details(results[selected]);
            }
        };
        render();
        input.focus();
    };
    $("#settings").onclick = () => {
        panel("menu", "Display settings");
        const field = node("label", "Background"),
            s = node("select", "", field);
        for (const v of ["Nebula", "Aurora", "Stars"])
            s.add(new Option(v, v, false, v === api.getMode()));
        s.onchange = () => api.setMode(s.value);
        const b = action("", () => {
            api.setMoving(!api.getMoving());
            update();
        });
        const update = () =>
            (b.textContent = api.getMoving()
                ? "Pause background"
                : "Resume background");
        update();
        action("Reset zoom to 100%", () => {
            close();
            $("#reset").click();
        });
        action("Browse the text index", () => {
            close();
            if (fullList) return fullList.click();
            directory.replaceChildren(back);
            node("h1", "Marvel release index", directory);
            const list = node("ol", "", directory);
            for (const r of records)
                link(
                    name(r) + " · " + when(r),
                    routeURL(titlePath(r)),
                    node("li", "", list)
                );
            document.body.classList.add("reading");
            directory.scrollTop = 0;
            directory.focus();
        });
        node(
            "p",
            "Scroll or swipe along the timeline. Pinch to zoom or tap the percentage to reset. Select an emblem for release details."
        );
        node(
            "small",
            "An independent release guide. Artwork and data from TMDB and Fanart.tv. No affiliation with Marvel."
        );
    };
    const directory = $("#directory");
    directory.tabIndex = -1;
    const back = action(
        "Back to timeline",
        () => {
            document.body.classList.remove("reading");
            // The first paint reopens an index that was already scrolled.
            directory.scrollTop = 0;
            if (listed()) history.replaceState(null, "", location.pathname + location.search);
        },
        directory
    );
    directory.prepend(back);
    // The homepage's list opens at #directory, or at one of its headings.
    const fullList = $("#list");
    const listed = () => {
        const target = document.getElementById(location.hash.slice(1));
        return directory.contains(target) && target;
    };
    function showList(event) {
        const target = listed();
        if (event || target) document.body.classList.toggle("reading", !!target);
        if (!target) return;
        if (dialog.open) close();
        document.documentElement.classList.remove("starting");
        const place = history.state?.place;
        if (place === undefined) target.scrollIntoView();
        else directory.scrollTop = place;
        directory.focus({ preventScroll: true });
    }
    if (fullList) {
        fullList.onclick = () => {
            if (!isHome(path())) history.replaceState(null, "", routeURL(homePath));
            document.title = homeTitle;
        };
        // Keep the reader's place in the list for the way back from a link.
        directory.addEventListener("click", (event) => {
            if (event.target.closest("a")) history.replaceState({ place: directory.scrollTop }, "");
        });
        addEventListener("hashchange", showList);
        showList();
    }
    const openStudio = async (items) => {
        const starter = location.hash === "#studio";
        panel("studio", "Timeline studio");
        const cancel = new AbortController();
        dispose = () => {
            cancel.abort();
            if (starter && location.hash === "#studio") history.replaceState(null, "", location.pathname + location.search);
        };
        try {
            const { studio } = await import("./studio.js");
            if (!cancel.signal.aborted) await studio(article, api, data, cancel.signal, items);
        } catch {
            if (!cancel.signal.aborted) node("p", "Couldn’t load the studio. Close and try again.");
        }
    };
    $("#share").onclick = () => openStudio();
    if (/^#(studio|embed)=/.test(location.hash)) openStudio(location.hash);
    else if (location.hash === "#studio") openStudio();
    else if (/\/for\/[^/]+\/$/.test(location.pathname)) openStudio({creator:location.pathname.split("/").at(-2)});
    return { sync, details };
}
