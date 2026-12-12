// Standalone canvas composition: no screen capture, remote APIs, or movie footage.
const PHASES = ['Before the MCU', 'Phase One', 'Phase Two', 'Phase Three',
    'Phase Four', 'Phase Five', 'Phase Six', 'Upcoming', 'Mutant Saga'];
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const DURATION = 6000;
let exporting = false;

function loadImage(path) {
    return new Promise((resolve) => {
        let url;
        try {
            url = new URL(path, location.href);
            if (url.origin !== location.origin) return resolve(null);
        } catch { return resolve(null); }
        const image = new Image();
        const finish = (result) => {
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

function releaseDate(value) {
    if (!value) return 'DATE TBA';
    const str = String(value);
    if (/^\d{4}$/.test(str)) return str;
    if (!/^\d{4}-\d{2}(-\d{2})?$/.test(str)) return 'DATE TBA';
    const date = new Date(str + (str.length === 7 ? '-01' : '') + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime())) return 'DATE TBA';
    return date.toLocaleDateString('en-US', {
        month: 'short', year: 'numeric', timeZone: 'UTC',
        ...(str.length > 7 ? { day: 'numeric' } : {}),
    }).toUpperCase();
}

function crop(row, image) {
    const b = row.box;
    if (Array.isArray(b) && b.length >= 4) {
        const [x, y, w, h] = b.map(Number);
        if ([x, y, w, h].every(Number.isFinite) && x >= 0 && y >= 0 &&
            w > 0 && h > 0 && x + w <= image.naturalWidth && y + h <= image.naturalHeight)
            return [x, y, w, h, clamp(Number(b[4]) || 1, 1, 3)];
    }
    return [0, 0, image.naturalWidth, image.naturalHeight, 1];
}

function compose(canvas, records, center, images, dust, portrait) {
    const c = canvas.getContext('2d', { alpha: false });
    if (!c) throw new Error('Canvas rendering is unavailable. Try another browser.');
    // Layout in logical pixels, scaled once for a crisp, independent export.
    const w = portrait ? 1080 : 1920, h = portrait ? 1920 : 1080;
    const scale = canvas.width / w;
    const text = (value, x, y, size, color = '#f7f5ff', max = w - 160, face = 'Bebas') => {
        c.font = `${size}px ${face}, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = color;
        c.fillText(String(value), x, y, max);
    };
    const logo = (row, image, x, y, width, height) => {
        if (image) {
            const [sx, sy, iw, ih, brightness] = crop(row, image);
            const f = Math.min(width / iw, height / ih);
            c.save();
            c.filter = `brightness(${brightness})`;
            c.drawImage(image, sx, sy, iw, ih, x - iw * f / 2, y - ih * f / 2, iw * f, ih * f);
            c.restore();
        } else {
            const words = String(row.title || 'Untitled').split(/\s+/);
            const half = Math.ceil(words.length / 2);
            if (words.length > 2) {
                text(words.slice(0, half).join(' '), x, y - 22, 42, '#fff', width);
                text(words.slice(half).join(' '), x, y + 22, 42, '#fff', width);
            } else text(words.join(' '), x, y, 46, '#fff', width);
        }
    };
    return (progress = 1, animate = false) => {
        c.setTransform(scale, 0, 0, scale, 0, 0);
        c.globalAlpha = 1;
        c.fillStyle = '#080917';
        c.fillRect(0, 0, w, h);
        const glow = c.createRadialGradient(w * .52, h * .48, 0, w * .52, h * .48, h * .8);
        glow.addColorStop(0, '#30234f');
        glow.addColorStop(.55, '#121c32');
        glow.addColorStop(1, '#080917');
        c.fillStyle = glow;
        c.fillRect(0, 0, w, h);
        if (dust) {
            c.globalAlpha = .24;
            const f = Math.max(w / dust.naturalWidth, h / dust.naturalHeight);
            c.drawImage(dust, (w - dust.naturalWidth * f) / 2, (h - dust.naturalHeight * f) / 2,
                dust.naturalWidth * f, dust.naturalHeight * f);
            c.globalAlpha = 1;
        }
        // Deterministic stars stay stable between frames and exports.
        for (let i = 0; i < 100; i++) {
            c.fillStyle = `rgba(221,231,255,${.15 + (i % 5) * .07})`;
            c.fillRect((i * 613 + 71) % w, (i * 337 + 123) % h, i % 7 ? 1 : 2, i % 7 ? 1 : 2);
        }
        text('MARVEL ORDER', w / 2, portrait ? 190 : 130, portrait ? 78 : 72);
        text('THE RELEASE TIMELINE', w / 2, portrait ? 256 : 191, 24, '#b9bdd8', w - 160, 'Arial');
        text(PHASES[records[center].phase] || 'Marvel Timeline', w / 2, portrait ? 330 : 265, 34, '#dad0ff');
        const rail = portrait ? w / 2 : h * .57;
        c.strokeStyle = '#746493';
        c.lineWidth = 2;
        c.beginPath();
        if (portrait) { c.moveTo(rail, 425); c.lineTo(rail, 1550); }
        else { c.moveTo(95, rail); c.lineTo(w - 95, rail); }
        c.stroke();
        records.forEach((row, i) => {
            const delta = i - center;
            if (Math.abs(delta) > 2) return;
            const delay = (delta + 2) * .035;
            const enter = animate ? clamp((progress - delay) / .16, 0, 1) : 1;
            const eased = 1 - (1 - enter) ** 3;
            const drift = animate ? Math.sin(progress * Math.PI * 2) * 5 : 0;
            const axis = (portrait ? 985 : w / 2) + delta * (portrait ? 215 : 340);
            c.save();
            c.globalAlpha = eased * (delta === 0 ? 1 : .75);
            const x = portrait ? rail : axis;
            const y = portrait ? axis : rail;
            c.fillStyle = delta === 0 ? '#f5e4ff' : '#b4bdd9';
            c.shadowColor = '#bfa0ff';
            c.shadowBlur = delta === 0 ? 18 : 0;
            c.beginPath(); c.arc(x, y, delta === 0 ? 7 : 4, 0, Math.PI * 2); c.fill();
            c.shadowBlur = 0;
            const lx = portrait ? x + (delta % 2 === 0 ? 218 : -218) : x;
            const ly = portrait ? y : y - 112;
            logo(row, images.get(row.logo), lx, ly + (1 - eased) * 30 + drift,
                portrait ? 310 : delta === 0 ? 310 : 270, portrait ? 125 : 145);
            if (row.season) text(row.season, lx, ly + (portrait ? 82 : 94), 21, '#dad7ea', 300);
            text(releaseDate(row.date), portrait ? lx : x, portrait ? y + 109 : y + 64,
                25, '#e1def3', 300);
            if (row.phase !== records[center].phase)
                text(PHASES[row.phase] || 'Marvel Timeline', portrait ? lx : x,
                    portrait ? y + 140 : y + 103, 22, '#b2a9ce', 300);
            c.restore();
        });
        // Always visible, including the first and final recorded frame.
        text('marvelorder.com', w / 2, h - (portrait ? 235 : 110), 42, '#ffffff');
        text('FAN-MADE GUIDE · RELEASE DATES MAY CHANGE', w / 2, h - (portrait ? 185 : 64),
            portrait ? 19 : 17, '#b0b1c7', w - 180, 'Arial');
    };
}

function png(canvas) {
    return new Promise((resolve, reject) => {
        try {
            canvas.toBlob(blob => blob?.size ? resolve(blob) : reject(new Error('PNG encoding failed. Try a smaller browser window or another browser.')), 'image/png');
        } catch { reject(new Error('PNG export was blocked. Ensure timeline images are served from this site.')); }
    });
}

function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.hidden = true;
    document.body.append(anchor);
    try { anchor.click(); }
    finally {
        anchor.remove();
        // Allow slow devices time to consume the download before revoking it.
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
}

function videoType() {
    if (typeof MediaRecorder === 'undefined') return null;
    for (const type of ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9',
        'video/webm;codecs=vp8', 'video/webm', 'video/mp4']) {
        try { if (MediaRecorder.isTypeSupported(type)) return type; } catch { /* Try next codec. */ }
    }
    return null;
}

async function record(canvas, draw, mimeType, report) {
    let stream, recorder, raf, timeout;
    let cancel = () => {};
    const hidden = () => { if (document.hidden) cancel(new Error('Keep this tab visible while recording. Retry the video export.')); };
    try {
        stream = canvas.captureStream(30);
        if (!stream.getVideoTracks().length) throw new Error('Canvas video capture is unavailable. Export a PNG instead.');
        recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14000000 });
        const blob = await new Promise((resolve, reject) => {
            const chunks = [];
            let done = false, start;
            const fail = (error) => { if (!done) { done = true; reject(error); } };
            cancel = fail;
            recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
            recorder.onerror = () => fail(new Error('Video encoding failed. Try PNG or another browser.'));
            recorder.onstop = () => {
                if (done) return;
                done = true;
                const result = new Blob(chunks, { type: recorder.mimeType || mimeType });
                if (result.size) resolve(result);
                else reject(new Error('The browser produced an empty video. Try PNG or another browser.'));
            };
            timeout = setTimeout(() => fail(new Error('Video recording timed out. Keep the tab visible and retry, or export PNG.')), DURATION + 15000);
            document.addEventListener('visibilitychange', hidden);
            if (document.hidden) return hidden();
            draw(0, true);
            recorder.start(250);
            let lastPercent = -1;
            const frame = now => {
                if (done) return;
                start ??= now;
                const p = clamp((now - start) / DURATION, 0, 1);
                draw(p, true);
                const percent = Math.floor(p * 100 / 10) * 10;
                if (percent !== lastPercent) { lastPercent = percent; report(`Recording video… ${percent}%`); }
                if (p < 1) raf = requestAnimationFrame(frame);
                else { report('Encoding video…'); recorder.stop(); }
            };
            raf = requestAnimationFrame(frame);
        });
        return blob;
    } finally {
        cancelAnimationFrame(raf);
        clearTimeout(timeout);
        document.removeEventListener('visibilitychange', hidden);
        if (recorder?.state !== 'inactive' && recorder) {
            try { recorder.stop(); } catch { /* Already stopping. */ }
        }
        stream?.getTracks().forEach(track => track.stop());
    }
}

/** Downloads a composition centered on index, preserving the supplied record order.
 * Resolves after initiating download; browser save completion cannot be observed.
 * Unsupported video capture/codecs download a PNG and explain via onProgress.
 */
export async function exportTimeline({ rows, index, video = false, portrait = false, onProgress } = {}) {
    if (exporting) throw new Error('An export is already in progress. Wait for it to finish.');
    if (!Array.isArray(rows) || !rows.length || rows.some(row => !row || typeof row !== 'object'))
        throw new Error('No valid timeline records to export. Choose a timeline first.');
    if (!Number.isFinite(index)) throw new Error('Choose a timeline position before exporting.');
    if (typeof document === 'undefined') throw new Error('Timeline export requires a browser.');
    const report = message => { if (typeof onProgress === 'function') { try { onProgress(message); } catch { /* UI observers must not interrupt cleanup. */ } } };
    exporting = true;
    const canvas = document.createElement('canvas');
    try {
        const center = clamp(Math.round(index), 0, rows.length - 1);
        // Snapshot only serializable presentation fields; do not mutate caller records.
        const first = Math.max(0, center - 2), last = Math.min(rows.length, center + 3);
        const records = rows.slice(first, last).map(({ title, logo, date, phase, box, season }) =>
            ({ title, logo, date, phase, box: box?.slice(), season }));
        const localCenter = center - first;
        report('Loading export assets…');
        if (!document.fonts?.load) throw new Error('Font loading is unavailable. Try a current browser.');
        let fontTimer;
        try {
            const faces = await Promise.race([
                document.fonts.load('48px Bebas'),
                new Promise((_, reject) => { fontTimer = setTimeout(() => reject(new Error('The Bebas font did not load. Reload the page and retry.')), 12000); }),
            ]);
            if (!faces.length) throw new Error('The Bebas font is unavailable. Reload the page and retry.');
        } finally { clearTimeout(fontTimer); }
        const paths = [...new Set(records.map(r => r.logo).filter(Boolean))];
        const [dust, ...loaded] = await Promise.all([loadImage('/dust0.webp'), ...paths.map(loadImage)]);
        const images = new Map(paths.map((path, i) => [path, loaded[i]]));
        const missing = loaded.filter(image => !image).length;
        if (missing) report(`${missing} logo asset(s) unavailable; using title text.`);
        const mime = video ? videoType() : null;
        const canRecord = !!mime && typeof canvas.captureStream === 'function';
        const fallback = video && !canRecord;
        const size = video && canRecord ? 1 : 2;
        canvas.width = (portrait ? 1080 : 1920) * size;
        canvas.height = (portrait ? 1920 : 1080) * size;
        const draw = compose(canvas, records, localCenter, images, dust, portrait);
        let blob;
        if (video && canRecord) blob = await record(canvas, draw, mime, report);
        else {
            report(fallback ? 'Video recording unsupported; creating a 4K PNG instead…' : 'Rendering 4K PNG…');
            draw();
            blob = await png(canvas);
        }
        const slug = String(records[localCenter].title || 'timeline').toLowerCase()
            .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'timeline';
        const extension = blob.type.startsWith('video/') ? (blob.type.includes('mp4') ? 'mp4' : 'webm') : 'png';
        download(blob, `marvelorder-${slug}-${portrait ? 'portrait' : 'landscape'}.${extension}`);
        report(fallback ? 'Video unavailable — PNG download started.' : `${extension.toUpperCase()} download started.`);
    } catch (error) {
        if (error instanceof Error && error.name === 'Error') throw error;
        throw new Error('Timeline export failed. Keep this tab visible and try PNG, or use a current browser.');
    } finally {
        canvas.width = canvas.height = 1;
        exporting = false;
    }
}
