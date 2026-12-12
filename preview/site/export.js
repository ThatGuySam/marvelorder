import { phases } from './routes.js';

const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
const ease = t => 1 - (1 - t) ** 3;

function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w));
    canvas.height = Math.max(1, Math.round(h));
    return canvas;
}

function loadImage(path) {
    if (!path) return Promise.resolve(null);
    return new Promise(resolve => {
        let url;
        try {
            url = new URL(path, location.href);
            if (url.origin !== location.origin) return resolve(null);
        } catch { return resolve(null); }
        const image = new Image();
        image.decoding = 'async';
        const finish = result => {
            clearTimeout(timer);
            image.onload = image.onerror = null;
            resolve(result);
        };
        const timer = setTimeout(() => { finish(null); image.src = ''; }, 12000);
        image.onload = () => finish(image.naturalWidth ? image : null);
        image.onerror = () => finish(null);
        image.src = url.href;
    });
}

function artwork(row, image) {
    if (!image) return null;
    let box = [0, 0, image.naturalWidth, image.naturalHeight, 1];
    if (Array.isArray(row.box)) {
        const [x, y, w, h, light = 1] = row.box.map(Number);
        if ([x, y, w, h].every(Number.isFinite) && x >= 0 && y >= 0 &&
            w > 0 && h > 0 && x + w <= image.naturalWidth && y + h <= image.naturalHeight)
            box = [x, y, w, h, Number.isFinite(light) ? Math.max(1, light) : 1];
    }
    const [x, y, w, h, light] = box;
    const f = Math.min(1, 1200 / Math.max(w, h));
    const tile = surface(w * f, h * f);
    const c = tile.getContext('2d');
    if (light > 1) c.filter = `brightness(${light})`;
    c.drawImage(image, x, y, w, h, 0, 0, tile.width, tile.height);
    return tile;
}

function releaseDate(value) {
    const str = String(value || '');
    if (/^\d{4}$/.test(str)) return str;
    if (!/^\d{4}-\d{2}(-\d{2})?$/.test(str)) return 'TBA';
    const date = new Date(str + (str.length === 7 ? '-01' : '') + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime())) return 'TBA';
    return date.toLocaleDateString('en-US', {
        month: 'short', year: 'numeric', timeZone: 'UTC',
        ...(str.length > 7 ? { day: 'numeric' } : {}),
    }).toUpperCase();
}

// The same dust palette, orientation, star density and edge shade as space.js.
// Fixed seeds and progress replace its live clock/randomness for seekable frames.
function sky(w, h, mode, dust) {
    const tile = surface(w, h), c = tile.getContext('2d');
    const vertical = h > w, l = Math.max(w, h), s = Math.min(w, h);
    c.fillStyle = '#02030b';
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    if (vertical) c.rotate(Math.PI / 2);
    c.globalCompositeOperation = 'lighter';
    if (mode === 'Aurora') c.filter = 'hue-rotate(285deg)';
    if (mode !== 'Stars') dust.forEach((im, i) => {
        if (!im) return;
        c.save();
        c.scale(i ? -1 : 1, 1);
        c.globalAlpha = i ? .72 : .84;
        c.drawImage(im, -l * .64, -s * .77, l * 1.28, s * 1.54);
        c.restore();
    });
    c.restore();
    let seed = 15485863;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const count = Math.min(4600, Math.floor(w * h / 275));
    for (let i = 0; i < count; i++) {
        const x = random() * w, y = random() * h, r = random() ** 5;
        const size = .45 + 1.3 * r;
        c.globalAlpha = .21 + .6 * r;
        c.fillStyle = i % 3 ? '#dce6ff' : '#fff0ec';
        c.fillRect(x, y, size, size);
        if (r > .956) {
            c.globalAlpha *= .48;
            c.fillRect(x - 3, y + .6, 8, .65);
            c.fillRect(x + .6, y - 3, .65, 8);
            const glow = c.createRadialGradient(x, y, 0, x, y, 9);
            glow.addColorStop(0, '#b7ccff');
            glow.addColorStop(1, '#668aff00');
            c.fillStyle = glow;
            c.fillRect(x - 9, y - 9, 18, 18);
        }
    }
    c.globalAlpha = 1;
    const shade = c.createLinearGradient(0, 0, 0, h);
    for (const [stop, color] of [[0, '#02030adc'], [.22, '#05041024'], [.76, '#05041024'], [1, '#02030ae8']])
        shade.addColorStop(stop, color);
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    return tile;
}

/** Prepare browser assets once; draw is synchronous and has no recording/UI side effects.
 * rows: 0–24 catalog records, in display order. mode: Nebula (default), Aurora, Stars.
 * draw(canvas, progress, label, dates): caller owns dimensions and the six-second clock.
 * progress 0.72–1 holds all entries in place. An empty label tracks the revealed phase.
 * Missing/unsafe artwork uses title text; missing dust leaves the star field intact.
 */
export async function prepare(rows, mode = 'Nebula') {
    if (!Array.isArray(rows) || rows.length > 24)
        throw new RangeError('Creator drawing requires an array of at most 24 entries.');
    const records = rows.map(({ title, season, date, phase, logo, box }) => ({
        title: String(title || 'Untitled'), season: String(season || ''),
        date: releaseDate(date), phase, logo, box: box?.slice(),
    }));
    let fontTimer;
    try {
        if (document.fonts?.load) await Promise.race([
            document.fonts.load('48px Bebas'),
            new Promise((_, reject) => {
                fontTimer = setTimeout(() => reject(new Error('Timeline font loading timed out.')), 12000);
            }),
        ]);
    } finally { clearTimeout(fontTimer); }
    const paths = [...new Set(records.map(r => r.logo).filter(Boolean))];
    const [dust0, dust1, ...images] = await Promise.all([
        loadImage('/dust0.webp'), loadImage('/dust1.webp'), ...paths.map(loadImage),
    ]);
    const assets = new Map(paths.map((path, i) => [path, images[i]]));
    const logos = records.map(r => artwork(r, assets.get(r.logo)));
    let background, signature;

    return function draw(canvas, progress = 1, label = '', dates = true) {
        const c = canvas.getContext('2d');
        if (!c) throw new Error('Canvas 2D rendering is unavailable.');
        const vertical = canvas.height > canvas.width;
        const w = vertical ? 1080 : 1920, h = vertical ? 1920 : 1080;
        const key = `${w}:${h}`;
        if (signature !== key) {
            background = sky(w, h, mode, [dust0, dust1]);
            signature = key;
        }
        const p = clamp(Number.isFinite(progress) ? progress : 1, 0, .72);
        const n = records.length, length = vertical ? h : w;
        const center = (vertical ? w : h) / 2, gap = vertical ? 42 : 46;
        const margin = vertical ? 96 : 90;
        const step = (length - 2 * margin) / Math.max(n, 1);
        const slot = Math.min(vertical ? 260 : 460, step * 2 - 32);
        const xy = (a, b) => vertical ? [b, a] : [a, b];
        const text = (value, x, y, size, max, font = 'Arial', color = '#ebf1ff') => {
            c.font = `${font === 'Arial' ? 'bold ' : ''}${size}px ${font}, sans-serif`;
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillStyle = color;
            c.fillText(value, x, y, Math.max(1, max));
        };
        const line = (a, b, A, B, alpha = .83, width = 1.25) => {
            c.strokeStyle = `rgba(235,241,255,${alpha})`;
            c.lineWidth = width;
            c.beginPath(); c.moveTo(a, b); c.lineTo(A, B); c.stroke();
        };
        c.save();
        try {
            c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
            c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
            c.filter = 'none'; c.shadowBlur = 0;
            c.drawImage(background, 0, 0, w, h);
            // Keep a slow twinkle through the hold, deterministic for scrubbing.
            c.fillStyle = '#e6ebff';
            for (let i = 1; i <= 54; i++) {
                const x = (i * 743) % w, y = (i * 331) % h;
                const pulse = Math.max(0, Math.sin(i * 13 + progress * 2 * Math.PI)) ** 4;
                c.globalAlpha = .12 + .55 * pulse;
                c.fillRect(x - 1, y - 1, 2, 2);
                c.globalAlpha *= pulse * .5;
                c.fillRect(x - 4, y - .5, 8, 1);
                c.fillRect(x - .5, y - 4, 1, 8);
            }
            c.globalAlpha = 1;
            c.shadowColor = '#bfcaff'; c.shadowBlur = 7 * canvas.width / w;
            for (const side of [-1, 1])
                line(...xy(0, center + side * gap), ...xy(length, center + side * gap), .9, 1.6);
            c.shadowBlur = 0;

            // Track the last entry whose stagger has begun; caller labels take precedence.
            const stagger = n > 1 ? .52 / (n - 1) : 0;
            const active = Math.min(n - 1, Math.max(0, Math.floor((p - .04) / (stagger || 1))));
            const phase = String(label || phases[records[active]?.phase] || 'Marvel Timeline').toUpperCase();
            c.save();
            c.translate(...xy(length / 2, center));
            if (vertical) c.rotate(Math.PI / 2);
            c.letterSpacing = vertical ? "7px" : "11px";
            text(phase, 0, 2, vertical ? 34 : 48, length * .78, 'Bebas');
            c.restore();

            records.forEach((row, i) => {
                const enter = clamp((p - .04 - i * stagger) / .16);
                if (!enter) return;
                const e = ease(enter), side = i % 2 ? 1 : -1;
                const a = margin + (i + .5) * step, edge = center + side * gap;
                const far = Math.floor(i / 2) % 2 === 0;
                const b = center + side * (vertical ? 305 : far ? 318 : 245);
                const width = vertical ? 332 : slot;
                // Portrait reserves separate logo, season and date bands in each slot.
                const cardHeight = vertical ? slot : 180;
                const seasonSize = vertical ? Math.min(19, slot * .13) : Math.min(19, slot * .12);
                const dateSize = vertical ? Math.min(20, slot * .14) : Math.min(21, slot * .14);
                const imageHeight = vertical
                    ? Math.max(12, cardHeight - (row.season ? seasonSize + 8 : 0) - (dates ? dateSize + 10 : 0) - 12)
                    : 180;
                const [x, y] = xy(a, b);
                c.save();
                c.globalAlpha = e;
                // Every card drops down into its own fixed lane, including portrait.
                c.translate(0, -Math.min(36, vertical ? step * .3 : 36) * (1 - e));
                const stub = vertical ? width / 2 : imageHeight / 2 + (side < 0 && row.season ? seasonSize + 10 : 10);
                const begin = edge + side * (vertical ? 8 : dates ? 42 : 10);
                const end = b - side * (stub + 10);
                if ((end - begin) * side > 0) line(...xy(a, begin), ...xy(a, end));
                c.fillStyle = '#fff';
                c.beginPath(); c.arc(...xy(a, edge), 3.2, 0, Math.PI * 2); c.fill();
                const imageY = vertical ? y - cardHeight / 2 + imageHeight / 2 + 6 : y;
                const logo = logos[i];
                let actualHeight = imageHeight;
                if (logo) {
                    const f = Math.min(width / logo.width, imageHeight / logo.height);
                    actualHeight = logo.height * f;
                    c.drawImage(logo, x - logo.width * f / 2, imageY - actualHeight / 2, logo.width * f, actualHeight);
                } else {
                    const words = row.title.toUpperCase().split(/\s+/), half = Math.ceil(words.length / 2);
                    const lines = words.length > 2 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [words.join(' ')];
                    const size = Math.min(42, imageHeight / lines.length * .75, width * .16);
                    lines.forEach((s, j) => text(s, x, imageY + (j - (lines.length - 1) / 2) * size * 1.12, size, width, 'Bebas'));
                }
                const seasonY = vertical ? y - cardHeight / 2 + imageHeight + seasonSize / 2 + 12 : imageY + actualHeight / 2 + seasonSize / 2 + 10;
                if (row.season) text(row.season.toUpperCase(), x, seasonY, seasonSize, width);
                if (dates) {
                    const [dx, dy] = vertical ? [x, y + cardHeight / 2 - dateSize / 2 - 4] : xy(a, edge + side * 24);
                    text(row.date, dx, dy, dateSize, vertical ? width : slot);
                }
                c.restore();
            });
            text('MarvelOrder.com', w - 150, h - 38, 22, 240, 'Arial', '#d8dbee');
        } finally { c.restore(); }
    };
}
