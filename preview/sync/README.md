# Preview catalog sync

This feeds only the preview site at marvelorder-stellar-preview. The live website gets its
release data from [the updater](../updater/README.md). It uses this Worker for /motion alone.

The preview Worker runs the scheduled refresh at 09:17 UTC.

Bind `CATALOG` to Workers KV and `ASSETS` to the existing static assets. Refresh
loads its baseline with `env.ASSETS.fetch(new Request('https://local/data.json'))`.
Schedule once daily. Retries back off from one to seven days.
No secrets or public refresh/admin endpoint are needed. `catalog` only reads KV;
it never fetches sources. Missing/unreadable KV falls back to the supplied rows.
`refresh` returns `{ok, audit}` or `{ok, skipped:true}`; binding/storage failures
return `{ok:false, reason}`. A retained run returns `ok:false` with its audit.

Rows retain every baseline field. Added fields are `slug` (existing value or last
canonical URL segment), `description` (empty if unavailable), `status` (existing
value or `scheduled`/`announced`), and `source` (provenance URL or empty). Status
is an announcement/scheduling label, not proof that a release happened. Sync
adds `syncIdentity` and `syncBaseDate` for its own reconciliation; callers may
strip them from API output. Baseline title, URL, slug, artwork, box, phase and
custom metadata always win. A changed baseline date supersedes an older cached
correction. Publication rules suppress unsupported untitled projects and rumors. New records use their public source URL,
empty artwork/description, `mcu:true`, `type:film|tv`, and phase 7 (the preview's Upcoming bucket).
No phase/plot/continuity assertions are inferred. Existing slugs never change.

Public, keyless sources are Wikipedia's MCU [film list](https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films)
and [television list](https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series).
These are secondary sources, not independent corroboration; two stable daily
observations reduce transient churn but cannot prove upstream factual accuracy.
Coverage intentionally excludes non-MCU discovery, undated announcements,
season additions, renames, logos and generated descriptions. Existing entries in
those categories stay intact. Film dates are U.S. dates; TV dates are series
premieres. Ambiguous title matches and distant dates are suppressed. Unknown
renames can remain absent indefinitely; there is no review queue.

The normal path is deterministic: restricted release tables, real calendar dates,
namespaced media identities, no cross-origin links, two matching observations
at least 24 hours apart (no more than eight days apart), and a complete catalog
validation before a single KV write. Exact baseline dates without matching provenance are immutable; previously
sync-selected future dates may be corrected. Past exact dates are always immutable.
Changes are limited to five rows and 3% of the current catalog (minimum one);
a failed budget rejects the entire candidate, rather than draining a batch on
later runs. Missing dates cannot clear values. Only current/recent releases and
the next five years are eligible. Source count drops over 20%, fewer than ten
parsed titles, HTTP failures, timeouts or oversized bodies retain the last-good
rows. Requests run sequentially, capped at 15 seconds and 4 MB per source. There
are no immediate retries or always-on services.

Optional `AI` enables rare parser recovery. At most one model call per seven
days (including rejected attempts), eight-second wait and 128 output tokens.
`SYNC_AI_MODEL` optionally overrides the default Workers AI model. AI sees only
bounded table headings and proposes table indexes, never code or catalog values.
Every selected table needs at least three exact baseline title/date anchors and
60% anchored rows; ordinary parsing, observation and publication checks still
apply. Accepted heading hints are reused on later runs. Repair cannot resolve
HTTP failures, missing/undated records or ambiguous identities. With no AI binding,
parser failures simply retain the last-good data and retry later.

One KV key, `marvelorder:sync:v1`, stores the complete last-good rows, latest audit,
counts, bounded current observations, backoff, and parser hints. No growing log
or assigned work. Audit contains only counts, published field changes and bounded
failure codes, never source HTML/model responses. KV failure leaves static assets
available. Use a single scheduled writer: KV is eventually consistent and offers
no compare-and-swap, so overlapping manual refreshes are unsupported. The module
never touches the checked-in data file; the coordinator owns publication.

The implementation applies the adjacent collectors' general patterns: staged
promotion, historical observations, bounded change budgets, publisher-failure
classification, and last-good retention. ADR-001 governs suppression and fallback.
No external project implementation or private traces are bundled.

Run the small isolated tests through the machine queue:

```sh
mq2 submit --class light --mem-mb 128 --mem-max-mb 256 -- node --test preview/sync/*.test.js
```

Real-source exercise on 2026-12-12: both public list pages fetched successfully;
Marvel's official movies page returned HTTP 403. Optional captured-page check:
place downloaded list HTML in a scratch directory as `marvel-sync-films.html`
and `marvel-sync-series.html`, then set `SYNC_LIVE_FIXTURES` to that directory
for the same test command. Tests never call network by default. Captures and
upstream content are not committed here. Workers AI calls are mocked in tests.

Art refresh runs alongside release refresh. Six known TMDB IDs are checked per
day, repeating each batch on the following day. A matching PNG must pass the
provider, language, dimensions, ranking, file size and RGBA header checks.
The Worker serves accepted files from KV under /auto/. A new local logo takes
precedence over an older discovered replacement. For trailer import and
initial artwork discovery see preview/PROGRESS.md.
