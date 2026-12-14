export const phases = [
    "Before the MCU",
    "Phase One",
    "Phase Two",
    "Phase Three",
    "Phase Four",
    "Phase Five",
    "Phase Six",
    "Upcoming",
    "Mutant Saga",
];
export const phasePath = (p) =>
    "/" + phases[p].toLowerCase().replaceAll(" ", "-") + "/";
export const titlePath = (r) => "/title/" + r.slug + "/";
export const name = (r) => [r.title, r.season].filter(Boolean).join(" · ");
export function when(r) {
    if (!r.date) return r.status || "Unscheduled";
    if (r.date.length === 4) return r.date;
    const date = new Date(
        r.date + (r.date.length === 7 ? "-01" : "") + "T00:00:00Z"
    );
    return date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        day: r.date.length > 7 ? "numeric" : undefined,
        timeZone: "UTC",
    });
}
export const liveRows = (rows) => rows.filter((r) => !r.archived);
export function locationIndex(rows, path) {
    const p = phases.findIndex((_, j) => phasePath(j) === path);
    if (p >= 0) return rows.findIndex((r) => r.phase === p);
    return rows.findIndex((r) => titlePath(r) === path);
}

export function trailerURL(row) {
    const id = row.trailer?.id;
    return typeof id === "string" && /^[\w-]{11}$/.test(id)
        ? "https://www.youtube.com/watch?v=" + id
        : null;
}

// The legacy studio flag also includes standalone shows and promotional videos.
// Keep that collection available, separate from the MCU watch order.
const standalone = new Set([
    "movie/13056", // Punisher: War Zone
    "movie/413279", "movie/505945", // Team Thor and Team Darryl
    "movie/1205441", // Deadpool and Korg React
    "tv/69069", // WHIH Newsfront
    "tv/138502", "tv/138503", // X-Men ’97, Your Friendly Neighborhood Spider-Man
]);
export const inMCU = row => row.mcu && !standalone.has(row.tmdb);
