// Puts the hand-checked corrections on the rows of a new snapshot.
// They live in src/json/release-corrections.json, each with its source and the day it was checked.
// Saga names describe editorial eras, including parallel continuities.
import {
    checkedInCorrections,
    pickPageDate,
} from "../src/helpers/node/updater/corrections";
import { makeReleaseId } from "../src/helpers/node/updater/release-id";
import {
    getPhase,
    getRowId,
    makeRowSlug,
    sortRows,
} from "../src/helpers/node/updater/timeline-catalog";
export function enrich(rows, corrections = checkedInCorrections) {
    const slugs = new Map();
    for (const correction of corrections) {
        const id = makeReleaseId(correction.id, correction.season);
        let row = rows.find((r) => getRowId(r) === id);
        if (!row && correction.season) {
            const show = rows.find((r) => r.tmdb === correction.id);
            if (!show) {
                continue;
            }
            const season = /^\d+$/.test(correction.season)
                ? "Season " + correction.season
                : correction.season;
            row = { ...show, season, date: "" };
            rows.push(row);
        }
        if (!row) {
            continue;
        }
        row.title = correction.title || row.title;
        slugs.set(row, correction.slug);
        const date = pickPageDate(row.date, correction);
        Object.assign(row, { date, phase: getPhase(date) });
        // The label and text describe the date we checked, not a newer one.
        if (correction.date === undefined || date === correction.date) {
            const { status, archived, description, source, checked } = correction;
            Object.assign(row, { source, checked }, status && { status },
                archived && { archived }, description && { description });
        }
    }
    for (const r of rows) {
        r.slug = slugs.get(r) || makeRowSlug(r.url, r.season);
        r.logo = r.logo && "/" + r.logo;
    }
    return sortRows(rows);
}
