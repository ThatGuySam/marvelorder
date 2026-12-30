# Homepage switch and automatic release updates

Start here for how the timeline became the homepage, how release dates reach the website and the README, and what was left open.

Parked: 2026-12-30

## Where things stand

The requested work is finished and live. Since December 22, 2026 the timeline is the homepage at https://marvelorder.com/, and since December 24 one Cloudflare Worker collects release dates for both the website and the README. Checked on December 30 at commit `8ae29ff`: the updater had read all three sources at 19:41 UTC that day, `bun run check:live` agreed on all 14 upcoming titles, and the last ten Update lists runs had passed. The live Workers were still the versions released here: marvelorder-home `9df08cc6`, marvelorder-timeline `17e332df` and marvelorder-updater `96285128`.

Later threads did not take this work over. They added Battleworld and, in `8ae29ff`, links from title pages to the watch guides.

## Read next

- [Release data updater](../../preview/updater/README.md): the rules for accepting a date, the public data, corrections, release steps and rollback. Read it before changing or releasing anything here.
- [How updates work](../../README.md#how-updates-work): the short version.
- [Progress log](../../preview/PROGRESS.md): search for "December 22 · Homepage release log" through "December 24 · Shared release data live". It has version IDs, checks and the review findings.
- [Search migration](../research/search-migration-2026-12-12.md): why only `/` changed, and the evidence about Google data.
- [Automation decision](../decisions/001-scale-to-zero-data-automation.md): the rules every updater change has to respect.
- [Homepage Worker](../../preview/home/worker.js): it sees every request without a route of its own, and falls back to the Netlify homepage if the timeline fails.

## Threads

- **⚡️ Order Fixes** (Claude Code, `06390998-a318-5b97-9e57-d4c9ec0b94b8`): the whole of this work, December 21 to 24.
- The first timeline build (Codex, `01a26b34-ec10-7b42-a35c-5e0571fffc01`): the December 12 discussion that asked for a Search Console export before replacing the site.

## Not written down elsewhere

- Sam asked for the homepage switch on December 21 and for shared updates on Cloudflare on December 22. The Search Console export was not treated as a blocker, because every other address stayed the same. Nobody has confirmed that the site has a Search Console property.
- Artwork across the site broke on December 19, when the Cloudflare account's workers.dev name changed. `src/config.ts` had the old name written in. Search the repo for `workers.dev` after any rename.
- Run `preview/home/compare.mjs` once with nothing changed before trusting it for a release. A baseline taken on December 22 shortly after a push to main reported two 404 pages as changed. A new one passed two such controls. The likely cause is that Netlify was still deploying, which was not confirmed.
- GitHub and a local run first chose different pages for the untitled X-Men film, because files were read in disk order. `2455423` sorts them.
- Only the homepage rollback was rehearsed live, on December 22. The rollbacks for the updater release are written down but untried.
- By December 30 no release date had changed since launch. A real change at the source has only been tested with saved pages.

## Next

Nothing here is needed for the site to keep running, and none of it has been started.

1. When the first real date change arrives, run `bun run check:live` and confirm that the website and the README both moved. Your Friendly Neighborhood Spider-Man Season 2, due January 13, 2027, is the first dated release to watch.
2. Point the timeline's own links home at `/`. The era pages still link to `/timeline/`. The two-line change is described in the progress log.
3. Rebuild the catalog snapshot from December 12, so that new titles such as Zodiac get artwork. Follow the snapshot order in the updater's README.
4. Retire the older daily sync in marvelorder-stellar-preview. `/timeline/motion` still uses that Worker, so move that first.

- Needs Sam: check that marvelorder.com is in Search Console, that homepage visits arrive in Google Analytics, and that the homepage works on a real iPhone.
- Needs Sam: a `TMDB_API_KEY` repository secret. Without it, new title pages, posters and descriptions do not update. Release dates do.
- One account task is left out because this repo is public. It is in the private notes-search repo, `docs/handoffs/marvelorder-account-tasks-2026-12-30.md`.
