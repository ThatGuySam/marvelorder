import { prepare } from "./export.js";
import { phases, name } from "./routes.js";

const limit = 24;
const fold = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function studio(article, api, data, signal) {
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
      <div class="settings">
        <label>Timeline label<input maxlength="32" placeholder="Automatic"></label>
        <label>Frame<select class="frame"><option value="wide">16:9 Landscape</option><option value="tall">9:16 Portrait</option></select></label>
        <label>Sky<select class="sky"><option>Nebula</option><option>Aurora</option><option>Stars</option></select></label>
      </div>
      <label class="dates"><input type="checkbox" checked> Show dates</label>
      <div class="saves"><button class="png">Save PNG · 4K</button><button class="mp4 primary">Save MP4 · HD</button></div>
      <div role="status"></div>
    </div>
    <div class="library">
      <div class="tools"><strong>Titles</strong><button class="selected">Selected</button><button class="clear">Clear</button></div>
      <select class="phase" aria-label="Phase"><option value="all">All eras</option></select>
      <div class="filters">
        <select class="scope" aria-label="Collection"><option value="all">All Marvel</option><option value="mcu">Marvel Studios</option></select>
        <select class="kind" aria-label="Type"><option value="all">All formats</option><option value="film">Films</option><option value="tv">Series</option></select>
      </div>
      <input type="search" aria-label="Find titles" placeholder="Search these releases">
      <button class="apply"></button>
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
    scope.value = api.getAll() ? "all" : "mcu";
    sky.value = api.getMode();
    let picked = new Set(),
        only = false,
        draw,
        version = 0,
        raf = 0,
        saving = false;
    const seconds = () => parseInt(duration.value);
    const rows = () => data.filter((r) => picked.has(r));
    const matches = () =>
        data.filter(
            (r) =>
                (phaseMenu.value === "all" || r.phase === +phaseMenu.value) &&
                (scope.value === "all" || r.mcu) &&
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
                saving || (!draw && el.matches(".png,.mp4,.play,[type=range]"));
        apply.disabled =
            saving || !matches().length || matches().length > limit;
        for (const el of choices.querySelectorAll("input"))
            el.disabled = saving || (!el.checked && picked.size >= limit);
    }
    async function refresh() {
        pause();
        const job = ++version,
            records = rows();
        draw = null;
        controls();
        progress.value = 1000;
        const single = new Set(records.map((r) => r.phase)).size === 1;
        label.placeholder = single
            ? phases[records[0].phase]
            : "Release timeline";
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
        choices.replaceChildren();
        for (const r of only ? rows() : results) {
            const item = document.createElement("label"),
                check = document.createElement("input"),
                year = document.createElement("small");
            check.type = "checkbox";
            check.checked = picked.has(r);
            year.textContent = r.date?.slice(0, 4) || "TBA";
            item.append(check, document.createTextNode(name(r)), year);
            choices.append(item);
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
    const initial = matches();
    const start = Math.max(
        0,
        Math.min(initial.length - limit, initial.indexOf(here) - limit / 2)
    );
    picked = new Set(initial.slice(start, start + limit));
    list();
    refresh();
}
