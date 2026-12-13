// V1 keys are independent of catalog order, phase, title spelling and date.
// The low bit distinguishes movie and TV IDs. A suffix identifies seasons.
export const limit = 24;
const skies = ["Nebula", "Aurora", "Stars"];
const durations = [6, 4, 10];

function key(row) {
    const match = /^(movie|tv)\/(\d+)$/.exec(row.tmdb);
    const season = row.season && /^Season ([1-9]\d*)$/.exec(row.season);
    if (!match || (row.season && !season)) throw Error("Unknown title format.");
    return (
        (Number(match[2]) * 2 + Number(match[1] === "tv")).toString(36) +
        (season ? "-" + season[1] : "")
    );
}

export function timelineURL(records, options = {}) {
    const keys = records.map(key);
    if (
        !keys.length ||
        keys.length > limit ||
        new Set(keys).size !== keys.length
    )
        throw Error("Select 1 to 24 different titles.");
    const flags =
        Number(options.frame === "tall") +
        2 * Number(options.dates === false) +
        4 * Math.max(0, skies.indexOf(options.sky)) +
        12 * Math.max(0, durations.indexOf(options.seconds));
    const label = Array.from((options.label || "").trim())
        .slice(0, 32)
        .join("");
    const url = new URL("./", import.meta.url);
    url.hash =
        (options.embed ? "embed=" : "studio=") +
        ["1", flags.toString(36), ...keys].join(".") +
        (label ? "~" + encodeURIComponent(label) : "");
    return url.href;
}

export function readTimeline(hash, catalog) {
    if (hash.length > 800) throw Error("Invalid timeline link.");
    const match =
        /^#(studio|embed)=1\.([0-9a-z])\.([a-z0-9.-]+)(?:~(.*))?$/.exec(hash);
    if (!match) throw Error("Invalid timeline link.");
    const flags = parseInt(match[2], 36);
    const index = new Map(catalog.map((r) => [key(r), r]));
    const records = match[3].split(".").map((id) => index.get(id));
    if (
        records.length > limit ||
        records.includes(undefined) ||
        new Set(records).size !== records.length
    )
        throw Error("Some titles in this link are unavailable.");
    const label = decodeURIComponent(match[4] || "");
    if (Array.from(label).length > 32 || /[\x00-\x1f\x7f]/.test(label))
        throw Error("Invalid timeline label.");
    return {
        records,
        label,
        embed: match[1] === "embed",
        frame: flags & 1 ? "tall" : "wide",
        dates: !(flags & 2),
        sky: skies[Math.floor(flags / 4) % 3],
        seconds: durations[Math.floor(flags / 12)],
    };
}
