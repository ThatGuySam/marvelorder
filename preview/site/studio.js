import { prepare } from "./export.js";
import { inMCU, phases, name, titlePath } from "./routes.js";
import { creatorTimeline, creators } from "./creators.js";
import { addTitles } from "./watch.js";

import { timelineURL, readTimeline, limit } from "./share.js";

async function embed(article, state, signal) {
    const dialog = article.closest("dialog");
    dialog.classList.add("embedded");
    dialog.addEventListener(
        "cancel",
        (e) => {
            e.preventDefault();
            e.stopImmediatePropagation();
        },
        { signal, capture: true }
    );
    const canvas = document.createElement("canvas");
    const link = document.createElement("a");
    link.href = timelineURL(state.records, { ...state, embed: false });
    link.textContent = "Open timeline ↗";
    link.target = "_blank";
    link.rel = "noopener";
    const tall = state.frame === "tall";
    canvas.width = tall ? 1080 : 1920;
    canvas.height = tall ? 1920 : 1080;
    canvas.setAttribute("aria-label", state.records.map(name).join(", "));
    article.append(canvas, link);
    const draw = await prepare(state.records, state.sky);
    if (signal.aborted) return;
    const paint = t => draw(canvas, t, state.label || automaticLabel(state.records), state.dates);
    paint(1);
    const replay = document.createElement("button");
    replay.className = "replay";
    replay.textContent = "Play reveal";
    article.append(replay);
    let id = 0;
    replay.onclick = () => {
        if (id) {
            cancelAnimationFrame(id);
            id = 0;
            paint(1);
            replay.textContent = "Play reveal";
            return;
        }
        const start = performance.now();
        replay.textContent = "Skip reveal";
        function step(now) {
            const t = Math.max(0, Math.min(1, (now - start) / (1000 * state.seconds)));
            paint(t);
            id = t < 1 ? requestAnimationFrame(step) : 0;
            if (!id) replay.textContent = "Play reveal";
        }
        id = requestAnimationFrame(step);
    };
    signal.addEventListener("abort", () => cancelAnimationFrame(id), { once: true });
}

function automaticLabel(records) {
    if (records.length && records.every((r) => r.phase === records[0].phase))
        return phases[records[0].phase];
    return "Marvel timeline";
}
const fold = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function studio(article, api, data, signal, items) {
    let shared;
    const creator = items?.creator;
    if (creator) {
        shared = creatorTimeline(creator, data);
        signal.addEventListener(
            "abort",
            () => {
                if (location.pathname.endsWith("/for/" + creator + "/"))
                    history.replaceState(
                        history.state,
                        "",
                        new URL("./", import.meta.url)
                    );
            },
            { once: true }
        );
        if (!shared) {
            article.append(
                "This watchlist is unavailable. Close to explore the timeline."
            );
            return;
        }
        const seed = creators[creator];
        article.querySelector("h2").textContent = seed.label;
        const intro = document.createElement("p");
        intro.className = "creator-intro";
        intro.textContent = "A MarvelOrder watchlist · " + seed.intro;
        if (seed.source) {
            const source = document.createElement("a");
            source.href = seed.source;
            source.textContent = "See the slide at 25:39 ↗";
            source.target = "_blank";
            source.rel = "noopener";
            intro.append(" ", source);
        }
        article.append(intro);
    } else if (typeof items === "string") {
        signal.addEventListener(
            "abort",
            () => {
                if (location.hash === items)
                    history.replaceState(
                        history.state,
                        "",
                        location.pathname + location.search
                    );
            },
            { once: true }
        );
        try {
            shared = readTimeline(items, data);
        } catch {
            const error = document.createElement("p");
            error.textContent =
                "This timeline link is incomplete or contains unavailable titles. Ask the creator for a new link.";
            article.append(error);
            return;
        }
        if (shared.embed) return embed(article, shared, signal);
    } else if (Array.isArray(items)) {
        const index = new Map(data.map((r) => [r.slug, r]));
        const records = items.map((item) => index.get(item.slug || item));
        if (
            !records.length ||
            records.length > limit ||
            records.includes(undefined)
        ) {
            article.append("Choose up to 24 available titles for one graphic.");
            return;
        }
        shared = { records };
    }
    const here = api.getRows()[api.getIndex()];
    const phase = here?.phase ?? api.getPhase();
    const root = document.createElement("div");
    root.className = "workspace";
    article.append(root);
    root.innerHTML = `
    <div class="stage">
      <div class="monitor"><canvas aria-label="Timeline preview"></canvas></div>
      <div class="transport">
        <button class="play">Play reveal</button>
        <input type="range" aria-label="Video position" min="0" max="1000" value="1000">
        <select aria-label="Duration"><option>4 s</option><option selected>6 s</option><option>10 s</option></select>
      </div>
      <div class="saves watch-actions">
        <button class="save-list primary">Save to my list</button>
        <button class="switch-view"></button>
      </div>
      <div class="settings">
        <label>Timeline label<input maxlength="32" placeholder="Automatic"></label>
        <label>Frame<select class="frame"><option value="wide">16:9 Landscape</option><option value="tall">9:16 Portrait</option></select></label>
        <label>Sky<select class="sky"><option>Nebula</option><option>Aurora</option><option>Stars</option></select></label>
      </div>
      <label class="dates"><input type="checkbox" checked> Show dates</label>
      <div class="saves"><button class="png">Save PNG · 4K</button><button class="mp4 primary">Save MP4 · HD</button></div>
      <div class="saves links"><button class="copy-link">Copy timeline link</button><button class="copy-embed">Copy embed code</button></div>
      <input class="copy-manual" readonly aria-label="Copy manually" hidden>
      <div role="status"></div>
    </div>
    <div class="watch-panel" hidden>
      <div class="progress-line"><strong>Watchlist</strong><span aria-live="polite"></span></div>
      <div class="watch-entries"></div>
      <small>Saved on this browser. Marking a series covers all seasons.</small>
    </div>
    <div class="library">
      <div class="tools"><strong>Titles</strong><button class="selected">Selected</button><button class="clear">Clear</button></div>
      <select class="phase" aria-label="Phase"><option value="all">All eras</option></select>
      <div class="filters">
        <select class="scope" aria-label="Collection"><option value="all">All Marvel</option><option value="studios">Marvel Studios</option><option value="mcu">MCU only</option></select>
        <select class="kind" aria-label="Type"><option value="all">All formats</option><option value="film">Films</option><option value="tv">Series</option></select>
      </div>
      <input type="search" aria-label="Find titles" placeholder="Search these releases">
      <button class="apply"></button>
      <small class="order-note">Choose Selected to reorder titles.</small>
      <div class="choices"></div>
    </div>`;
    const $ = (s) => root.querySelector(s);
    const canvas = $("canvas"),
        progress = $("[type=range]"),
        duration = $(".transport select"),
        play = $(".play"),
        phaseMenu = $(".phase"),
        scope = $(".scope"),
        kind = $(".kind"),
        search = $("[type=search]"),
        label = $(".settings input"),
        sky = $(".sky"),
        frame = $(".frame"),
        dates = $(".dates input"),
        choices = $(".choices"),
        selected = $(".selected"),
        apply = $(".apply"),
        status = $("[role=status]");
    phases.forEach((v, i) => phaseMenu.add(new Option(v, String(i))));
    phaseMenu.value = String(phase);
    scope.value = api.getScope();
    sky.value = api.getMode();
    let picked = new Set(),
        only = false,
        draw,
        version = 0,
        raf = 0,
        saving = false;
    const seconds = () => parseInt(duration.value);
    const watchPanel = $(".watch-panel"),
        entries = $(".watch-entries"),
        saveList = $(".save-list"),
        switchView = $(".switch-view");
    const seenKey = (r) => "seen-" + r.tmdb.split("/")[1];
    const seen = new Set(),
        pending = new Set();
    let store,
        failed = false;
    function updateProgress() {
        const watched = rows().filter((r) => seen.has(seenKey(r))).length;
        $(".progress-line span").textContent = failed
            ? "Storage unavailable"
            : store
            ? watched + " of " + picked.size + " seen"
            : "Loading…";
        for (const button of entries.querySelectorAll("button")) {
            const key = button.dataset.key;
            const done = seen.has(key);
            button.setAttribute("aria-pressed", String(done));
            button.textContent = done ? "✓ Seen" : "Mark seen";
            button.disabled = !store || pending.has(key) || saving;
        }
    }
    async function loadSeen() {
        if (store || failed) return;
        try {
            await import("./localforage.js");
            const saved = window.localforage;
            await saved.iterate((value, key) => {
                if (key.startsWith("seen-") && value) seen.add(key);
            });
            store = saved;
        } catch {
            failed = true;
        }
        if (!signal.aborted) updateProgress();
    }
    function watchList() {
        entries.replaceChildren();
        for (const r of rows()) {
            const entry = document.createElement("div");
            const details = document.createElement("a");
            details.href = titlePath(r);
            details.target = "_blank";
            details.rel = "noopener";
            details.textContent = name(r);
            const year = document.createElement("small");
            year.textContent = (r.date?.slice(0, 4) || "TBA") + " · Details ↗";
            details.append(year);
            const button = document.createElement("button");
            const key = seenKey(r);
            button.dataset.key = key;
            button.setAttribute(
                "aria-label",
                "Seen " + name(r) + (r.type === "tv" ? " (whole series)" : "")
            );
            button.onclick = async () => {
                if (!store || pending.has(key)) return;
                const next = !seen.has(key);
                pending.add(key);
                updateProgress();
                try {
                    await store.setItem(key, next);
                    if (next) seen.add(key);
                    else seen.delete(key);
                } catch {
                    status.textContent = "Couldn’t save seen history.";
                } finally {
                    pending.delete(key);
                    updateProgress();
                }
            };
            if (r.logo) {
                const logo = document.createElement("img");
                logo.alt = "";
                logo.src = r.logo;
                logo.loading = "lazy";
                entry.append(logo);
            }
            entry.append(details, button);
            entries.append(entry);
        }
        if (!picked.size)
            entries.textContent = "Select titles in the editor first.";
        updateProgress();
        loadSeen();
    }
    function watchMode(on) {
        root.classList.toggle("watch-mode", on);
        watchPanel.hidden = !on;
        $(".library").hidden = on;
        switchView.textContent = on ? "Edit & export" : "View watchlist";
        if (on) watchList();
        else if (picked.size) show(true);
    }
    switchView.onclick = () => watchMode(watchPanel.hidden);
    saveList.onclick = () => {
        if (addTitles(rows().map((r) => r.slug))) {
            saveList.textContent = "✓ Saved to my list";
            status.textContent = "Saved on this browser. ";
            const link = document.createElement("a");
            link.href = new URL("./planner/", import.meta.url);
            link.textContent = "Open my list →";
            status.append(link);
        } else
            status.textContent =
                "Couldn’t save the list. Check browser storage.";
    };
    const rows = () => [...picked];
    const matches = () =>
        data.filter(
            (r) =>
                (phaseMenu.value === "all" || r.phase === +phaseMenu.value) &&
                (scope.value === "all" || (scope.value === "mcu" ? inMCU(r) : r.mcu)) &&
                (kind.value === "all" ||
                    kind.value ===
                        (r.type === "tv" || r.season ? "tv" : "film")) &&
                fold(name(r) + " " + (r.date || "")).includes(
                    fold(search.value)
                )
        );
    function pause() {
        cancelAnimationFrame(raf);
        raf = 0;
        play.textContent = "Play reveal";
    }
    signal.addEventListener("abort", pause, { once: true });
    function paint() {
        draw?.(
            canvas,
            Number(progress.value) / 1000,
            label.value.trim() || label.placeholder,
            dates.checked
        );
    }
    function controls() {
        for (const el of root.querySelectorAll("input,select,button"))
            el.disabled =
                saving ||
                (!draw &&
                    el.matches(
                        ".png,.mp4,.play,.copy-link,.copy-embed,[type=range]"
                    ));
        saveList.disabled = saving || !picked.size;
        updateProgress();
        apply.disabled =
            saving || !matches().length || matches().length > limit;
        for (const el of choices.querySelectorAll("input"))
            el.disabled = saving || (!el.checked && picked.size >= limit);
    }
    async function refresh() {
        manual.hidden = true;
        saveList.textContent = "Save to my list";
        pause();
        const job = ++version,
            records = rows();
        draw = null;
        controls();
        progress.value = 1000;
        label.placeholder = automaticLabel(records);
        canvas.setAttribute(
            "aria-label",
            "Timeline preview · " + records.map(name).join(", ")
        );
        status.textContent = records.length
            ? "Loading artwork…"
            : "Choose titles to start your timeline.";
        canvas.width = frame.value === "wide" ? 1280 : 720;
        canvas.height = frame.value === "wide" ? 720 : 1280;
        if (!records.length) return;
        try {
            const render = await prepare(records, sky.value);
            if (signal.aborted || job !== version) return;
            draw = render;
            paint();
            status.textContent = "MarvelOrder.com watermark included";
        } catch {
            if (job !== version) return;
            draw = null;
            status.textContent =
                "Couldn’t render artwork. Try another selection.";
        }
        controls();
    }
    function list() {
        const results = matches();
        selected.textContent = "Selected · " + picked.size;
        selected.setAttribute("aria-pressed", String(only));
        apply.textContent =
            results.length > limit
                ? "Narrow " +
                  results.length +
                  " results to " +
                  limit +
                  " or fewer"
                : "Replace selection with " + results.length + " results";
        apply.hidden = only;
        $(".order-note").textContent = only
            ? "Move titles up or down. Uncheck to remove."
            : "Choose Selected to reorder titles.";
        choices.replaceChildren();
        for (const r of only ? rows() : results) {
            const item = document.createElement("label"),
                check = document.createElement("input"),
                year = document.createElement("small");
            check.type = "checkbox";
            check.checked = picked.has(r);
            year.textContent = r.date?.slice(0, 4) || "TBA";
            item.append(check, document.createTextNode(name(r)), year);
            const entry = document.createElement("div");
            entry.append(item);
            choices.append(entry);
            if (only) {
                const order = rows();
                const i = order.indexOf(r);
                for (const delta of [-1, 1]) {
                    const pos = i + delta;
                    if (!order[pos]) continue;
                    const move = document.createElement("button");
                    move.textContent = delta < 0 ? "↑" : "↓";
                    move.setAttribute(
                        "aria-label",
                        "Move " + name(r) + (delta < 0 ? " up" : " down")
                    );
                    move.onclick = () => {
                        [order[i], order[pos]] = [order[pos], order[i]];
                        picked = new Set(order);
                        list();
                        const moved = choices.children[pos];
                        const target = [
                            ...moved.querySelectorAll("button"),
                        ].find((b) => b.textContent === move.textContent);
                        (target || moved.querySelector("input")).focus();
                        refresh();
                    };
                    entry.append(move);
                }
            }
            check.onchange = () => {
                if (check.checked) picked.add(r);
                else picked.delete(r);
                selected.textContent = "Selected · " + picked.size;
                if (only) list();
                refresh();
            };
        }
        if (!choices.children.length)
            choices.textContent = only
                ? "No titles selected."
                : "No matching releases.";
        controls();
    }
    function show(value) {
        only = value;
        list();
        choices.scrollTop = 0;
    }
    for (const input of [phaseMenu, scope, kind, search])
        input.oninput = () => show(false);
    selected.onclick = () => show(!only);
    $(".clear").onclick = () => {
        picked.clear();
        show(false);
        refresh();
    };
    apply.onclick = () => {
        picked = new Set(matches());
        show(false);
        refresh();
    };
    frame.onchange = sky.onchange = refresh;
    dates.onchange = label.oninput = paint;
    progress.oninput = () => {
        pause();
        paint();
    };
    duration.onchange = pause;
    play.onclick = () => {
        if (raf) return pause();
        const start =
            performance.now() -
            (progress.value >= 1000 ? 0 : progress.value * seconds());
        play.textContent = "Pause";
        function tick(now) {
            progress.value = Math.min(1000, (now - start) / seconds());
            paint();
            if (progress.value >= 1000) pause();
            else raf = requestAnimationFrame(tick);
        }
        raf = requestAnimationFrame(tick);
    };
    async function save(video) {
        if (!draw || saving) return;
        pause();
        saving = true;
        controls();
        status.textContent = "Preparing download…";
        const out = document.createElement("canvas");
        out.width = canvas.width * (video ? 1.5 : 3);
        out.height = canvas.height * (video ? 1.5 : 3);
        const title = label.value.trim() || label.placeholder;
        const render = (p) => draw(out, p, title, dates.checked);
        try {
            let blob;
            if (video)
                blob = await window.encodeTimeline(
                    out,
                    render,
                    seconds(),
                    signal,
                    (n) => (status.textContent = "Encoding H.264 · " + n + "%")
                );
            else {
                render(1);
                blob = await new Promise((resolve) =>
                    out.toBlob(resolve, "image/png")
                );
            }
            signal.throwIfAborted();
            if (!blob?.size)
                throw Error("Empty file. Try a smaller selection.");
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download =
                "marvelorder-" +
                title.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
                "-" +
                frame.value +
                (video ? ".mp4" : ".png");
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 60000);
            status.textContent =
                "Download started · " + out.width + " × " + out.height;
        } catch (err) {
            if (!signal.aborted) status.textContent = err.message;
        } finally {
            out.width = 0;
            saving = false;
            controls();
        }
    }
    $(".png").onclick = () => save(false);
    $(".mp4").onclick = () => save(true);
    const manual = $(".copy-manual");
    root.oninput = () => {
        manual.hidden = true;
    };
    async function copy(embedded) {
        const url = timelineURL(rows(), {
            dates: dates.checked,
            seconds: seconds(),
            frame: frame.value,
            label: label.value,
            sky: sky.value,
            embed: embedded,
        });
        // Keep the short address until the creator changes a title or setting.
        const copyLink = creator && url === timelineURL(shared.records, shared)
            ? new URL("./for/" + creator + "/", import.meta.url).href
            : url;
        const ratio = frame.value === "wide" ? "16/9" : "9/16";
        const content = embedded
            ? `<iframe src="${url}" title="Marvel timeline" loading="lazy" style="width:100%;aspect-ratio:${ratio};border:0"></iframe>`
            : copyLink;
        try {
            await navigator.clipboard.writeText(content);
            manual.hidden = true;
            status.textContent = embedded
                ? "Embed code copied."
                : "Timeline link copied.";
        } catch {
            status.textContent = "Select and copy the text above.";
            manual.hidden = false;
            manual.value = content;
            manual.select();
        }
    }
    $(".copy-link").onclick = () => copy(false);
    $(".copy-embed").onclick = () => copy(true);
    if (shared) {
        picked = new Set(shared.records);
        phaseMenu.value = scope.value = "all";
        if (shared.frame) {
            frame.value = shared.frame;
            dates.checked = shared.dates;
            duration.value = shared.seconds + " s";
            label.value = shared.label;
            sky.value = shared.sky;
        }
        show(true);
        watchMode(Boolean(creator));
        refresh();
        return;
    }
    switchView.textContent = "View watchlist";
    const initial = matches();
    const start = Math.max(
        0,
        Math.min(initial.length - limit, initial.indexOf(here) - limit / 2)
    );
    picked = new Set(initial.slice(start, start + limit));
    list();
    refresh();
}
