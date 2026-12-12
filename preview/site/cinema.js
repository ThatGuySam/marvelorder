import { trailerURL } from "./routes.js";
function picture(src, cls) {
    const img = new Image();
    img.className = cls;
    img.alt = "";
    img.onload = () => img.classList.add("loaded");
    img.onerror = () => img.remove();
    img.src = src;
    return img;
}
export function cinema(row, article, motion) {
    const href = trailerURL(row);
    const hero = document.createElement(href ? "a" : "div");
    if (href) {
        hero.href = href;
        hero.target = "_blank";
        hero.rel = "noopener";
        hero.setAttribute(
            "aria-label",
            "Watch " + row.title + " on YouTube (new tab)"
        );
    }
    hero.className = "still";
    if (/^\/[a-zA-Z0-9]+\.jpg$/.test(row.backdrop)) {
        const src = "https://image.tmdb.org/t/p/w1280" + row.backdrop;

        hero.append(picture(src, "scene"));
    }

    if (row.logo) hero.append(picture(row.logo, "small-mark"));
    else if (!row.backdrop) hero.classList.add("empty");
    article.prepend(hero);
    const controller = new AbortController();
    const { signal } = controller;
    let blobURL, video, raf;
    const id = row.trailer?.id;
    async function preview() {
        const response = await fetch(
            "/motion?url=" + encodeURIComponent("https://youtu.be/" + id),
            { signal }
        );
        if (!response.ok) return;
        const blob = await response.blob();
        if (signal.aborted) return;
        blobURL = URL.createObjectURL(blob);
        if (blob.type === "video/mp4") {
            video = document.createElement("video");
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.disablePictureInPicture = true;
            video.setAttribute("aria-hidden", "true");
            video.onplaying = () => hero.classList.add("playing");
            video.onerror = () => hero.classList.remove("playing");
            video.src = blobURL;
            hero.append(video);
            await video.play();
            return;
        }
        if (blob.type === "image/webp") {
            const animation = picture(blobURL, "motion-image");
            await animation.decode();
            if (signal.aborted) return;
            hero.append(animation);
            hero.classList.add("playing");
            return;
        }
        const frames = response.headers.get("X-Frames");
        if (!frames) return;
        const [cols, rows, start, count] = frames.split(",").map(Number);
        const sprite = new Image();
        sprite.src = blobURL;
        await sprite.decode();
        if (signal.aborted) return;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const width = (canvas.width = 640),
            height = (canvas.height = 360);
        const sw = sprite.width / cols,
            sh = sprite.height / rows;
        const begin = performance.now();
        function paint(time) {
            const t = (time - begin) / 1150;
            const i = Math.floor(t) % count;
            function draw(n, opacity) {
                const k = start + n;
                ctx.globalAlpha = opacity;
                ctx.drawImage(
                    sprite,
                    (k % cols) * sw,
                    Math.floor(k / cols) * sh,
                    sw,
                    sh,
                    0,
                    0,
                    width,
                    height
                );
            }
            draw(i, 1);
            draw((i + 1) % count, Math.max(0, ((t % 1) - 0.68) / 0.32));
            raf = requestAnimationFrame(paint);
        }
        paint(begin);
        hero.append(canvas);
        hero.classList.add("playing");
    }
    if (motion && !navigator.connection?.saveData && href)
        preview().catch(() => hero.classList.remove("playing"));
    return () => {
        controller.abort();
        cancelAnimationFrame(raf);
        if (video) {
            video.pause();
            video.removeAttribute("src");
            video.load();
        }
        if (blobURL) URL.revokeObjectURL(blobURL);
        hero.remove();
    };
}
