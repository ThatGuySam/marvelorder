import { space } from "./space.js";
import { data, installUI, nativeScroll, initialScope, collection } from "./ui.js";
const $ = (s) => document.querySelector(s),
    rail = $("#rail"),
    c = rail.getContext("2d"),
    dialog = $("dialog");
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    mix = (a, b, t) => a + (b - a) * t;
const names = [
    "Before the MCU",
    "Phase One",
    "Phase Two",
    "Phase Three",
    "Phase Four",
    "Phase Five",
    "Phase Six",
    "Upcoming",
    "Mutant Saga",
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let moving = !reduced.matches,
    mode = "Nebula",
    scope = initialScope,
    rows,
    groups,
    w,
    h,
    vertical,
    step,
    dpr;
let pos = 0,
    z = 1,
    target = 1,
    velocity = 0,
    dirty = true,
    hover = -1,
    hits = [],
    phase = -1,
    changed = 0,
    focus = -1,
    previousPhase = -1,
    direction = 1,
    previousPos = 0;
let selected = null,
    selectedAt = 0;
const pointers = new Map();
document.documentElement.classList.toggle("native-scroll", nativeScroll);
let scrollStep, painted = false;
function setRange() {
    scrollStep = step * (nativeScroll && z > 0.46 ? z : 1);
    const range = Math.ceil((rows.length - 1) * scrollStep);
    document.body.style.height = nativeScroll && vertical && CSS.supports("height", "100dvh")
        ? `calc(100dvh + ${range}px)` : h + range + "px";
}
const sky = space($("#sky"), () => {
    dirty = true;
});
const phaseName = (p) => names[p] ?? "Marvel";
const canHover = matchMedia("(hover: hover) and (pointer: fine)");
const artwork = new WeakMap();
const reveals = new WeakMap();
const hoverStates = new Map();
const dateLabels = new WeakMap();
const zoomStops = [0.12, 0.5, 0.75, 1, 1.25];
// Sam/Emil entrance: cubic-bezier(0.23, 1, 0.32, 1).
function easeOut(t) {
    t = clamp(t, 0, 1);
    let low = 0,
        high = 1,
        u = t;
    for (let i = 0; i < 12; i++) {
        const x =
            3 * (1 - u) ** 2 * u * 0.23 + 3 * (1 - u) * u * u * 0.32 + u ** 3;
        if (x < t) low = u;
        else high = u;
        u = (low + high) / 2;
    }
    return t === 0 || t === 1 ? t : 1 - (1 - u) ** 3;
}
const fit = 0.12;
const mapAmount = () => clamp((0.46 - z) / (0.46 - fit), 0, 1);
function setup(p) {
    const url = new URL(location.href);
    if (scope !== "all") url.searchParams.set("scope", scope);
    else if (["mcu","studios"].includes(url.searchParams.get("scope"))) url.searchParams.delete("scope");
    if (url.href !== location.href) history.replaceState(history.state, "", url);
    const selected = rows?.[Math.round(pos)];
    rows = collection(scope);
    // Keep actual row indices even when a phase appears in several runs.
    groups = [...new Set(rows.map((r) => r.phase))].map((p) => ({
        p,
        start: rows.findIndex((r) => r.phase === p),
        items: rows.flatMap((r, i) => (r.phase === p ? [{ r, i }] : [])),
    }));
    $("#catalog span").textContent = scope === "all" ? "All Marvel" : scope === "mcu" ? "MCU only" : "Marvel Studios";
    phase = focus = -1;
    if (selected) {
        const retained = rows.indexOf(selected);
        pos =
            retained >= 0
                ? retained
                : groups.find((g) => g.p === p)?.start ?? 0;
    } else if (Number.isFinite(window.initialIndex)) {
        pos = clamp(Math.round(window.initialIndex), 0, rows.length - 1);
    } else {
        const today = new Date().toISOString().slice(0, 10);
        const upcoming = rows.findIndex(
            (r) => r.mcu && r.date && r.date >= today
        );
        pos = upcoming >= 0 ? upcoming : rows.findLastIndex((r) => r.date);
        pos = Math.max(0, pos);
    }
    previousPos = pos;
    layout();
}
function layout(event) {
    // lvh is stable through Safari chrome transitions. Only the spacer
    // follows dvh, so the last title stays reachable without a scroll write.
    const portrait = innerHeight > innerWidth;
    const height = nativeScroll && portrait ? $("#sky").clientHeight : innerHeight;
    if (event?.type === "resize" && nativeScroll && portrait && vertical &&
        w === innerWidth && h === height && dpr === Math.min(devicePixelRatio, 2)) return;
    w = innerWidth;
    h = height;
    vertical = portrait;
    step = vertical ? clamp(h / 6, 82, 170) : clamp(w / 10, 100, 220);
    dpr = Math.min(devicePixelRatio, 2);
    // The backing store is sized just before painting. A resize while
    // the renderer is suspended behind a panel must not clear the rail.
    setRange();
    $("nav").replaceChildren();
    for (const g of groups) {
        const b = document.createElement("button");
        b.textContent =
            g.p === 7
                ? "…"
                : g.p === 8
                ? "M"
                : g.p === 0
                ? "0"
                : w <= 1100 || h <= 500
                ? g.p
                : "Phase " + g.p;
        b.title = b.ariaLabel = phaseName(g.p);
        b.onclick = () =>
            jump(g.items[Math.min(4, Math.floor((g.items.length - 1) / 2))].i);
        $("nav").append(b);
    }
    phase = -1;
    move(pos);
}
function move(i) {
    pos = clamp(i, 0, rows.length - 1);
    scrollTo(0, pos * scrollStep);
    dirty = true;
}
function jump(i) {
    velocity = 0;
    target = 1;
    hover = -1;
    if ((nativeScroll && z !== 1) || phase < 0 || z < 0.8 || reduced.matches || Math.abs(i - pos) > 10)
        move(i);
    else
        scrollTo({
            top: clamp(i, 0, rows.length - 1) * scrollStep,
            behavior: "smooth",
        });
    dirty = true;
}
history.scrollRestoration = "manual";
setup();
const ui = installUI({
    highlight(row) {
        if (!selected && !row) return;
        if (row && !rows.includes(row) && data.includes(row)) {
            scope = "all";
            setup(row.phase);
        }
        selected = row;
        selectedAt = performance.now();
        velocity = 0;
        hover = -1;
        dirty = true;
    },
    getRows: () => rows,
    getScope: () => scope,
    setScope: (v) => {
        scope = v;
        setup(phase);
    },
    jump,
    setMode: (v) => {
        mode = v;
        dirty = true;
    },
    setMoving: (v) => {
        moving = v;
        dirty = true;
    },
    getMoving: () => moving,
    getMode: () => mode,
    getIndex: () => Math.round(pos),
    getPhase: () => phase,
    getZoom: () => z,
});
addEventListener("resize", layout);
let scrolling = false, rest;
addEventListener("scroll", () => {
    pos = clamp(scrollY / scrollStep, 0, rows.length - 1);
    if (!releases.hidden) {
        if (!scrolling) {
            scrolling = true;
            document.documentElement.classList.add("scrolling");
        }
        clearTimeout(rest);
        rest = setTimeout(() => {
            scrolling = false;
            document.documentElement.classList.remove("scrolling");
            dirty = true;
        }, 110);
        // Native scrolling already moved the rows. Only the fixed caption
        // needs new pixels when crossing into a different phase.
        if (rows[Math.round(pos)].phase === phase) return;
    }
    dirty = true;
}, { passive: true });
document.fonts.load("36px Bebas").then(() => {
    phaseGlyphs.clear();
    dirty = true;
});
function text(label, x, y, size, font = "Arial", spacing = 0, max = w) {
    c.font = (font === "Arial" ? "bold " : "") + size + "px " + font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.letterSpacing = spacing + "px";
    c.fillText(label, x + spacing / 2, y, max);
    c.shadowBlur = 0;
    c.letterSpacing = "0px";
}
function line(x, y, X, Y, opacity = 1, width = 1) {
    c.strokeStyle = "rgba(235,241,255," + opacity + ")";
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
}
function dot(x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
}
const overview = new Image();
overview.decoding = "async";
overview.onload = overview.onerror = () => (dirty = true);
overview.src = "/overview.webp";
function sprite(r, small) {
    if (small && r.tile && overview.naturalWidth)
        return { atlas: true, ready: true };
    if (small && r.tile && !overview.complete) return {};

    let asset = artwork.get(r);
    if (!asset) {
        asset = {
            image: new Image(),
            ready: false,
            failed: false,
            sizes: new Map(),
        };
        artwork.set(r, asset);
        asset.image.decoding = "async";
        asset.image.onload = () => {
            asset.ready = true;
            dirty = true;
        };
        asset.image.onerror = () => {
            asset.failed = true;
            dirty = true;
        };
        if (r.logo) asset.image.src = r.logo;
        else asset.failed = true;
    }
    if (!asset.ready) return asset;
    // Two bounded rasters per artwork: tiny overview and full timeline. Brightness
    // and source cropping happen once, never on Firefox's hot canvas draw path.
    const key = small ? 96 : 640;
    if (!asset.sizes.has(key)) {
        const im = asset.image;
        const [sx, sy, iw, ih, light] = r.box || [
            0,
            0,
            im.naturalWidth,
            im.naturalHeight,
            1,
        ];
        const scale = Math.min(1, key / Math.max(iw, ih));
        const tile = document.createElement("canvas");
        tile.width = Math.max(1, Math.round(iw * scale));
        tile.height = Math.max(1, Math.round(ih * scale));
        const ctx = tile.getContext("2d");
        if (+light > 1) ctx.filter = `brightness(${light})`;
        ctx.drawImage(im, sx, sy, iw, ih, 0, 0, tile.width, tile.height);
        asset.sizes.set(key, tile);
    }
    return { ...asset, tile: asset.sizes.get(key) };
}
function mark(r, i, x, y, width, height, small, asset) {
    const state = hoverStates.get(i);
    const hoverScale = reduced.matches
        ? i === hover
            ? 1.05
            : 1
        : 1 + 0.07 * (state?.value ?? 0);
    if (asset.atlas) {
        const [sx, sy, iw, ih] = r.tile;
        const f = hoverScale * Math.min(width / iw, height / ih);
        c.drawImage(
            overview,
            sx,
            sy,
            iw,
            ih,
            x - (iw * f) / 2,
            y - (ih * f) / 2,
            iw * f,
            ih * f
        );
    } else if (asset.tile) {
        const im = asset.tile;
        const f = hoverScale * Math.min(width / im.width, height / im.height);
        const a = f * im.width,
            b = f * im.height;
        c.drawImage(im, x - a / 2, y - b / 2, a, b);
    }
    let bottom;
    if (asset.tile || asset.atlas) {
        const ratio = asset.atlas
            ? r.tile[3] / r.tile[2]
            : asset.tile.height / asset.tile.width;
        bottom = y + hoverScale * Math.min(height, width * ratio) / 2;
    } else if (asset.failed) {
        const words = r.title.toUpperCase().split(" "),
            n = Math.ceil(words.length / 2);
        const size = Math.min(height * 0.42, width * 0.14);
        bottom = y + size * (words.length > 1 ? 1.04 : 0.52);
        text(
            words.slice(0, n).join(" "),
            x,
            y - (words.length > 1 ? size * 0.52 : 0),
            size,
            "Bebas",
            1,
            width
        );
        if (words.length > 1)
            text(
                words.slice(n).join(" "),
                x,
                y + size * 0.52,
                size,
                "Bebas",
                1,
                width
            );
    }
    if (r.season && !small && z > 0.7 && bottom)
        text(r.season.toUpperCase(), x, bottom + 12, 10, "Arial", 1.5, width);
    hits.push({ i, x, y, a: width / 2 + 4, b: Math.max(22, height / 2 + 6) });
}
function reveal(r, now, order) {
    if (reduced.matches) return 1;
    const asset = artwork.get(r);
    if (!asset?.ready && !asset?.failed) return 0;
    if (!reveals.has(r)) reveals.set(r, now + Math.min(order, 8) * 40);
    const t = clamp((now - reveals.get(r)) / 250, 0, 1);
    if (t < 1) dirty = true;
    return easeOut(t);
}
const phaseGlyphs = new Map();
function phaseLabel(p, now, outgoing, length, center, size, spacing) {
    const label = phaseName(p).toUpperCase();
    const key = `${label}:${size}:${spacing}`;
    let glyphs = phaseGlyphs.get(key);
    c.font = `${size}px Bebas`;
    if (!glyphs) {
        glyphs = [...label].map((char) => ({
            char,
            width: c.measureText(char).width,
        }));
        // Bound cache while zooming, with stable end-state measurements retained.
        if (phaseGlyphs.size > 80) phaseGlyphs.clear();
        phaseGlyphs.set(key, glyphs);
    }
    const total =
        glyphs.reduce((n, g) => n + g.width, 0) + (glyphs.length - 1) * spacing;
    const scale = Math.min(1, (length * 0.72) / total);
    c.save();
    c.translate(...(vertical ? [center, length / 2] : [length / 2, center]));
    if (vertical) c.rotate(Math.PI / 2);
    c.scale(scale, scale);
    let x = -total / 2;
    const baseAlpha = c.globalAlpha;
    glyphs.forEach(({ char, width }, j) => {
        const order = direction > 0 ? j : glyphs.length - j - 1;
        const t = reduced.matches
            ? 1
            : clamp(
                  (now - changed - (outgoing ? 0 : order * 30)) /
                      (outgoing ? 160 : 250),
                  0,
                  1
              );
        const e = easeOut(t);
        c.globalAlpha = baseAlpha * (outgoing ? 1 - e : e);
        const offset = reduced.matches
            ? 0
            : direction * (outgoing ? -36 * e : 28 * (1 - e));
        text(char, x + width / 2 + offset, 2, size, "Bebas");
        x += width + spacing;
        if (t < 1) dirty = true;
    });
    c.restore();
}
function date(r) {
    if (dateLabels.has(r)) return dateLabels.get(r);
    if (!r.date) return "TBA";
    if (r.date.length === 4) return r.date;
    const label = new Date(
        r.date + (r.date.length === 7 ? "-01" : "") + "T00:00:00Z"
    )
        .toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
            day: r.date.length > 7 ? "numeric" : undefined,
            timeZone: "UTC",
        })
        .toUpperCase();
    dateLabels.set(r, label);
    return label;
}
// Place the moving content in document coordinates. Safari can composite it
// without waiting for a scroll event, image decoding or the next canvas frame.
const releases = document.createElement("div");
releases.id = "releases";
releases.hidden = true;
releases.setAttribute("aria-hidden", "true");
if (nativeScroll) rail.before(releases);
let builtFor, geometry, lastDetail = -1, layerFailed = false;
function buildReleases() {
    if (builtFor === rows && geometry === [w,h,z].join()) return;
    builtFor = rows;
    geometry = [w,h,z].join();
    lastDetail = -1;
    const width = w * 0.326 * z, height = step * 0.69 * z;
    const offset = w * 0.286 * Math.min(z, 1.04);
    releases.style.setProperty("--unit", z + "px");
    const items = rows.map((r, i) => {
        const side = i % 2 ? 1 : -1;
        const row = document.createElement("div");
        row.style.top = h / 2 + i * scrollStep + "px";
        row.style.left = w / 2 + side * offset + "px";
        const dot = document.createElement("i");
        dot.style.left = side * (19 * z - offset) + "px";
        const line = document.createElement("b");
        const end = width / 2 + (side < 0 && r.season ? 23 : 10) * z;
        line.style.left = (side > 0 ? 24 * z - offset : end) + "px";
        line.style.width = Math.max(0, offset - 24 * z - end) + "px";
        const logo = document.createElement("span");
        const [sx,sy,iw,ih] = r.tile || [0,0,width,height];
        const scale = Math.min(width/iw,height/ih);
        logo.style.width = iw * scale + "px";
        logo.style.height = ih * scale + "px";
        if (r.tile) {
            logo.style.backgroundImage = `url("${overview.src}")`;
            logo.style.backgroundSize = overview.naturalWidth * scale + "px auto";
            logo.style.backgroundPosition = `${-sx * scale}px ${-sy * scale}px`;
        } else logo.textContent = r.title;
        const label = document.createElement("time");
        label.textContent = date(r);
        label.style.top = height / 2 + 24 * z + "px";
        row.append(dot,line,logo,label);
        if (r.season && z > 0.7) {
            const season = document.createElement("small");
            season.textContent = r.season;
            season.style.top = ih * scale / 2 + 12 + "px";
            row.append(season);
        }
        return row;
    });
    releases.replaceChildren(...items);
}
// Upgrade only the resting viewport. The atlas stays underneath while the
// network is busy and if an individual logo cannot be fetched.
function sharpen(index) {
    const radius = Math.ceil(h / scrollStep / 2) + 1;
    if (lastDetail !== index) {
        releases.querySelectorAll("canvas").forEach(tile => {
            if (Math.abs(+tile.dataset.row - index) > radius) tile.remove();
        });
        lastDetail = index;
    }
    // Nearest first, one new decode and raster per frame. A burst here is a
    // long task exactly when the next touch wants the thread.
    for (let d = 0; d <= radius; d++) {
        for (const i of d ? [index - d, index + d] : [index]) {
            const row = rows[i];
            if (!row?.tile) continue;
            const holder = releases.children[i].querySelector("span");
            if (holder.firstChild) continue;
            const cached = artwork.get(row)?.sizes.has(640);
            const { tile } = sprite(row, false);
            if (!tile) continue;
            tile.dataset.row = i;
            holder.append(tile);
            if (!cached) {
                dirty = true;
                return;
            }
        }
    }
}

function draw(now, pos, z) {
    const selectedIndex = rows.indexOf(selected);
    const highlight = selectedIndex >= 0 && dialog.open && !vertical && w > 740;
    const progress =
        highlight && !reduced.matches
            ? clamp((now - selectedAt) / 300, 0, 1)
            : 1;
    const strength = easeOut(progress);
    const available = highlight ? dialog.getBoundingClientRect().left : w;
    if (highlight) {
        pos = selectedIndex;
        z = clamp(z, 0.75, 1);
    }
    dirty = false;
    if (progress < 1) dirty = true;
    hits = [];
    let revealOrder = 0;
    let documentRail = nativeScroll && !layerFailed && vertical && z === target && !live &&
        z > 0.46 && overview.naturalWidth > 0;
    if (documentRail) {
        buildReleases();
        // Validate once at handoff, never during momentum. Older CSS can
        // leave the rows unpositioned or clip them at the first screen.
        if (releases.hidden) {
            releases.hidden = false;
            const end = h / 2 + (rows.length - 1) * scrollStep;
            if (releases.offsetHeight < end ||
                Math.abs(releases.lastElementChild.offsetTop - end) > 1) {
                layerFailed = true;
                documentRail = false;
            }
        }
        if (documentRail && !scrolling) sharpen(Math.round(pos));
    }
    if (releases.hidden === documentRail) releases.hidden = !documentRail;
    const density = dpr;
    const pixelsWide = Math.floor(w * density);
    const pixelsHigh = Math.floor(h * density);
    if (rail.width !== pixelsWide) rail.width = pixelsWide;
    if (rail.height !== pixelsHigh) rail.height = pixelsHigh;
    c.setTransform(density, 0, 0, density, 0, 0);
    c.clearRect(0, 0, w, h);
    c.fillStyle = "white";
    const index = Math.round(pos),
        p = rows[index].phase,
        m = highlight ? 0 : mapAmount();
    rail.classList.toggle("map", m > 0);
    if (phase !== p) {
        previousPhase = phase;
        direction = pos >= previousPos ? 1 : -1;
        changed = now;
        phase = p;
        [...$("nav").children].forEach((b, j) =>
            b.setAttribute("aria-current", groups[j].p === p)
        );
    }
    if (!scrolling && index !== focus) {
        focus = index;
        ui.sync(p, index);
        $("output").textContent = phaseName(p) + ", " + rows[index].title;
    }
    previousPos = pos;
    if (!scrolling) {
        $("#reset").textContent = Math.round(z * 100) + "%";
        $("#overview span").textContent = target < 0.46 ? "Timeline" : "Overview";
        $("#overview").ariaLabel =
            target < 0.46 ? "Return to timeline" : "Show overview";
        $("#prev").hidden = $("#next").hidden = vertical || m > 0;
        $("#prev").disabled = pos < 0.01;
        $("#next").disabled = pos > rows.length - 1.01;
        $("#out").disabled = target <= fit;
        $("#in").disabled = target >= 1.25;
    }
    const gap = (vertical ? 19 : Math.min(36, h * 0.042)) * z;
    const center = (vertical ? w : h) / 2;
    const length = vertical ? h : available;
    const xy = (a, b) => (vertical ? [b, a] : [a, b]);
    if (m < 1) {
        c.globalAlpha = highlight ? 0.7 : 1 - m;
        for (const sign of [-1, 1]) {
            const b = center + sign * gap;
            c.shadowColor = "#bfcaff";
            c.shadowBlur = 7;
            line(...xy(0, b), ...xy(length, b), 0.9, 1.6);
            c.shadowBlur = 0;
        }
        const size = (vertical ? 24 : Math.min(48, h * 0.057)) * z;
        const spacing = (vertical ? 7 : 14) * z;
        if (previousPhase >= 0 && now - changed < 160 && !reduced.matches)
            phaseLabel(previousPhase, now, true, length, center, size, spacing);
        phaseLabel(p, now, false, length, center, size, spacing);
    }
    if (documentRail) return;
    const pad = h < 500 ? 58 : Math.min(98, h * 0.12),
        rh = (h - pad * 2) / groups.length;
    for (const [j, g] of groups.entries()) {
        const cy = pad + (j + 0.5) * rh,
            left = w < 600 ? 85 : 160,
            sw = (w - left - 24) / g.items.length;
        if (m > 0) {
            c.globalAlpha = m;
            text(
                phaseName(g.p).toUpperCase(),
                left / 2,
                cy,
                Math.min(w < 600 ? 14 : 22, rh * 0.55),
                "Bebas",
                1,
                left - 14
            );
            line(left, cy, w - 20, cy, 0.6);
            hits.push({
                i: g.start,
                x: left / 2,
                y: cy,
                a: left / 2,
                b: rh / 2,
            });
        }
        g.items.forEach(({ r, i }, k) => {
            const side = i % 2 ? 1 : -1,
                a = length / 2 + (i - pos) * step * z;
            if (!m && (a < -step * 1.3 || a > length + step * 1.3)) return;
            const chosen = highlight && i === selectedIndex;
            const far = Math.floor(i / 2) % 2 === 0;
            const distance = vertical
                ? w * 0.286
                : h * (h < 530 ? 0.245 : far ? 0.293 : 0.21);
            const b = center + side * distance * Math.min(z, 1.04),
                edge = center + side * gap;
            const [rx, ry] = xy(a, b);
            let width = (vertical ? w * 0.326 : step * 1.7) * z,
                height =
                    (vertical ? step * 0.69 : h * (h < 530 ? 0.16 : 0.131)) * z;
            if (chosen) {
                const scale = 1 + strength * 0.36;
                width *= scale;
                height *= scale;
            }
            if (m < 1) {
                c.globalAlpha = highlight && !chosen ? 0.38 : 1 - m;
                const stub = vertical ? width / 2 : height / 2;
                const begin = edge + side * (vertical ? 5 : 43) * z,
                    end =
                        b -
                        side * (stub + (side < 0 && r.season ? 23 : 10) * z);
                if ((end - begin) * side > 0)
                    line(...xy(a, begin), ...xy(a, end), 0.83, 1.25);
                dot(...xy(a, edge), 3 * z);
                const [dx, dy] = vertical
                    ? [b, a + height / 2 + 24 * z]
                    : [a, edge + side * 23 * z];
                text(
                    date(r),
                    dx,
                    dy,
                    (vertical ? 10 : clamp(w * 0.0098, 11, 16)) * z,
                    "Arial",
                    0.85 * z,
                    (vertical ? w * 0.35 : step * 1.32) * z
                );
            }
            const mx = left + (k + 0.5) * sw,
                my = cy + side * rh * 0.24;
            const x = mix(rx, mx, m),
                y = mix(ry, my, m);
            width = mix(width, sw * 1.72, m);
            height = mix(height, rh * 0.37, m);
            if (
                x + width < 0 ||
                x - width > w ||
                y + height < 0 ||
                y - height > h
            )
                return;
            const small = m > 0;
            const asset = sprite(r, small);
            const entry = asset.atlas ? 1 : reveal(r, now, revealOrder++);
            const along = reduced.matches ? 0 : 20 * (1 - entry) * direction;
            c.globalAlpha = entry * (highlight && !chosen ? 0.21 : 1);
            if (chosen) {
                c.shadowColor = "#c7afff70";
                c.shadowBlur = 22 * strength;
            }
            mark(
                r,
                i,
                x + (vertical ? 0 : along),
                y + (vertical ? along : 0),
                width,
                height,
                small,
                asset
            );
            c.shadowBlur = 0;
        });
    }
}
let last = 0;
function frame(now) {
    const dt = Math.min(45, now - last);
    for (const [i, state] of hoverStates) {
        const t = reduced.matches ? 1 : clamp((now - state.start) / 180, 0, 1);
        state.value = mix(state.from, i === hover ? 1 : 0, easeOut(t));
        if (t < 1) dirty = true;
        else if (i !== hover) hoverStates.delete(i);
    }
    last = now;
    if (
        (phase === -1 || !dialog.open || selected) &&
        !document.body.classList.contains("reading")
    ) {
        if (Math.abs(velocity) > 0.00004 && !pointers.size) {
            move(pos + velocity * dt);
            velocity *= Math.exp(-dt / 210);
        }
        if (z !== target) {
            z = mix(z, target, reduced.matches ? 1 : 1 - Math.exp(-dt / 90));
            if (Math.abs(z - target) < 0.002) z = target;
            dirty = true;
        }
        if ((!scrolling || releases.hidden) && (moving || dirty || now < 1800))
            sky(now, w, h, pos, moving, mode, dirty, mapAmount());
        if (dirty) {
            if (nativeScroll && z === target && scrollStep !== step * (z > 0.46 ? z : 1)) {
                setRange();
                move(pos);
            }
            draw(now, pos, z);
            if (!painted) {
                painted = true;
                clearTimeout(window.indexTimeout);
                if (!document.documentElement.classList.contains("starting") &&
                    $("#directory").scrollTop > 0) document.body.classList.add("reading");
                document.body.classList.add("ready");
                document.documentElement.classList.remove("starting");
            }
        }
    }
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
let settleTimer, live = false;
function settleZoom() {
    zoom(
        zoomStops.reduce((best, stop) =>
            Math.abs(stop - target) < Math.abs(best - target) ? stop : best
        )
    );
}
function zoom(value, anchor = 0.5, instant = false) {
    velocity = 0;
    clearTimeout(settleTimer);
    target = clamp(value, fit, 1.25);
    // Pinch and ctrl-wheel change z every frame. Rows are rebuilt on settle.
    live = instant;
    if (instant) {
        if (target > 0.46 && z > 0.46)
            move(
                pos +
                    (((anchor - 0.5) * (vertical ? h : w)) / step) *
                        (1 / z - 1 / target)
            );
        z = target;
    }
    dirty = true;
}
function pick(x, y) {
    if (!releases.hidden) {
        const near = Math.round((scrollY + y - h / 2) / scrollStep);
        // Neighbours sit on opposite sides and their boxes overlap at small zoom.
        for (const i of [near, near - 1, near + 1]) {
            if (i < 0 || i >= rows.length) continue;
            const cx = w / 2 + (i % 2 ? 1 : -1) * w * 0.286 * Math.min(z, 1.04);
            const cy = h / 2 + i * scrollStep - scrollY;
            if (Math.abs(x - cx) <= w * 0.163 * z + 4 &&
                Math.abs(y - cy) <= Math.max(22, step * 0.345 * z + 6)) return i;
        }
        return -1;
    }
    return (
        hits
            .filter((h) => Math.abs(x - h.x) <= h.a && Math.abs(y - h.y) <= h.b)
            .sort(
                (a, b) =>
                    Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y)
            )[0]?.i ?? -1
    );
}
let start, pinch;
const distance = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
};
const listen = (type, fn) => rail.addEventListener(type, fn, { passive: true });
listen("pointerdown", (e) => {
    if (e.button || pointers.size >= 2) return;
    rail.setPointerCapture(e.pointerId);
    velocity = 0;
    const p = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) start = { ...p, drag: false };
    else {
        if (start) start.drag = true;
        pinch = z / Math.max(1, distance());
    }
});
listen("pointermove", (e) => {
    const old = pointers.get(e.pointerId),
        x = e.clientX,
        y = e.clientY;
    if (!old) {
        const i =
            canHover.matches && e.pointerType !== "touch" ? pick(x, y) : -1;
        if (i !== hover) {
            if (hover >= 0) {
                const state = hoverStates.get(hover);
                hoverStates.set(hover, {
                    from: state?.value ?? 1,
                    value: state?.value ?? 1,
                    start: performance.now(),
                });
            }
            hover = i;
            if (i >= 0) {
                const state = hoverStates.get(i);
                hoverStates.set(i, {
                    from: state?.value ?? 0,
                    value: state?.value ?? 0,
                    start: performance.now(),
                });
            }
            dirty = true;
            rail.style.cursor = i < 0 ? "grab" : "pointer";
        }
        return;
    }
    pointers.set(e.pointerId, { x, y, time: e.timeStamp });
    if (pointers.size > 1) {
        if (safariPinch !== undefined) return;
        const [a, b] = pointers.values();
        zoom(
            pinch * distance(),
            vertical ? (a.y + b.y) / (2 * h) : (a.x + b.x) / (2 * w),
            true
        );
        return;
    }
    if (!start) return;
    if (!start.drag && Math.hypot(x - start.x, y - start.y) < 6) return;
    start.drag = true;
    // A native pan dispatches pointercancel. Never synthesize a second fling.
    if (nativeScroll && e.pointerType === "touch" && vertical) return;
    const dx = old.x - x,
        dy = old.y - y;
    if (z <= 0.46) return;
    const delta = (vertical ? dy : dx) / (step * z);
    velocity = mix(velocity, delta / Math.max(8, e.timeStamp - old.time), 0.5);
    move(pos + delta);
});
function resetGesture() {
    const ids = [...pointers.keys()];
    pointers.clear();
    for (const id of ids) {
        if (rail.hasPointerCapture(id)) rail.releasePointerCapture(id);
    }
    start = pinch = safariPinch = undefined;
    velocity = 0;
}
function endPointer(e) {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const dragged = start?.drag;
    const wasPinch = pinch !== undefined;
    pointers.delete(e.pointerId);
    if (e.type !== "pointerup") {
        resetGesture();
        if (live || wasPinch || !nativeScroll) settleZoom();
        return;
    }
    if (reduced.matches || e.timeStamp - old.time > 65 || wasPinch)
        velocity = 0;
    if (!dragged && !wasPinch) {
        const i = pick(e.clientX, e.clientY);
        if (i >= 0) z < 0.55 ? jump(i) : ui.details(rows[i]);
        else if (z < 0.46) jump(pos);
    }
    if (wasPinch) {
        settleZoom();
        pinch = undefined;
        velocity = 0;
    }
    if (pointers.size === 1) {
        const [remaining] = pointers.values();
        start = { ...remaining, drag: true };
    } else if (!pointers.size) start = undefined;
}
listen("pointerup", endPointer);
listen("pointercancel", endPointer);
listen("pointerleave", () => {
    if (hover >= 0) {
        const state = hoverStates.get(hover);
        hoverStates.set(hover, {
            from: state?.value ?? 1,
            value: state?.value ?? 1,
            start: performance.now(),
        });
        hover = -1;
        dirty = true;
    }
});
listen("lostpointercapture", (e) => {
    if (pointers.has(e.pointerId)) {
        resetGesture();
        settleZoom();
    }
});
addEventListener("blur", () => {
    resetGesture();
    settleZoom();
});
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        resetGesture();
        settleZoom();
    }
});
// Safari exposes native gesture events alongside pointer events. Claim only
// gestures begun over the rail; leave panels and native desktop scrolling alone.
let safariPinch;
rail.addEventListener(
    "gesturestart",
    (e) => {
        e.preventDefault();
        safariPinch = z;
        velocity = 0;
    },
    { passive: false }
);
rail.addEventListener(
    "gesturechange",
    (e) => {
        e.preventDefault();
        if (safariPinch !== undefined) zoom(safariPinch * e.scale, 0.5, true);
    },
    { passive: false }
);
rail.addEventListener(
    "gestureend",
    (e) => {
        e.preventDefault();
        safariPinch = undefined;
        resetGesture();
        settleZoom();
    },
    { passive: false }
);
function claimPinch(e) {
    if (e.touches.length > 1 && e.cancelable) e.preventDefault();
}
if (!nativeScroll) {
    rail.addEventListener("touchstart", claimPinch, { passive: false });
    rail.addEventListener("touchmove", claimPinch, { passive: false });
}
rail.onwheel = (e) => {
    velocity = 0;
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoom(
            target * Math.exp(-e.deltaY * 0.01),
            vertical ? e.clientY / h : e.clientX / w,
            true
        );
        settleTimer = setTimeout(settleZoom, 160);
    } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        if (z > 0.46)
            move(
                pos +
                    (Math.abs(e.deltaX) > Math.abs(e.deltaY)
                        ? e.deltaX
                        : e.deltaY) /
                        (step * z)
            );
    }
};
function stepBy(d) {
    jump(Math.round(pos) + d);
}
$("#prev").onclick = () => stepBy(-1);
$("#next").onclick = () => stepBy(1);
$("#overview").onclick = () => zoom(target < 0.46 ? 1 : fit);
$("#out").onclick = () =>
    zoom([...zoomStops].reverse().find((stop) => stop < target - 0.001) ?? fit);
$("#in").onclick = () =>
    zoom(zoomStops.find((stop) => stop > target + 0.001) ?? 1.25);
$("#reset").onclick = () => {
    safariPinch = undefined;
    resetGesture();
    zoom(1);
};
addEventListener("keydown", (e) => {
    if (
        document.body.classList.contains("reading") ||
        dialog.open ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
    )
        return;
    if (
        e.target.closest?.(
            "button, input, select, textarea, a, [contenteditable]"
        )
    )
        return;
    const actions = {
        ArrowRight: () => stepBy(1),
        ArrowLeft: () => stepBy(-1),
        ArrowUp: () => stepBy(-1),
        ArrowDown: () => stepBy(1),
        Home: () => jump(0),
        End: () => jump(rows.length - 1),
        Enter: () => ui.details(rows[Math.round(pos)]),
        "/": () => $("#find").click(),
        "+": () => $("#in").click(),
        "=": () => $("#in").click(),
        "-": () => $("#out").click(),
        Escape: () => $("#reset").click(),
    };
    if (actions[e.key]) {
        e.preventDefault();
        actions[e.key]();
    }
});
