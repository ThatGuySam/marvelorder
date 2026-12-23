// Keeps the release data fresh. Runs on a schedule and has no address of its own.
//
// Everything lives in one KV value. KV has no locks and other places can see a write up to a
// minute late, so a run must be harmless when it overlaps with another one:
// - Each run starts from a complete good record and writes a complete good record.
// - Two runs side by side read the same pages and come to the same result.
// - Before writing, a run looks again and gives way if the record has moved on.
// The worst case is that one run's second look at a change is lost. The next run repeats it.
import mcuReleases from "../../src/json/mcu-releases.json";
import disneyOrder from "../../src/json/disney-plus-order.json";
import memory from "../../src/json/update-state.json";
import { checkedInCorrections } from "../../src/helpers/node/updater/corrections";
import type { McuReleases } from "../../src/helpers/node/updater/mcu-releases";
import { recordKey } from "../../src/helpers/node/updater/release-record";
import rows from "../site/data.json";
import snapshot from "../snapshot.json";
import { collect, describeUpcoming } from "./collect";

interface Env {
    RELEASES: {
        get(key: string): Promise<string | null>;
        put(key: string, value: string): Promise<void>;
    };
}

const log = (event: string, details: object) => console.log({ event, ...details });

export default {
    async scheduled(_controller: unknown, env: Env) {
        const started = Date.now();
        // If KV cannot be read, the run stops here and the record stays as it is.
        const stored = await env.RELEASES.get(recordKey);
        const { record, write, reports, problems } = await collect({
            stored,
            seed: { mcuReleases: mcuReleases as McuReleases, disneyOrder, corrections: checkedInCorrections, memory },
            rows,
            snapshotDate: snapshot.date,
            now: new Date(started),
        });

        for (const report of reports) log("source", report);
        for (const problem of problems) console.error({ event: "problem", problem });

        const overtaken = !!write && (await env.RELEASES.get(recordKey)) !== stored;
        if (write && !overtaken) await env.RELEASES.put(recordKey, JSON.stringify(record));

        log("run", {
            wrote: overtaken ? "nothing, another run was faster" : write || "nothing new",
            seconds: Math.round((Date.now() - started) / 1000),
            changedAt: record.changedAt,
            failing: record.sources.filter((source) => source.failingSince).map((source) => source.id),
            notes: record.notes,
            upcoming: describeUpcoming(record.releases),
        });
    },
};
