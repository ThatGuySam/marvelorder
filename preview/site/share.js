// V1 keys are independent of catalog order, phase, title spelling and date.
// The low bit distinguishes movie and TV IDs. A suffix identifies seasons.
//   95a7          a film or show by its TMDB number
//   8ol3-2        its season 2
//   2yws--a-name  its season with a name instead of a number
//   -zodiac       a title TMDB has no number for, by its name. Its seasons are -zodiac--2.
export const limit = 24;
const skies = ["Nebula", "Aurora", "Stars"];
const durations = [6, 4, 10];

// The same spelling as makeIdSlug in src/helpers/node/updater/release-id.ts
const slug = (text) =>
    text.normalize("NFKD").toLowerCase().replace(/['’\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const named = (title, season) => "-" + title + (season ? "--" + season : "");

// Undefined for a title no link can name, so one odd title never breaks the others' links.
function key({ tmdb, season = "" }) {
    const [, type, id] = /^(movie|tv|title)\/([a-z0-9-]+)$/.exec(tmdb) || [];
    const number = /^Season ([1-9]\d*)$/.exec(season)?.[1];
    const part = number || slug(season);
    if (type === "title") return named(id, part);
    if (!/^\d+$/.test(id)) return;
    return (
        (Number(id) * 2 + Number(type === "tv")).toString(36) +
        (part && (number ? "-" : "--") + part)
    );
}

function indexKeys(catalog) {
    const index = new Map();
    // A link made before a title had a number still finds it by name.
    for (const r of catalog)
        index.set(named(slug(r.title), slug(r.season || "").replace(/^season-/, "")), r);
    for (const r of catalog) index.set(key(r), r);
    index.delete(undefined);
    return index;
}

export function timelineURL(records, options = {}) {
    const keys = records.map(key);
    if (keys.includes(undefined)) throw Error("Unknown title format.");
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
    const index = indexKeys(catalog);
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
