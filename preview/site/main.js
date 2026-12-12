import { space } from "./space.js";
const $ = (s) => document.querySelector(s),
    rail = $("#rail"),
    c = rail.getContext("2d"),
    sky = space($("#sky")),
    dialog = $("dialog"),
    article = $("article");
const data = await (await fetch("data.json")).json();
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
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let moving = !reduced.matches,
    mode = "Nebula",
    all = false,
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
    cross = 0,
    velocity = 0,
    dirty = true,
    hover = -1,
    hits = [],
    phase = -1,
    changed = 0,
    focus = -1;
const pointers = new Map();
const phaseName = (p) => names[p];
const fit = 0.12;
const mapAmount = () => clamp((0.46 - z) / (0.46 - fit), 0, 1);
function setup(p = 5) {
    rows = data.filter((r) => all || r.mcu);
    groups = [...new Set(rows.map((r) => r.phase))].map((p) => ({
        p,
        start: rows.findIndex((r) => r.phase === p),
        items: rows.filter((r) => r.phase === p),
    }));
    $("#catalog span").textContent = all ? "All Marvel" : "Marvel Studios";
    phase = focus = -1;
    pos = groups.find((g) => g.p === p)?.start ?? 0;
    pos += Math.min(
        4,
        (groups.find((g) => g.start === pos)?.items.length - 1 || 0) / 2
    );
    layout();
}
function layout() {
    w = innerWidth;
    h = innerHeight;
    vertical = h > w;
    step = vertical ? clamp(h / 6, 82, 170) : clamp(w / 10, 100, 220);
    dpr = Math.min(devicePixelRatio, 2);
    rail.width = w * dpr;
    rail.height = h * dpr;
    document.body.style.height = h + Math.ceil((rows.length - 1) * step) + "px";
    $("nav").replaceChildren();
    for (const g of groups) {
        const b = document.createElement("button");
        b.textContent =
            g.p === 7
                ? "…"
                : g.p === 0
                ? "0"
                : w <= 1100 || h <= 500
                ? g.p
                : "Phase " + g.p;
        b.title = b.ariaLabel = phaseName(g.p);
        b.onclick = () => jump(g.start + Math.min(4, (g.items.length - 1) / 2));
        $("nav").append(b);
    }
    phase = -1;
    move(pos);
}
function move(i) {
    pos = clamp(i, 0, rows.length - 1);
    scrollTo(0, pos * step);
    dirty = true;
}
function jump(i) {
    velocity = cross = 0;
    target = 1;
    hover = -1;
    if (z < 0.8 || reduced.matches || Math.abs(i - pos) > 10) move(i);
    else
        scrollTo({
            top: clamp(i, 0, rows.length - 1) * step,
            behavior: "smooth",
        });
    dirty = true;
}
history.scrollRestoration = "manual";
setup();
addEventListener("resize", layout);
addEventListener("scroll", () => {
    pos = clamp(scrollY / step, 0, rows.length - 1);
    dirty = true;
});
document.fonts.load("36px Bebas").then(() => (dirty = true));
function text(label, x, y, size, font = "Arial", spacing = 0, max = w) {
    c.font = (font === "Arial" ? "bold " : "") + size + "px " + font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.letterSpacing = spacing + "px";
    c.shadowColor = "#000";
    c.shadowBlur = 5;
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
    c.shadowColor = "#d7daff";
    c.shadowBlur = 9;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
}
function mark(r, i, x, y, width, height, small) {
    if (!r.img && r.logo) {
        const im = (r.img = new Image());
        im.onload = im.onerror = () => (dirty = true);
        im.src = r.logo;
    }
    const scale = i === hover && !small ? 1.07 : 1;
    const im = r.img;
    if (im?.naturalWidth) {
        const [sx, sy, iw, ih, light] = r.box || [
            0,
            0,
            im.naturalWidth,
            im.naturalHeight,
            1,
        ];
        const f = scale * Math.min(width / iw, height / ih);
        const a = f * iw,
            b = f * ih;
        if (light > 1) c.filter = "brightness(" + light + ")";
        c.drawImage(im, sx, sy, iw, ih, x - a / 2, y - b / 2, a, b);
        c.filter = "none";
        if (r.season && !small && z > 0.7)
            text(
                r.season.toUpperCase(),
                x,
                y + b / 2 + 12,
                10,
                "Arial",
                1.5,
                width
            );
    } else if (!im || im.complete) {
        const words = r.title.toUpperCase().split(" "),
            n = Math.ceil(words.length / 2);
        const size = Math.min(height * 0.42, width * 0.14);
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
    hits.push({ i, x, y, a: width / 2 + 4, b: Math.max(22, height / 2 + 6) });
}
function date(r) {
    if (!r.date) return "TBA";
    if (r.date.length === 4) return r.date;
    return new Date(
        r.date + (r.date.length === 7 ? "-01" : "") + "T00:00:00Z"
    )
        .toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
            day: r.date.length > 7 ? "numeric" : undefined,
            timeZone: "UTC",
        })
        .toUpperCase();
}
function draw(now) {
    dirty = false;
    hits = [];
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.fillStyle = "white";
    const index = Math.round(pos),
        p = rows[index].phase,
        m = mapAmount();
    rail.classList.toggle("map", m > 0);
    if (phase !== p) {
        changed = phase < 0 ? 0 : now;
        phase = p;
        [...$("nav").children].forEach((b, j) =>
            b.setAttribute("aria-current", groups[j].p === p)
        );
    }
    if (index !== focus) {
        focus = index;
        $("output").textContent = phaseName(p) + ", " + rows[index].title;
    }
    $("#reset").textContent = Math.round(z * 100) + "%";
    $("#overview span").textContent = target < 0.46 ? "Timeline" : "Overview";
    $("#overview").ariaLabel =
        target < 0.46 ? "Return to timeline" : "Show overview";
    $("#prev").hidden = $("#next").hidden =
        vertical || m > 0 || Math.abs(cross) > 2;
    $("#prev").disabled = pos < 0.01;
    $("#next").disabled = pos > rows.length - 1.01;
    $("#out").disabled = target <= fit;
    $("#in").disabled = target >= 1.25;
    const gap = (vertical ? 19 : Math.min(36, h * 0.042)) * z;
    const center = (vertical ? w : h) / 2 + cross;
    const length = vertical ? h : w;
    const xy = (a, b) => (vertical ? [b, a] : [a, b]);
    if (m < 1) {
        c.globalAlpha = 1 - m;
        for (const sign of [-1, 1]) {
            const b = center + sign * gap;
            c.shadowColor = "#bfcaff";
            c.shadowBlur = 7;
            line(...xy(0, b), ...xy(length, b), 0.9, 1.6);
            c.shadowBlur = 0;
        }
        const t =
            reduced.matches || !changed
                ? 1
                : clamp((now - changed) / 330, 0, 1);
        const ease = 1 - (1 - t) ** 4;
        c.save();
        c.translate(...xy(length / 2, center));
        if (vertical) c.rotate(Math.PI / 2);
        c.globalAlpha *= ease;
        text(
            phaseName(p).toUpperCase(),
            0,
            2,
            (vertical ? 24 : Math.min(48, h * 0.057)) * z,
            "Bebas",
            (vertical ? 7 : 14) * z * (1.6 - 0.6 * ease),
            length * 0.55
        );
        c.restore();
        if (t < 1) dirty = true;
    }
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
        g.items.forEach((r, k) => {
            const i = g.start + k,
                side = i % 2 ? 1 : -1,
                a = length / 2 + (i - pos) * step * z;
            if (!m && (a < -step * 1.3 || a > length + step * 1.3)) return;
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
            if (m < 1) {
                c.globalAlpha = 1 - m;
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
            c.globalAlpha = 1;
            mark(
                r,
                i,
                mix(rx, mx, m),
                mix(ry, my, m),
                mix(width, sw * 1.72, m),
                mix(height, rh * 0.37, m),
                m > 0.1
            );
        });
    }
}
let last = 0;
function frame(now) {
    const dt = Math.min(45, now - last);
    last = now;
    if (!dialog.open) {
        if (Math.abs(velocity) > 0.00004 && !pointers.size) {
            move(pos + velocity * dt);
            velocity *= Math.exp(-dt / 210);
        }
        if (z !== target) {
            z = mix(z, target, reduced.matches ? 1 : 1 - Math.exp(-dt / 90));
            if (Math.abs(z - target) < 0.002) z = target;
            dirty = true;
        }
        if (moving || dirty || now < 1800)
            sky(now, w, h, pos, moving, mode, dirty);
        if (dirty) draw(now);
    }
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
let settleTimer;
function settleZoom() {
    if (target > fit && target < 0.46) zoom(target < 0.34 ? fit : 0.5);
    else if (Math.abs(target-1)<0.04) zoom(1);
}
function zoom(value, anchor = 0.5, instant = false) {
    velocity = 0;
    clearTimeout(settleTimer);
    target = clamp(value, fit, 1.25);
    if (target >= 0.98 || target < 0.46) cross = 0;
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
rail.onpointerdown = (e) => {
    if (e.button) return;
    rail.setPointerCapture(e.pointerId);
    velocity = 0;
    const p = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) start = { ...p, drag: false };
    else {
        start.drag = true;
        pinch = z / Math.max(1, distance());
    }
};
rail.onpointermove = (e) => {
    const old = pointers.get(e.pointerId),
        x = e.clientX,
        y = e.clientY;
    if (!old) {
        const i = pick(x, y);
        if (i !== hover) {
            hover = i;
            dirty = true;
            rail.style.cursor = i < 0 ? "grab" : "pointer";
        }
        return;
    }
    pointers.set(e.pointerId, { x, y, time: e.timeStamp });
    if (pointers.size > 1) {
        const [a, b] = pointers.values();
        zoom(
            pinch * distance(),
            vertical ? (a.y + b.y) / (2 * h) : (a.x + b.x) / (2 * w),
            true
        );
        return;
    }
    if (!start.drag && Math.hypot(x - start.x, y - start.y) < 6) return;
    start.drag = true;
    const dx = old.x - x,
        dy = old.y - y;
    if (z <= 0.46) return;
    const delta = (vertical ? dy : dx) / (step * z);
    velocity = mix(velocity, delta / Math.max(8, e.timeStamp - old.time), 0.5);
    if (z < 0.98) {
        const limit = (vertical ? w : h) * (0.46 - z*0.31);
        cross = clamp(cross - (vertical ? dx : dy), -limit, limit);
    }
    move(pos + delta);
};
rail.onpointerup = rail.onpointercancel = (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    pointers.delete(e.pointerId);
    if (pointers.size===1 && start.drag) settleZoom();
    if (
        e.type === "pointercancel" ||
        reduced.matches ||
        e.timeStamp - old.time > 65
    )
        velocity = 0;
    if (!start.drag && e.type === "pointerup") {
        const i = pick(e.clientX, e.clientY);
        if (i >= 0) z < 0.55 ? jump(i) : details(rows[i]);
        else if (z < 0.46) jump(pos);
    }
};
rail.onwheel = (e) => {
    velocity = 0;
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoom(
            target * Math.exp(-e.deltaY * 0.01),
            vertical ? e.clientY / h : e.clientX / w,
            true
        );
        settleTimer=setTimeout(settleZoom,160);
    } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || z !== 1) {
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
$("#out").onclick = () => zoom(target < 0.68 ? fit : target - 0.22);
$("#in").onclick = () => zoom(target < 0.46 ? 0.56 : target + 0.22);
$("#reset").onclick = () => zoom(1);
function panel(title) {
    velocity = 0;
    article.replaceChildren();
    const header = document.createElement("h2");
    header.textContent = title;
    article.append(header);
    if (!dialog.open) dialog.showModal();
}
function option(label, action, parent = article) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
        dialog.close();
        action();
    };
    parent.append(b);
}
function details(r) {
    panel([r.title, r.season].filter(Boolean).join(" · "));
    if (r.logo) {
        const im = new Image();
        im.src = r.logo;
        im.alt = "";
        article.append(im);
    }
    const p = document.createElement("p");
    p.textContent = phaseName(r.phase) + " · " + date(r);
    article.append(p);
    const a = document.createElement("a");
    a.href = r.url;
    a.textContent = "View on MarvelOrder.com ↗";
    a.target = "_blank";
    a.rel = "noopener";
    article.append(a);
}
$("#catalog").onclick = () => {
    panel("Release order");
    option("Marvel Studios", () => {
        all = false;
        setup(phase);
    });
    option("All Marvel releases", () => {
        all = true;
        setup(phase);
    });
};
$("#settings").onclick = () => {
    panel("Display settings");
    const label = document.createElement("label");
    label.textContent = "Background";
    const s = document.createElement("select");
    for (const v of ["Nebula", "Aurora", "Stars"])
        s.add(new Option(v, v, false, v === mode));
    s.onchange = () => {
        mode = s.value;
        dirty = true;
    };
    label.append(s);
    article.append(label);
    const b = document.createElement("button");
    const update = () => {
        b.textContent = moving
            ? "Pause background motion"
            : "Resume background motion";
    };
    b.onclick = () => {
        moving = !moving;
        dirty = true;
        update();
    };
    update();
    article.append(b);
    const p = document.createElement("p");
    p.textContent =
        "Scroll or drag to travel. Pinch or use + and − to zoom. Select a logo for details. Phase labels group releases by date. Data and artwork via TMDB and Fanart.tv. Independent of Marvel.";
    article.append(p);
};
$("#find").onclick = () => {
    panel("Find a title");
    const input = document.createElement("input"),
        list = document.createElement("section");
    input.placeholder = "Search movies and series";
    input.type = "search";
    list.style.display = "block";
    article.append(input, list);
    input.oninput = () => {
        list.replaceChildren();
        for (const r of rows.filter((r) =>
            r.title.toLowerCase().includes(input.value.trim().toLowerCase())
        )) {
            option(
                [r.title, r.season, r.date.slice(0, 4)]
                    .filter(Boolean)
                    .join(" · "),
                () => jump(rows.indexOf(r)),
                list
            );
        }
        if (!list.children.length) list.textContent = "No matching titles";
    };
    input.oninput();
    input.focus();
};
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
};
addEventListener("keydown", (e) => {
    if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter" && e.target.tagName === "BUTTON") return;
    const actions = {
        ArrowRight: () => stepBy(1),
        ArrowLeft: () => stepBy(-1),
        ArrowUp: () => stepBy(-1),
        ArrowDown: () => stepBy(1),
        Home: () => jump(0),
        End: () => jump(rows.length - 1),
        Enter: () => details(rows[Math.round(pos)]),
        "/": () => $("#find").click(),
        "+": () => $("#in").click(),
        "=": () => $("#in").click(),
        "-": () => $("#out").click(),
        Escape: () => zoom(1),
    };
    if (actions[e.key]) {
        e.preventDefault();
        actions[e.key]();
    }
});
