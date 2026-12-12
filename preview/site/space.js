export function space(canvas, invalidate = () => {}) {
    const c = canvas.getContext("2d", { alpha: false });
    let invalid = true;
    const dust = [0, 1].map((i) => {
        const im = new Image();
        im.decoding = "async";
        im.onload = im.onerror = () => {
            invalid = true;
            invalidate();
        };
        im.src = "/dust" + i + ".webp";
        return im;
    });
    const stars = Array.from({ length: 4600 }, () => [
        Math.random(),
        Math.random(),
        Math.random() ** 5,
        Math.random() * 7,
    ]);
    let last = 0,
        t = 0,
        signature = "",
        lastView = "",
        nebula,
        layers,
        shade,
        sparks;
    function surface(w, h) {
        const tile = document.createElement("canvas");
        tile.width = Math.max(1, Math.ceil(w));
        tile.height = Math.max(1, Math.ceil(h));
        return tile;
    }
    function cache(w, h, mode) {
        const vertical = h > w;
        const margin = Math.ceil(Math.max(w, h) * 0.13);
        nebula = surface(w + 2 * margin, h + 2 * margin);
        nebula.margin = margin;
        const n = nebula.getContext("2d");
        n.translate(nebula.width / 2, nebula.height / 2);
        if (vertical) n.rotate(Math.PI / 2);
        const l = Math.max(w, h),
            s = Math.min(w, h);
        n.globalCompositeOperation = "lighter";
        // Firefox pays for filters on every draw. Bake the alternate palette once.
        if (mode === "Aurora") n.filter = "hue-rotate(285deg)";
        if (mode !== "Stars")
            dust.forEach((im, i) => {
                if (!im.naturalWidth) return;
                n.save();
                n.scale(i ? -1 : 1, 1);
                n.globalAlpha = i ? 0.72 : 0.84;
                n.drawImage(im, -l * 0.64, -s * 0.77, l * 1.28, s * 1.54);
                n.restore();
            });
        sparks = [[], [], []];
        layers = Array.from({ length: 3 }, (_, depth) => {
            const tile = surface(w, h),
                ctx = tile.getContext("2d");
            const count = Math.min(stars.length, Math.floor((w * h) / 275));
            for (let i = depth; i < count; i += 3) {
                const [u, v, r] = stars[i];
                const x = u * w,
                    y = v * h,
                    size = 0.45 + 1.3 * r;
                ctx.globalAlpha = 0.21 + 0.6 * r;
                ctx.fillStyle = i % 3 ? "#dce6ff" : "#fff0ec";
                ctx.fillRect(x, y, size, size);
                if (r > 0.956) {
                    sparks[depth].push([x + 1, y + 1, stars[i][3]]);
                    ctx.globalAlpha *= 0.48;
                    ctx.fillRect(x - 3, y + 0.6, 8, 0.65);
                    ctx.fillRect(x + 0.6, y - 3, 0.65, 8);
                    const glow = ctx.createRadialGradient(x, y, 0, x, y, 9);
                    glow.addColorStop(0, "#b7ccff");
                    glow.addColorStop(1, "#668aff00");
                    ctx.fillStyle = glow;
                    ctx.fillRect(x - 9, y - 9, 18, 18);
                }
            }
            return tile;
        });
        shade = c.createLinearGradient(0, 0, 0, h);
        shade.addColorStop(0, "#02030adc");
        shade.addColorStop(0.22, "#05041024");
        shade.addColorStop(0.76, "#05041024");
        shade.addColorStop(1, "#02030ae8");
    }
    return (now, w, h, pos, moving, mode, force, overview = 0) => {
        // Overview stays still. Scrolling cannot force a full background repaint
        // there, and ambient updates elsewhere are bounded to 25 fps.
        const animate = moving && overview < 0.99;
        const view = `${w}:${h}:${mode}:${animate}:${pos}`;
        if (!invalid && !animate && view === lastView) return;
        if (!invalid && !force && now - last < 40) return;
        if (animate) t += Math.min(80, now - last) * 0.001;
        last = now;
        lastView = view;
        const d = Math.min(devicePixelRatio, 1.25);
        const key = `${w}:${h}:${d}:${mode}`;
        if (signature !== key || invalid) {
            canvas.width = Math.round(w * d);
            canvas.height = Math.round(h * d);
            c.setTransform(d, 0, 0, d, 0, 0);
            cache(w, h, mode);
            signature = key;
            invalid = false;
        }
        c.setTransform(d, 0, 0, d, 0, 0);
        c.globalAlpha = 1;
        c.fillStyle = "#02030b";
        c.fillRect(0, 0, w, h);
        const vertical = h > w;
        const travel = pos;
        // Both nebula and stars track the timeline axis, including portrait.
        const shift =
            Math.max(w, h) *
            (0.045 * Math.sin(travel * 0.095) + 0.018 * Math.sin(t * 0.075));
        if (mode !== "Stars")
            c.drawImage(
                nebula,
                -nebula.margin + (vertical ? 0 : shift),
                -nebula.margin + (vertical ? shift : 0)
            );
        const length = vertical ? h : w;
        layers.forEach((tile, depth) => {
            const offset =
                (((-travel * (1 + depth * 2) + t * (0.2 + depth * 0.12)) %
                    length) +
                    length) %
                length;
            c.globalAlpha = 0.86 + 0.14 * Math.sin(t * 0.3 + depth);
            c.drawImage(tile, vertical ? 0 : offset, vertical ? offset : 0);
            c.drawImage(
                tile,
                vertical ? 0 : offset - w,
                vertical ? offset - h : 0
            );
            if (!animate) return;
            // A few independent, slow pulses centered on the cached star sprites.
            c.fillStyle = "#e6ebff";
            for (const [x, y, phase] of sparks[depth]) {
                const pulse =
                    Math.max(0, Math.sin(t * (0.7 + phase * 0.09) + phase)) **
                    6;
                if (pulse < 0.03) continue;
                const px = vertical ? x : (x + offset) % w;
                const py = vertical ? (y + offset) % h : y;
                c.globalAlpha = pulse * 0.52;
                c.fillRect(px - 1, py - 1, 2, 2);
                c.globalAlpha *= 0.52;
                const r = 2 + pulse * 3;
                c.fillRect(px - r, py - 0.4, r * 2, 0.8);
                c.fillRect(px - 0.4, py - r, 0.8, r * 2);
            }
        });
        c.globalAlpha = 1;
        c.fillStyle = shade;
        c.fillRect(0, 0, w, h);
    };
}
