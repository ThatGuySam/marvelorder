// The catalog the timeline shows: the packaged snapshot with the newest release data on top.
// preview/updater writes that data to KV. If it is missing, unreadable or invalid, the timeline
// shows the snapshot, exactly as if there were no updater.
import { makePublicFeed, parseFeed, recordKey } from "../../src/helpers/node/updater/release-record.ts";
import { applyReleases } from "../../src/helpers/node/updater/timeline-catalog.ts";
import snapshot from "../snapshot.json" with { type: "json" };
import { titlePath } from "../site/routes.js";

const minute = 60_000;
// How long an isolate uses what it has before it looks again. KV's own cache is on top of that,
// so an update is live everywhere within about six minutes. The data changes a few times a day.
const freshFor = minute;
const edgeCache = 5 * 60;
// While KV cannot be reached, the last good data is better than jumping back to the snapshot.
const keepFor = 24 * 60 * minute;
const patience = 2000;

const describe = (rows, extra = {}) => ({ rows, titles: new Set(rows.map(titlePath)), pages: new Map(), ...extra });

let packaged, shown;

async function readSnapshot(assets) {
    if (packaged?.assets !== assets) {
        const response = await assets.fetch("https://assets.invalid/catalog.json");
        if (!response.ok) throw new Error("Catalog unavailable");
        packaged = { assets, catalog: describe(await response.json()) };
    }
    return packaged.catalog;
}

async function readRecord(kv) {
    let timer;
    const late = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("KV took too long")), patience);
    });
    try {
        return await Promise.race([kv.get(recordKey, { cacheTtl: edgeCache }), late]);
    } finally {
        clearTimeout(timer);
    }
}

// Returns { rows, titles, pages, feed }. Without a feed it is the snapshot itself.
export async function loadCatalog(env, now = Date.now()) {
    const base = await readSnapshot(env.ASSETS);
    const kv = env.RELEASES;
    if (!kv) return base;
    const last = shown?.kv === kv ? shown : undefined;
    if (last && now - last.at < freshFor) return last.catalog;
    let text;
    try {
        text = await readRecord(kv);
    } catch (error) {
        console.error({ event: "releases unreadable", error: String(error) });
        const isGood = last?.text && now - last.readAt < keepFor;
        shown = { ...(isGood ? last : { kv, text: null, readAt: now, catalog: base }), at: now };
        return shown.catalog;
    }
    let catalog = base;
    if (last && last.text === text) catalog = last.catalog;
    else if (text !== null)
        try {
            const record = parseFeed(JSON.parse(text));
            const rows = applyReleases(base.rows, record.releases, snapshot.date);
            catalog = describe(rows, { feed: JSON.stringify(makePublicFeed(record)) });
        } catch (error) {
            console.error({ event: "releases invalid", error: String(error) });
        }
    shown = { kv, text, catalog, at: now, readAt: now };
    return catalog;
}
