import { trailerURL } from "./routes.js";
import { cinema } from "./cinema.js";
import {
    phases,
    phasePath,
    titlePath,
    name,
    when,
    liveRows,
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
const initial = locationIndex(data, path());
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
export function installUI(api) {
    document.body.classList.add("ready");
    let active = null,
        returnPath = "",
        busy = false;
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
        if (index >= 0 && rows[index + delta]) details(rows[index + delta]);
    }
    dialog.addEventListener("keydown", (e) => {
        if (!active || e.metaKey || e.altKey || e.ctrlKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            adjacent(e.key === "ArrowLeft" ? -1 : 1);
        }
    });
    function close() {
        if (busy) return;
        dispose?.();
        dispose = null;
        api.highlight(null);
        dialog.close();
        if (active) {
            history.replaceState(
                null,
                "",
                returnPath || phasePath(api.getPhase())
            );
            document.title = titleFor(
                api.getRows()[api.getIndex()]?.phase ?? 6
            );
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
    function details(r, fromRoute = false) {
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
                    { opacity: 0.4, transform: "translateY(6px)" },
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
        if (r.amazon) {
            const a = link("Watch on Prime Video ↗", r.amazon);
            a.target = "_blank";
            a.rel = "sponsored noopener";
        }
        if (r.source) link("Release source ↗", r.source).target = "_blank";
        const url = link(
            r.url.includes("marvelorder.com/")
                ? "Original listing ↗"
                : "More information ↗",
            r.url
        );
        url.target = "_blank";
        if (!r.archived)
            action(
                "Locate on timeline",
                () => {
                    close();
                    if (!api.getRows().includes(r)) api.setAll(true);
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
        if (!fromRoute) history.replaceState(null, "", titlePath(r));
        document.title = name(r) + " — Marvel Order";
    }
    function sync(p, i) {
        if (active || !phases[p]) return;
        const next = phasePath(p);
        if (path() !== next) history.replaceState(null, "", next);
        document.title = titleFor(p);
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
        const rows = api.getRows(),
            today = new Date().toISOString().slice(0, 10);
        const i = rows.findIndex((r) => r.mcu && r.date >= today);
        api.jump(i < 0 ? rows.findLastIndex((r) => r.date) : i);
    };
    $("#catalog").onclick = () => {
        panel("menu", "Release order");
        for (const [label, v] of [
            ["All Marvel", true],
            ["Marvel Studios", false],
        ])
            action(label + (v === api.getAll() ? "  ✓" : ""), () => {
                close();
                api.setAll(v);
            });
        node("h3", "Jump to an era");
        for (const p of new Set(api.getRows().map((r) => r.phase))) {
            const a = link(phases[p], phasePath(p));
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
                ? records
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
            directory.replaceChildren(back);
            node("h1", "Marvel release index", directory);
            const list = node("ol", "", directory);
            for (const r of records)
                link(
                    name(r) + " · " + when(r),
                    titlePath(r),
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
        () => document.body.classList.remove("reading"),
        directory
    );
    directory.prepend(back);
    $("#share").onclick = () => {
        panel("menu", "Export timeline");
        const field = node("label", "Format"),
            format = node("select", "", field);
        format.add(new Option("Landscape · 16:9", "wide"));
        format.add(new Option("Portrait · 9:16", "tall"));
        node(
            "p",
            "Save the releases around your current position with a MarvelOrder.com watermark."
        );
        const progress = node("p", "");
        progress.setAttribute("role", "status");
        for (const video of [false, true])
            action(
                video ? "Save animated clip" : "Save PNG",
                async () => {
                    if (busy) return;
                    busy = true;
                    dialog
                        .querySelectorAll("button,select")
                        .forEach((b) => (b.disabled = true));
                    progress.textContent = "Preparing artwork…";
                    try {
                        const { exportTimeline } = await import("./export.js");
                        await exportTimeline({
                            rows: api.getRows(),
                            index: api.getIndex(),
                            video,
                            portrait: format.value === "tall",
                            onProgress: (s) => (progress.textContent = s),
                        });
                    } catch (err) {
                        progress.textContent = err.message;
                    } finally {
                        busy = false;
                        dialog
                            .querySelectorAll("button,select")
                            .forEach((b) => (b.disabled = false));
                    }
                },
                article,
                video ? "" : "primary"
            );
    };
    return { sync, details };
}
