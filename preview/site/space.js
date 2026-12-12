export function space(canvas) {
    const c = canvas.getContext("2d", { alpha: false });
    const dust = [0, 1].map((i) => {
        const im = new Image();
        im.src = "dust" + i + ".webp";
        return im;
    });
    const stars = Array.from({ length: 4600 }, () => [
        Math.random(),
        Math.random(),
        Math.random() ** 5,
        Math.random() * 7,
    ]);
    let last = 0,
        t = 0;
    return (now, w, h, pos, moving, mode, force) => {
        if (!force && now - last < 40) return;
        if (moving) t += Math.min(80, now - last) * 0.001;
        last = now;
        const d = Math.min(devicePixelRatio, 1.5);
        if (
            canvas.width !== Math.round(w * d) ||
            canvas.height !== Math.round(h * d)
        ) {
            canvas.width = Math.round(w * d);
            canvas.height = Math.round(h * d);
        }
        c.setTransform(d, 0, 0, d, 0, 0);
        c.fillStyle = "#02030b";
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = "lighter";
        if (mode !== "Stars")
            dust.forEach((im, i) => {
                if (!im.naturalWidth) return;
                c.save();
                c.translate(w / 2, h / 2);
                if (h > w) c.rotate(Math.PI / 2);
                const l = Math.max(w, h),
                    s = Math.min(w, h);
                c.scale(i ? -1 : 1, 1);
                c.translate(
                    l *
                        (0.045 * Math.sin(pos * 0.095 + i) +
                            0.04 * Math.sin(t * 0.075 + i)),
                    s * 0.038 * Math.cos(t * 0.12 + i)
                );
                c.globalAlpha = i ? 0.65 + 0.21 * Math.sin(t * 0.26) : 0.84;
                if (mode === "Aurora") c.filter = "hue-rotate(285deg)";
                c.drawImage(im, -l * 0.6, -s * 0.62, l * 1.2, s * 1.24);
                c.restore();
            });
        const count = Math.min(stars.length, (w * h) / 275);
        for (let i = 0; i < count; i++) {
            const [u, v, r, p] = stars[i];
            const x =
                (((u * w + Math.sin(p + t * 0.038) * 9 - pos * (1 + r * 5)) %
                    w) +
                    w) %
                w;
            const y = v * h + Math.sin(t * 0.05 + p) * 4;
            c.globalAlpha =
                (0.21 + 0.6 * r) * (0.74 + 0.26 * Math.sin(t * (0.5 + r) + p));
            c.fillStyle = i % 3 ? "#dce6ff" : "#fff0ec";
            const size = 0.45 + 1.3 * r;
            c.fillRect(x, y, size, size);
            if (r > 0.956) {
                c.globalAlpha *= 0.48;
                c.fillRect(x - 3, y + 0.6, 8, 0.65);
                c.fillRect(x + 0.6, y - 3, 0.65, 8);
                const g = c.createRadialGradient(x, y, 0, x, y, 9);
                g.addColorStop(0, "#b7ccff");
                g.addColorStop(1, "#668aff00");
                c.fillStyle = g;
                c.fillRect(x - 9, y - 9, 18, 18);
            }
        }
        c.globalCompositeOperation = "source-over";
        c.globalAlpha = 1;
        const shade = c.createLinearGradient(0, 0, 0, h);
        shade.addColorStop(0, "#02030adc");
        shade.addColorStop(0.22, "#05041024");
        shade.addColorStop(0.76, "#05041024");
        shade.addColorStop(1, "#02030ae8");
        c.fillStyle = shade;
        c.fillRect(0, 0, w, h);
    };
}
