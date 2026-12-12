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
    let blobURL, video;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const id = row.trailer?.id;
    async function preview() {
        const response = await fetch(
            "/motion?url=" + encodeURIComponent("https://youtu.be/" + id),
            { signal }
        );
        if (!response.ok) return;
        const blob = await response.blob();
        if (signal.aborted) return;
        // Storyboards are not video backgrounds: retain the still unless an
        // actual clip is available from the existing motion cache.
        if (blob.type.split(";")[0] !== "video/mp4" || reduced.matches) return;
        blobURL = URL.createObjectURL(blob);
        video = document.createElement("video");
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.disablePictureInPicture = true;
        video.tabIndex = -1;
        video.setAttribute("aria-hidden", "true");
        video.onplaying = () => {
            if (!signal.aborted && !reduced.matches) hero.classList.add("playing");
            else video.pause();
        };
        video.onerror = () => hero.classList.remove("playing");
        video.src = blobURL;
        hero.append(video);
        await video.play();
    }
    function stopMotion() {
        controller.abort();
        video?.pause();
        hero.classList.remove("playing");
    }
    reduced.addEventListener("change", stopMotion);
    if (motion && !reduced.matches && !navigator.connection?.saveData && href)
        preview().catch(() => hero.classList.remove("playing"));
    return () => {
        controller.abort();
        reduced.removeEventListener("change", stopMotion);
        if (video) {
            video.pause();
            video.removeAttribute("src");
            video.load();
        }
        if (blobURL) URL.revokeObjectURL(blobURL);
        hero.remove();
    };
}
