import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { catalog, refresh, parse, KEY, SOURCES } from "./index.js";
const DAY = 86400000;
const baseline = Array.from({ length: 100 }, (_, i) => ({
    title: `Film ${i}`,
    date: "2028",
    phase: 6,
    mcu: true,
    url: `https://marvelorder.com/en/film-${i}`,
    logo: `logos/${i}.webp`,
    box: [1, 2, 3, 4],
}));
function html(type, options = {}) {
    const count = options.count ?? 10;
    return (
        `<table class="wikitable"><tr><th>${
            type === "film" ? "Film" : "Series"
        }</th><th>${
            type === "film" ? "U.S. release date" : "Originally released"
        }</th></tr>` +
        Array.from(
            { length: count },
            (_, i) =>
                `<tr><th scope="row"><i><a href="/wiki/${type}_${i}">${
                    type === "film" ? "Film" : "Show"
                } ${i}</a></i></th><td><span class="bday dtstart">${
                    options.date || "2028-05-02"
                }</span></td></tr>`
        ).join("") +
        "</table>"
    );
}
function harness() {
    let saved;
    const puts = [];
    return {
        puts,
        env: {
            CATALOG: {
                get: async () => (saved ? JSON.parse(saved) : null),
                put: async (_, value) => {
                    saved = value;
                    puts.push(JSON.parse(value));
                },
            },
            ASSETS: {
                fetch: async (request) => {
                    assert.equal(request.url, "https://local/data.json");
                    return Response.json(baseline);
                },
            },
        },
    };
}
async function withRuntime(fn) {
    const originalFetch = globalThis.fetch;
    const originalNow = Date.now;
    let time = Date.parse("2027-12-12T00:00:00Z");
    Date.now = () => time;
    globalThis.fetch = async (url) =>
        new Response(html(url === SOURCES[0].url ? "film" : "tv"), {
            headers: { "content-type": "text/html" },
        });
    try {
        await fn({
            advance: (n = DAY) => {
                time += n;
            },
            setFetch: (fn) => {
                globalThis.fetch = fn;
            },
        });
    } finally {
        globalThis.fetch = originalFetch;
        Date.now = originalNow;
    }
}

test("parser restricts tables, dates, identities, and ignores later seasons", () => {
    const source = html("film");
    assert.equal(parse(source, "film").length, 10);
    assert.throws(
        () => parse(html("film", { date: "2028-02-30" }), "film"),
        /coverage/
    );
    assert.throws(() => parse(source, "tv"), /coverage/);
    assert.throws(
        () =>
            parse(
                source.replaceAll(
                    "/wiki/film_1",
                    "https://evil.test/wiki/film_1"
                ),
                "film"
            ),
        /coverage/
    );
    assert.throws(
        () => parse(source + html("film", { date: "2028-06-02" }), "film"),
        /conflicting/
    );
});

test("offline catalog adds fields, preserves metadata, tolerates broken KV", async () => {
    const h = harness();
    const rows = await catalog(h.env, baseline);
    assert.equal(rows[0].slug, "film-0");
    assert.deepEqual(rows[0].box, baseline[0].box);
    assert.equal(rows[0].description, "");
    h.env.CATALOG.get = async () => {
        throw new Error("outage");
    };
    assert.deepEqual(await catalog(h.env, baseline), rows);
});

test("two observations required; excessive changes reject the complete publication", async () =>
    withRuntime(async ({ advance }) => {
        const h = harness();
        assert.equal((await refresh(h.env)).ok, true);
        assert.equal(h.puts[0].audit.changes.length, 0);
        assert.equal((await refresh(h.env)).skipped, true);
        advance();
        const second = await refresh(h.env);
        assert.equal(second.ok, false);
        assert.equal(second.audit.reason, "change budget");
        assert.equal((await catalog(h.env, baseline)).length, 100);
        assert.equal((await catalog(h.env, baseline))[0].date, "2028");
    }));

test("bounded update publishes, keeps slug/logo/box, never calls sources from catalog", async () =>
    withRuntime(async ({ advance, setFetch }) => {
        const h = harness();
        // Only one in-scope observation differs; all other dates are outside discovery horizon.
        setFetch(
            async (url) =>
                new Response(
                    html(url === SOURCES[0].url ? "film" : "tv", {
                        date: "2008-05-02",
                    }).replace("2008-05-02", "2028-05-02"),
                    { headers: { "content-type": "text/html" } }
                )
        );
        await refresh(h.env);
        advance();
        assert.equal((await refresh(h.env)).ok, true);
        setFetch(() => {
            throw new Error("offline");
        });
        const rows = await catalog(h.env, baseline);
        assert.equal(rows[0].date, "2028-05-02");
        assert.equal(rows[0].slug, "film-0");
        assert.equal(rows[0].logo, baseline[0].logo);
        assert.deepEqual(rows[0].box, baseline[0].box);
        assert.equal(rows.length, 101);
        const newer = baseline.map((r, i) =>
            i === 0 ? { ...r, date: "2028-06-10", logo: "logos/new.webp" } : r
        );
        const rebased = await catalog(h.env, newer);
        assert.equal(rebased[0].date, "2028-06-10");
        assert.equal(rebased[0].logo, "logos/new.webp");
        const before = JSON.stringify(rows);
        advance();
        assert.equal((await refresh(h.env)).ok, false);
        assert.equal(JSON.stringify(await catalog(h.env, baseline)), before);
    }));

test("source regression and HTTP failure retain all rows and back off", async () =>
    withRuntime(async ({ advance, setFetch }) => {
        const h = harness();
        await refresh(h.env);
        advance();
        setFetch(async () => new Response("unavailable", { status: 429 }));
        const result = await refresh(h.env);
        assert.equal(result.ok, false);
        assert.equal(result.audit.reason, "HTTP 429");
        advance();
        setFetch(
            async () =>
                new Response(html("film", { count: 8 }), {
                    headers: { "content-type": "text/html" },
                })
        );
        assert.equal((await refresh(h.env)).ok, false);
        assert.equal((await catalog(h.env, baseline)).length, baseline.length);
        assert.equal(h.puts.at(-1).failures, 2);
    }));

test("missing bindings and failed storage do not report publication", async () =>
    withRuntime(async () => {
        assert.equal((await refresh({})).ok, false);
        const h = harness();
        h.env.CATALOG.put = async () => {
            throw new Error("offline");
        };
        assert.equal((await refresh(h.env)).reason, "KV write failed");
        h.env.CATALOG.get = async () => {
            throw new Error("read outage");
        };
        assert.equal((await refresh(h.env)).reason, "KV read failed");
        assert.equal(h.puts.length, 0);
    }));

test("optional AI repair is table selection only, anchor checked, weekly bounded", async () =>
    withRuntime(async ({ advance, setFetch }) => {
        const h = harness();
        let calls = 0;
        h.env.AI = {
            run: async () => {
                calls++;
                return { response: '{"tables":[0]}' };
            },
        };
        setFetch(
            async () =>
                new Response(
                    html("film").replace(
                        "U.S. release date",
                        "Changed heading"
                    ),
                    { headers: { "content-type": "text/html" } }
                )
        );
        assert.equal((await refresh(h.env)).audit.reason, "repair anchors");
        assert.equal(calls, 1);
        advance();
        assert.equal((await refresh(h.env)).ok, false);
        assert.equal(calls, 1);
    }));

test("invalid stored snapshots fall back without duplicate identities", async () => {
    const stored = baseline.map((r, i) => ({
        ...r,
        syncIdentity: i < 2 ? "film:/wiki/same" : `film:/wiki/${i}`,
    }));
    const env = {
        CATALOG: { get: async () => ({ version: 1, rows: stored }) },
    };
    assert.equal((await catalog(env, baseline))[0].syncIdentity, undefined);
});

// Explicit opt-in: no network access in the ordinary suite.
if (process.env.SYNC_LIVE_FIXTURES)
    test("real public source captures parse with the checked-in baseline", async () => {
        const rows = JSON.parse(
            await readFile(new URL("../site/data.json", import.meta.url))
        );
        assert.equal((await catalog({}, rows)).length, rows.length);
        const pages = new Map();
        for (const source of SOURCES) {
            const captured = await readFile(
                `${process.env.SYNC_LIVE_FIXTURES}/marvel-sync-${
                    source.type === "film" ? "films" : "series"
                }.html`,
                "utf8"
            );
            pages.set(source.url, captured);
            const parsed = parse(captured, source.type);
            console.log(
                JSON.stringify({ type: source.type, rows: parsed.length })
            );
        }
        await withRuntime(async ({ setFetch }) => {
            Date.now = () => Date.parse("2026-12-12T00:00:00Z");
            const h = harness();
            h.env.ASSETS.fetch = async () => Response.json(rows);
            setFetch(
                async (url) =>
                    new Response(pages.get(url), {
                        headers: { "content-type": "text/html" },
                    })
            );
            assert.equal((await refresh(h.env)).ok, true);
            Date.now = () => Date.parse("2026-12-13T00:00:00Z");
            const second = await refresh(h.env);
            console.log(JSON.stringify({ capturedRefresh: second }));
            assert.equal(second.ok, true);
            const updated = await catalog(h.env, rows);
            assert.equal(
                updated.length,
                rows.length,
                "known number-word spelling variants must not duplicate baseline works"
            );
            for (const row of rows) {
                const match = updated.find((r) => r.url === row.url);
                assert.equal(match.title, row.title);
                assert.equal(match.logo, row.logo);
            }
        });
    });

test("Workers fetch never follows an upstream redirect", () =>
    withRuntime(async ({ setFetch }) => {
        const h = harness();
        let mode;
        setFetch(async (url, options) => {
            mode = options.redirect;
            return Response.redirect("https://example.org/", 302);
        });
        const report = await refresh(h.env);
        assert.equal(mode, "manual");
        assert.equal(report.audit.reason, "HTTP 302");
        assert.equal(report.audit.outcome, "retained");
    }));
