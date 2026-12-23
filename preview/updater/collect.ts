// One run of the updater: read the sources, accept or refuse what they say, and make the
// record that the timeline and `bun run update` read. The rules are the ones `bun run update`
// uses. This file only decides what goes in the record. worker.ts reads and writes it.
import {
    collectDisneyOrder,
    collectMcuReleases,
    runSource,
    type SourceReport,
} from "../../src/helpers/node/updater/collect-source";
import { parseCorrections, type ReleaseCorrection } from "../../src/helpers/node/updater/corrections";
import type { DisneyOrder } from "../../src/helpers/node/updater/disney-order";
import { fetchJson, type FetchLike } from "../../src/helpers/node/updater/fetch-source";
import { makePageFinder } from "../../src/helpers/node/updater/find-listing";
import type { McuReleases } from "../../src/helpers/node/updater/mcu-releases";
import { isFutureDate } from "../../src/helpers/node/updater/release-date";
import {
    parseAcceptedOrder,
    parseAcceptedReleases,
    parseFeed,
    parseReleases,
    recordVersion,
    type CollectorMemory,
    type RecordSource,
    type ReleaseRecord,
} from "../../src/helpers/node/updater/release-record";
import {
    getUpcoming,
    resolveReleases,
    type ResolvedRelease,
} from "../../src/helpers/node/updater/resolve-releases";
import { UpdateState } from "../../src/helpers/node/updater/state";
import {
    applyReleases,
    catalogToListings,
    getCatalogUpcoming,
    type CatalogRow,
} from "../../src/helpers/node/updater/timeline-catalog";

// Merged corrections reach the site without a deploy, because they are read from main.
export const correctionsURL =
    "https://raw.githubusercontent.com/ThatGuySam/marvelorder/main/src/json/release-corrections.json";
const correctionsPage = "https://github.com/ThatGuySam/marvelorder/blob/main/src/json/release-corrections.json";

// With nothing new, the record is written again after this long, so readers can tell a quiet
// updater from a dead one. Just under two six-hour runs.
export const recheckHours = 11;

// Losing more upcoming titles than this in one run means the list is wrong, not the plans.
const maximumLostShare = 1 / 3;

// The checked-in data. The first run starts from it, so nothing regresses.
export interface Seed {
    mcuReleases: McuReleases;
    disneyOrder: DisneyOrder;
    corrections: ReleaseCorrection[];
    memory: Partial<CollectorMemory>;
}

export interface CollectorOptions {
    // The record as KV has it, or null when there is none
    stored: string | null;
    seed: Seed;
    // The packaged catalog and the day it was made
    rows: CatalogRow[];
    snapshotDate: string;
    now: Date;
    fetcher?: FetchLike;
}

export interface CollectorRun {
    record: ReleaseRecord;
    // Why the record has to be written, or nothing
    write?: "first" | "repaired" | "changed" | "due";
    reports: SourceReport[];
    // What was wrong with the stored record or the new list
    problems: string[];
}

function parseMemory(value: any): CollectorMemory {
    const isRecord = (item: any) => typeof item === "object" && item !== null && !Array.isArray(item);
    const isValid =
        isRecord(value) && typeof value.checkedAt === "string" &&
        isRecord(value.failingSince) && Object.values(value.failingSince).every((day) => typeof day === "string") &&
        isRecord(value.candidates) &&
        Object.values(value.candidates).every(
            (item: any) => typeof item?.value === "string" && Number.isFinite(Date.parse(item.firstSeen))
        );
    if (!isValid) throw new Error("the memory cannot be used");
    return value;
}

// Every part is checked on its own, so damage to one part does not cost the others.
function readStored(stored: string | null, seed: Seed) {
    const problems: string[] = [];
    let data: any = null;
    if (stored !== null)
        try {
            data = JSON.parse(stored);
        } catch {
            problems.push("the stored record is not JSON");
        }
    const read = <Part>(value: unknown, parse: (value: unknown) => Part, fallback: Part) => {
        if (data === null) return fallback;
        try {
            return parse(value);
        } catch (error) {
            problems.push((error as Error).message);
            return fallback;
        }
    };
    return {
        problems,
        record: read<ReleaseRecord | null>(data, parseFeed, null),
        releases: read<ResolvedRelease[]>(data?.releases, parseReleases, []),
        mcuReleases: read(data?.accepted?.mcuReleases, parseAcceptedReleases, seed.mcuReleases),
        disneyOrder: read(data?.accepted?.disneyOrder, parseAcceptedOrder, seed.disneyOrder),
        corrections: read(data && { corrections: data.corrections }, parseCorrections, seed.corrections),
        memory: read(data?.memory, parseMemory, seed.memory),
    };
}

async function collectCorrections(previous: ReleaseCorrection[], state: UpdateState, fetcher?: FetchLike) {
    let data = previous;
    const report = await runSource({
        key: "corrections",
        name: "Hand-checked corrections (GitHub)",
        state,
        run: async () => {
            const next = parseCorrections(await fetchJson(correctionsURL, { label: "GitHub", fetcher }));
            if (JSON.stringify(next) === JSON.stringify(previous)) return { status: "unchanged", notes: [] };
            data = next;
            return { status: "updated", notes: [next.length + " corrections, were " + previous.length + "."] };
        },
    });
    return { data, report };
}

const getLabel = ({ title, season = "", date }: { title: string; season?: string; date: string }) =>
    [date || "no date", title, season].filter(Boolean).join(" ");

// What the website would show has to be exactly what the list says.
export function compareSides(releases: ResolvedRelease[], rows: CatalogRow[], snapshotDate: string, today: string) {
    const list = getUpcoming(releases).map(getLabel);
    const site = getCatalogUpcoming(applyReleases(rows, releases, snapshotDate), today).map(getLabel);
    return {
        onlyInList: list.filter((label) => !site.includes(label)),
        onlyOnSite: site.filter((label) => !list.includes(label)),
    };
}

// The titles that were ahead in the last list and are in no state at all in the new one
function getLost(previous: ResolvedRelease[], next: ResolvedRelease[], today: string) {
    const ids = new Set(next.map(({ id }) => id));
    // A title keeps its place when it gets a page, though its id changes.
    const names = new Set(next.map(({ title, season = "" }) => title + "|" + season));
    const ahead = previous.filter(({ date, state }) => state !== "shelved" && (date === "" || isFutureDate(date, today)));
    return {
        ahead,
        lost: ahead.filter(({ id, title, season = "" }) => !ids.has(id) && !names.has(title + "|" + season)),
    };
}

// The record without the parts that differ on every run
function getContent({ sources, releases, accepted, corrections, memory, notes }: ReleaseRecord) {
    return JSON.stringify([
        sources.map(({ checkedAt: _checkedAt, problem: _problem, ...source }) => source),
        releases, accepted, corrections, memory, notes,
    ]);
}

export async function collect({ stored, seed, rows, snapshotDate, now, fetcher }: CollectorOptions): Promise<CollectorRun> {
    const previous = readStored(stored, seed);
    const { problems } = previous;
    const state = new UpdateState(previous.memory, now);
    const listings = catalogToListings(rows);

    // One request at a time
    const mcu = await collectMcuReleases({ previous: previous.mcuReleases, state, fetcher });
    const order = await collectDisneyOrder({
        previous: previous.disneyOrder, state, fetcher, findPage: makePageFinder(listings),
    });
    const corrections = await collectCorrections(previous.corrections, state, fetcher);
    const accepted = {
        mcuReleases: mcu.data || previous.mcuReleases,
        disneyOrder: order.data || previous.disneyOrder,
    };

    const today = state.today;
    const resolved = resolveReleases({
        accepted: accepted.mcuReleases, listings, listingsDate: snapshotDate, today, corrections: corrections.data,
    });
    let { releases } = resolved;
    // These stay in the record, so anyone can see them for as long as they last.
    const concerns: string[] = [];
    const { ahead, lost } = getLost(previous.releases, releases, today);
    if (lost.length > ahead.length * maximumLostShare) {
        concerns.push("Kept the last list. The new one lost " + lost.length + " of " + ahead.length + " upcoming titles.");
        releases = previous.releases;
    }
    const { onlyInList, onlyOnSite } = compareSides(releases, rows, snapshotDate, today);
    if (onlyInList.length || onlyOnSite.length)
        concerns.push("The list and the website differ. Only in the list: " + (onlyInList.join(", ") || "none") +
            ". Only on the website: " + (onlyOnSite.join(", ") || "none") + ".");

    const moment = now.toISOString();
    const makeSource = (id: string, url: string, report: SourceReport, acceptedAt?: string): RecordSource => {
        const isFailing = report.status === "refused";
        const last = previous.record?.sources.find((source) => source.id === id)?.checkedAt;
        return {
            id,
            name: report.name,
            url,
            ...(acceptedAt ? { acceptedAt } : {}),
            // Never read by this updater yet: what it has is as old as the checked-in data.
            checkedAt: isFailing ? last || (acceptedAt || snapshotDate) + "T00:00:00.000Z" : moment,
            ...(isFailing ? { failingSince: report.failingSince, problem: report.notes.join(" ") } : {}),
        };
    };
    const isSame = JSON.stringify(releases) === JSON.stringify(previous.releases);
    const record: ReleaseRecord = JSON.parse(JSON.stringify({
        version: recordVersion,
        checkedAt: moment,
        changedAt: isSame && previous.record ? previous.record.changedAt : moment,
        sources: [
            makeSource("mcu-releases", accepted.mcuReleases.source, mcu.report, accepted.mcuReleases.acceptedAt),
            makeSource("disney-order", accepted.disneyOrder.source, order.report, accepted.disneyOrder.acceptedAt),
            makeSource("corrections", correctionsPage, corrections.report),
        ],
        releases,
        accepted,
        notes: [...resolved.notes, ...concerns],
        corrections: corrections.data,
        memory: state,
    }));
    // The readers run the same check. If this throws, nothing is written.
    parseFeed(record);

    const isDue = !previous.record ||
        Number(now) - Date.parse(previous.record.checkedAt) >= recheckHours * 60 * 60 * 1000;
    const isChanged = !previous.record || getContent(record) !== getContent(previous.record);
    const write = stored === null ? "first" : !previous.record ? "repaired" : isChanged ? "changed" : isDue ? "due" : undefined;
    return { record, write, reports: [mcu.report, order.report, corrections.report], problems: [...problems, ...concerns] };
}

// For the log
export const describeUpcoming = (releases: ResolvedRelease[]) => getUpcoming(releases).map(getLabel);
