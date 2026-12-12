// Add a dated, first-party announcement here only after checking that it
// discusses the specific project. A matching studio tag alone is insufficient.
const announcements = new Map();
export function publishable(row) {
    if (
        !/\buntitled\b/i.test(row.title) &&
        !/^(rumou?red|unconfirmed)$/i.test(row.status || "")
    )
        return true;
    const evidence = announcements.get(row.slug);
    return (
        !!evidence?.checked &&
        /^https:\/\/(www\.)?(marvel\.com|thewaltdisneycompany\.com)\//.test(
            evidence.url
        )
    );
}
// A spin-off can inherit a parent poster crop. Keep seasons together but
// never show the same badge as two different productions.
export function distinctArt(rows) {
    const groups = new Map();
    for (const row of rows) {
        if (!row.logo) continue;
        if (!groups.has(row.logo)) groups.set(row.logo, new Map());
        const titles = groups.get(row.logo);
        if (!titles.has(row.url)) titles.set(row.url, []);
        titles.get(row.url).push(row);
    }
    for (const titles of groups.values()) {
        if (titles.size < 2) continue;
        const rank = ([r]) =>
            Number(!!r.mcu) * 4 +
            Number(!/shorts?|extra|deleted scene|: /i.test(r.title)) * 2 +
            Number(r.type === "movie");
        const ordered = [...titles.values()].sort((a, b) => rank(b) - rank(a));
        for (const row of ordered.slice(1).flat()) {
            row.logo = "";
            delete row.box;
            delete row.tile;
        }
    }
    return rows;
}
