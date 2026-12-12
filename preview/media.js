// Read only the structured attributes of title-logo cards. Reject posters,
// unrelated hosts, tiny images and other-language wordmarks.
export function logoFrom(html) {
    const choices = [];
    for (const [tag] of html.matchAll(
        /<li\b[^>]*data-image-kind="title_logo"[^>]*>/g
    )) {
        const get = (k) =>
            tag.match(new RegExp("data-" + k + '="([^"]+)"'))?.[1];
        const key = get("image-url")?.match(
            /^https:\/\/image\.tmdb\.org\/t\/p\/original\/([a-zA-Z0-9]{15,48})\.png$/
        )?.[1];
        const lang = get("language")?.split("-")[0];
        const ratio = +get("image-width") / +get("image-height");
        if (
            !key ||
            !["en", "xx"].includes(lang) ||
            !(ratio >= 0.68 && ratio <= 10 && +get("image-width") >= 360)
        )
            continue;
        const locked = get("locked") === "true";
        choices.push({
            key,
            score:
                4 * Number(locked) +
                2 * Number(get("primary") === "true") +
                Number(lang === "en"),
        });
    }
    return choices.sort((a, b) => b.score - a.score)[0];
}
export function trailerFrom(html, season, unavailable = new Set()) {
    const clips = [];
    for (const segment of html.split('data-site="YouTube"').slice(1)) {
        const id = segment.match(/^ data-id="([\w-]{11})"/)?.[1];
        const title = segment.match(/data-title="([^"]*)"/)?.[1] || "";
        const time = segment.match(
            /<h3 class="sub">(?:Trailer|Teaser|Clip) [^;]+; (?:(\d+)m ?)?(?:(\d+)s)? /
        );
        const seconds = Number(time?.[1] || 0) * 60 + Number(time?.[2] || 0);
        if (
            !id ||
            unavailable.has(id) ||
            seconds < 16 ||
            seconds > 360 ||
            /fan.?made|concept|reaction|breakdown/i.test(title)
        )
            continue;
        const n = title.match(/season\s*(\d+)/i)?.[1];
        if (season && (n || "1") !== season.split(" ").pop()) continue;
        clips.push({
            id,
            start: Math.floor(seconds / 2),
            score:
                Number(/official/i.test(title)) +
                2 *
                    Number(
                        /Marvel Entertainment|Marvel Television|Sony Pictures Entertainment|Disney Plus/i.test(
                            segment.slice(0, 1800)
                        )
                    ),
        });
    }
    const clip = clips.sort((a, b) => b.score - a.score)[0];
    if (clip) return { id: clip.id, start: clip.start };
}
