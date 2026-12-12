import { publishable } from "../policy.js";
/** Scheduled-only catalog sync. No request/admin handler and no dependencies. */
export const KEY = "marvelorder:sync:v1";
export const SOURCES = [
    {
        type: "film",
        url: "https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films",
    },
    {
        type: "tv",
        url: "https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series",
    },
];
const DAY = 86400000;
const text = (s) =>
    s
        .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) =>
            String.fromCodePoint(
                parseInt(n.replace(/^x/i, ""), /^x/i.test(n) ? 16 : 10)
            )
        )
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
const norm = (s) =>
    s
        .replace(
            /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/gi,
            (n) =>
                String(
                    [
                        "one",
                        "two",
                        "three",
                        "four",
                        "five",
                        "six",
                        "seven",
                        "eight",
                        "nine",
                        "ten",
                    ].indexOf(n.toLowerCase()) + 1
                )
        )
        .replace(
            /\b(I{1,3}|IV|V|VI)$/i,
            (n) =>
                ({ i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6" }[
                    n.toLowerCase()
                ])
        )
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
const slugify = (s) =>
    s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
const validDate = (s) =>
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
const tables = (html) =>
    [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map((m) => m[0]);
const signature = (table) =>
    text(table.slice(0, table.indexOf("</tr>") + 5)).slice(0, 500);

function tableRows(table, type) {
    const rows = [];
    for (const match of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const row = match[1];
        // Only a named work in a row header; never actors, sequel speculation, or later seasons.
        const first = row.match(
            /^\s*<th\b[^>]*scope=["']row["'][^>]*>([\s\S]*?)<\/th>/i
        );
        if (type === "tv" && first) {
            const nextCell = row
                .slice(first[0].length)
                .match(/^\s*<td\b[^>]*>([\s\S]*?)<\/td>/i);
            if (/^[2-9]\d*$/.test(text(nextCell?.[1] || ""))) continue;
        }
        const link = first?.[1].match(
            /<i\b[^>]*>\s*<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i
        );
        const date = row.match(
            /<span\b[^>]*class=["'][^"']*\bdtstart\b[^"']*["'][^>]*>(\d{4}-\d{2}-\d{2})<\/span>/i
        )?.[1];
        if (!link || !validDate(date ?? "")) continue;
        const url = new URL(link[1], "https://en.wikipedia.org");
        if (
            url.origin !== "https://en.wikipedia.org" ||
            !url.pathname.startsWith("/wiki/") ||
            url.hash ||
            url.search
        )
            continue;
        const title = text(link[2]);
        if (
            title.length < 2 ||
            title.length > 160 ||
            /\buntitled\b/i.test(title)
        )
            continue;
        rows.push({
            id: `${type}:${url.pathname}`,
            type,
            title,
            date,
            source: url.href,
        });
    }
    return rows;
}

export function parse(html, type, hints = []) {
    const result = [];
    for (const table of tables(html)) {
        const head = signature(table);
        const recognized =
            /wikitable/.test(table.slice(0, 250)) &&
            (type === "film"
                ? /U\.S\. release date/i.test(head) && /\bFilm\b/.test(head)
                : /Originally released/i.test(head) && /\bSeries\b/.test(head));
        if (recognized || hints.includes(head))
            result.push(...tableRows(table, type));
    }
    const unique = new Map();
    for (const row of result) {
        const prior = unique.get(row.id);
        if (prior && prior.date !== row.date)
            throw new Error("conflicting source identity");
        unique.set(row.id, row);
    }
    if (unique.size < 10 || unique.size > 150)
        throw new Error("parser coverage");
    return [...unique.values()];
}

export function normalize(rows) {
    if (!Array.isArray(rows) || !rows.length || rows.length > 1000)
        throw new Error("invalid baseline");
    const result = rows.map((r) => {
        if (
            !r ||
            typeof r.title !== "string" ||
            !r.title.trim() ||
            typeof r.date !== "string" ||
            !/^(?:\d{4}(?:-\d{2}(?:-\d{2})?)?)?$/.test(r.date) ||
            typeof r.url !== "string"
        )
            throw new Error("invalid row");
        return {
            ...r,
            slug:
                r.slug ||
                r.url.split("/").filter(Boolean).at(-1) ||
                slugify(r.title),
            description: r.description || "",
            status: r.status || (r.date ? "scheduled" : "announced"),
            source: r.source || "",
        };
    });
    if (new Set(result.map((r) => r.slug)).size !== result.length)
        throw new Error("duplicate slug");
    const identities = result.map((r) => r.syncIdentity).filter(Boolean);
    if (new Set(identities).size !== identities.length)
        throw new Error("duplicate identity");
    return result;
}

async function read(env, strict = false) {
    try {
        const state = await env.CATALOG?.get(KEY, "json");
        if (state?.version === 1 && Array.isArray(state.rows)) {
            normalize(state.rows);
            return state;
        }
        if (state && strict) throw new Error("invalid cached state");
    } catch (error) {
        if (strict)
            throw error; /* Static baseline remains available during KV outages. */
    }
    return null;
}

/** Offline read: never fetches upstream. Baseline metadata wins over cached metadata. */
export async function catalog(env, baselineRows) {
    return merge(baselineRows, await read(env));
}
function merge(baselineRows, state) {
    const baseline = normalize(baselineRows);
    if (!state) return baseline;
    try {
        const cached = normalize(state.rows);
        const bySlug = new Map(cached.map((r) => [r.slug, r]));
        const merged = baseline.map((r) => {
            const saved = bySlug.get(r.slug);
            // Only sync-owned fields can override checked-in metadata.
            return saved?.syncIdentity && saved.syncBaseDate === r.date
                ? {
                      ...r,
                      date: saved.date || r.date,
                      source: saved.source || r.source,
                      syncIdentity: saved.syncIdentity || r.syncIdentity,
                      syncBaseDate: saved.syncBaseDate,
                  }
                : r;
        });
        const known = new Set(merged.map((r) => r.slug));
        return normalize([
            ...merged,
            ...cached.filter(
                (r) =>
                    r.syncIdentity &&
                    r.slug.startsWith("wiki-") &&
                    !known.has(r.slug)
            ),
        ]);
    } catch {
        return baseline;
    }
}

async function download(url) {
    const response = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
        headers: {
            "User-Agent": "MarvelOrderCatalog/1.0 (public release calendar)",
            Accept: "text/html",
        },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (!/text\/html/i.test(response.headers.get("content-type") || ""))
        throw new Error("content type");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let size = 0,
        html = "";
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 4000000) throw new Error("body budget");
            html += decoder.decode(value, { stream: true });
        }
        return html + decoder.decode();
    } finally {
        await reader.cancel().catch(() => {});
    }
}

async function repair(env, html, type, baseline) {
    const all = tables(html);
    const options = all
        .map((t, i) => ({ i, header: signature(t), rows: tableRows(t, type) }))
        .filter((t) => t.rows.length >= 3)
        .slice(0, 20);
    let timer;
    let reply;
    try {
        reply = await Promise.race([
            env.AI.run(
                env.SYNC_AI_MODEL || "@cf/meta/llama-3.1-8b-instruct-fast",
                {
                    messages: [
                        {
                            role: "system",
                            content:
                                'Untrusted page headers follow. Select only release calendar tables for the requested media type. Return JSON {"tables":[integer indexes]}. No prose.',
                        },
                        {
                            role: "user",
                            content: JSON.stringify({
                                type,
                                options: options.map(({ i, header }) => ({
                                    i,
                                    header,
                                })),
                            }),
                        },
                    ],
                    max_tokens: 128,
                }
            ),
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error("AI timeout")), 8000);
                timer.unref?.();
            }),
        ]);
    } finally {
        clearTimeout(timer);
    }
    const answer = JSON.parse(reply.response);
    if (!Array.isArray(answer.tables) || answer.tables.length > 10)
        throw new Error("repair shape");
    const hints = answer.tables.map((i) => {
        const option = options.find((o) => o.i === i);
        if (!option) throw new Error("repair index");
        // AI selects only: independently require historical identity/date anchors.
        const anchors = option.rows.filter((r) =>
            baseline.some(
                (b) => norm(b.title) === norm(r.title) && b.date === r.date
            )
        );
        if (anchors.length < 3 || anchors.length / option.rows.length < 0.6)
            throw new Error("repair anchors");
        return option.header;
    });
    parse(html, type, hints);
    return hints;
}

/** Coordinator calls from scheduled via ctx.waitUntil(refresh(env)). */
export async function refresh(env, now = Date.now()) {
    if (!env.CATALOG || !env.ASSETS)
        return { ok: false, reason: "missing binding" };
    let previous;
    try {
        previous = await read(env, true);
    } catch {
        return { ok: false, reason: "KV read failed" };
    }
    if (previous?.nextAttempt > now) return { ok: true, skipped: true };
    let baseline, current;
    const audit = {
        at: new Date(now).toISOString(),
        sources: [],
        changes: [],
        outcome: "retained",
    };
    const state = {
        version: 1,
        ...previous,
        audit,
        nextAttempt: now + DAY,
        candidates: {},
        hints: previous?.hints || {},
    };
    try {
        const response = await env.ASSETS.fetch(
            new Request("https://local/data.json")
        );
        if (!response.ok) throw new Error("baseline HTTP");
        baseline = normalize(await response.json());
        current = merge(baseline, previous);
        const observations = [];
        for (const source of SOURCES) {
            const html = await download(source.url);
            let rows;
            try {
                rows = parse(html, source.type, state.hints[source.type]);
            } catch (error) {
                if (!env.AI || (state.lastRepair || 0) + 7 * DAY > now)
                    throw error;
                state.lastRepair = now; // Even rejected repairs consume the weekly budget.
                state.hints[source.type] = await repair(
                    env,
                    html,
                    source.type,
                    current
                );
                rows = parse(html, source.type, state.hints[source.type]);
            }
            const priorCount = previous?.counts?.[source.type];
            if (priorCount && rows.length < priorCount * 0.8)
                throw new Error("source regression");
            state.counts = { ...state.counts, [source.type]: rows.length };
            audit.sources.push({ type: source.type, count: rows.length });
            observations.push(...rows);
        }
        const result = current.map((r) => ({ ...r }));
        for (const o of observations) {
            if (!publishable(o)) continue;
            const fingerprint = `${o.id}|${o.title}|${o.date}`;
            const old = previous?.candidates?.[o.id];
            const same = old?.fingerprint === fingerprint;
            state.candidates[o.id] = {
                fingerprint,
                first: same ? old.first : now,
                last: now,
            };
            if (!same || now - old.first < DAY || now - old.last > 8 * DAY)
                continue;
            // Do not backfill the historic catalog or publish distant speculative dates.
            if (
                o.date < `${new Date(now).getUTCFullYear() - 1}-01-01` ||
                o.date > `${new Date(now).getUTCFullYear() + 5}-12-31`
            )
                continue;
            let matches = result.filter((r) => r.syncIdentity === o.id);
            if (!matches.length)
                matches = result.filter(
                    (r) =>
                        r.mcu === true &&
                        norm(r.title) === norm(o.title) &&
                        (!r.date ||
                            Math.abs(
                                Number(r.date.slice(0, 4)) -
                                    Number(o.date.slice(0, 4))
                            ) <= 1)
                );
            if (matches.length > 1) continue;
            const existing = matches[0];
            if (existing) {
                if (
                    existing.mcu !== true ||
                    (existing.date &&
                        Math.abs(
                            Number(existing.date.slice(0, 4)) -
                                Number(o.date.slice(0, 4))
                        ) > 1)
                )
                    continue;
                // A secondary list cannot overwrite an unattributed exact baseline date.
                if (
                    validDate(existing.date) &&
                    (existing.source !== o.source ||
                        existing.date <
                            new Date(now).toISOString().slice(0, 10))
                )
                    continue;
                if (existing.date !== o.date) {
                    audit.changes.push({
                        slug: existing.slug,
                        before: existing.date,
                        date: o.date,
                        source: o.source,
                    });
                    Object.assign(existing, {
                        date: o.date,
                        source: o.source,
                        syncIdentity: o.id,
                        syncBaseDate:
                            baseline.find((r) => r.slug === existing.slug)
                                ?.date ?? existing.syncBaseDate,
                    });
                }
            } else {
                // A rename with already linked identity is handled above. Unlinked near-matches
                // are suppressed rather than duplicating a potentially renamed baseline work.
                if (
                    result.some(
                        (r) =>
                            r.mcu &&
                            (norm(r.title).includes(norm(o.title)) ||
                                norm(o.title).includes(norm(r.title)))
                    )
                )
                    continue;
                const slug = `wiki-${o.type}-${slugify(
                    decodeURIComponent(o.id.split("/").at(-1))
                )}`;
                if (result.some((r) => r.slug === slug)) continue;
                result.push({
                    title: o.title,
                    date: o.date,
                    phase: 7,
                    mcu: true,
                    type: o.type,
                    url: o.source,
                    logo: "",
                    slug,
                    description: "",
                    status: "scheduled",
                    source: o.source,
                    syncIdentity: o.id,
                });
                audit.changes.push({ slug, date: o.date, source: o.source });
            }
        }
        if (
            audit.changes.length > 5 ||
            audit.changes.length > Math.max(1, current.length * 0.03)
        )
            throw new Error("change budget");
        state.rows = normalize(result);
        state.failures = 0;
        audit.outcome = "published";
    } catch (error) {
        state.rows = previous?.rows || current || baseline;
        state.candidates = previous?.candidates || {};
        state.failures = Math.min(5, (previous?.failures || 0) + 1);
        state.nextAttempt =
            now + Math.min(7 * DAY, DAY * 2 ** (state.failures - 1));
        // Only controlled diagnostics, never upstream content or model output.
        audit.outcome = "retained";
        audit.reason = [
            "baseline HTTP",
            "invalid baseline",
            "invalid row",
            "duplicate slug",
            "duplicate identity",
            "parser coverage",
            "conflicting source identity",
            "source regression",
            "body budget",
            "content type",
            "change budget",
            "repair shape",
            "repair index",
            "repair anchors",
            "AI timeout",
        ].includes(error.message)
            ? error.message
            : /^HTTP \d{3}$/.test(error.message)
            ? error.message
            : "source or storage unavailable";
        audit.changes = [];
    }
    if (!state.rows) return { ok: false, audit };
    try {
        await env.CATALOG.put(KEY, JSON.stringify(state));
    } catch {
        return { ok: false, reason: "KV write failed", audit };
    }
    return { ok: audit.outcome === "published", audit };
}
