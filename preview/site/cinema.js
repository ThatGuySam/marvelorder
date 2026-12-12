// The still stays visible until YouTube confirms that the muted clip is playing.
let ready;
function youtube() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!ready)
        ready = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            window.onYouTubeIframeAPIReady = () => resolve(window.YT);
            script.onerror = () => {
                ready = null;
                reject(Error("Player unavailable"));
            };
            script.src = "https://www.youtube.com/iframe_api";
            document.head.append(script);
        });
    return ready;
}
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
    const stage = document.createElement("div");
    stage.className = "spotlight";
    stage.setAttribute("aria-hidden", "true");
    const mark = row.logo
        ? picture(row.logo, "focus-mark")
        : document.createElement("strong");
    if (!row.logo) mark.textContent = row.title;
    const hero = document.createElement("div");
    hero.className = "still";
    if (/^\/[a-zA-Z0-9]+\.jpg$/.test(row.backdrop)) {
        const src = "https://image.tmdb.org/t/p/w1280" + row.backdrop;
        stage.append(picture(src, "scene"));
        hero.append(picture(src, "scene"));
    }
    stage.append(mark);
    document.body.append(stage);
    if (row.logo) hero.append(picture(row.logo, "small-mark"));
    else if (!row.backdrop) hero.classList.add("empty");
    article.prepend(hero);
    let player,
        expired = false;
    function stop() {
        expired = true;
        clearTimeout(timer);
        hero.classList.remove("playing");
        player?.destroy?.();
        player = null;
    }
    const timer = setTimeout(stop, 10000);
    const t = row.trailer;
    if (
        motion &&
        !navigator.connection?.saveData &&
        t &&
        /^[\w-]{11}$/.test(t.id)
    ) {
        youtube()
            .then((YT) => {
                if (expired) return;
                const slot = document.createElement("div");
                hero.append(slot);
                player = new YT.Player(slot, {
                    host: "https://www.youtube-nocookie.com",
                    videoId: t.id,
                    playerVars: {
                        playsinline: 1,
                        rel: 0,
                        start: t.start,
                        origin: location.origin,
                    },
                    events: {
                        onReady(e) {
                            if (!expired) {
                                e.target.mute();
                                e.target.playVideo();
                            }
                        },
                        onStateChange(e) {
                            if (expired) return;
                            if (e.data === 1) {
                                clearTimeout(timer);
                                hero.classList.add("playing");
                            }
                            if (e.data === 0) stop();
                        },
                        onError: stop,
                        onAutoplayBlocked: stop,
                    },
                });
            })
            .catch(stop);
    }
    return () => {
        stop();
        stage.remove();
        hero.remove();
    };
}
