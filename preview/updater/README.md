# Release data updater

marvelorder-updater is a Cloudflare Worker that runs at 01:41, 07:41, 13:41 and 19:41 UTC. It
has no address. It needs no key, no AI and no personal machine.

Each run reads two Wikipedia pages and the hand-checked corrections on GitHub, and decides what
to accept with the same code as `bun run update` (../../src/helpers/node/updater). A changed date
has to look the same for 20 hours first, or for a week when many change at once. The result is
one record in the KV namespace marvelorder-releases, under `releases:v1`.

marvelorder-timeline puts that record on top of its packaged catalog. The homepage, the eras, the
title pages, search, the planner, the studio and calendars all follow within about six minutes of
a write. New titles get a page without a build. They have no artwork until the next
`bun preview/build.ts`.

## The public data

https://marvelorder.com/timeline/releases.json

- `checkedAt` is the last recorded run. With nothing new the record is written every second run,
  so a healthy one is never older than about 18 hours.
- `changedAt` is when the releases last changed.
- `sources` has one entry for each source, with `checkedAt`, the last time it could be read. A
  failing one also has `failingSince` and `problem`.
- `releases` is everything from resolveReleases(). What is upcoming has the state `upcoming` or
  `undated`. Compare the date with today as well, because a state can be six hours old.
- `accepted` has the data in src/json/mcu-releases.json and src/json/disney-plus-order.json.
- `notes` says what was left out and which corrections are outdated.

parseFeed() in release-record.ts checks all of it. The address answers 404 while there is no
good record.

## When something goes wrong

- A source fails or looks wrong: the last good data stays, and `sources` says since when.
- The new list lost more than a third of the upcoming titles: the last list stays, and `notes` says so.
- KV is empty or the record is damaged: the timeline shows its packaged catalog. The next run
  repairs the record from the parts that are still good, or from the checked-in data.
- KV cannot be reached: each running copy of the timeline keeps what it has for a day.
- The updater stops: the site keeps the last record, and `checkedAt` stands still.

To correct a title, edit src/json/release-corrections.json on main. It arrives with the next run.

## Checks

Run these through the machine queue, after the preview build and mount/build.mjs.

    bun test test/updater-collector.test.ts
    node preview/mount/check.mjs
    node preview/home/check.mjs
    node preview/updater/check.mjs
    NODE_PATH=../recap-stories/node_modules node preview/updater/verify.cjs

updater/check.mjs runs all three Workers in workerd with local KV and saved source pages. It
covers an empty namespace, a damaged record, a moved date, a new show with two seasons, a source
that fails and comes back, and a merged correction.

## Release

The files on the branch now describe the live timeline Worker, so there is nothing to mix in from
42022b0 any more. That was needed because the checked-in config had an EMAIL binding that the live
Worker does not have. The binding is now a comment in mount/wrangler.jsonc. The live Worker has no
secrets either, so sign-in and the correction form are off with the old and the new code alike.
mount/check.mjs and home/compare.mjs both check that they still answer the same.

Run from the repository root, with bun install done there and in preview/mount/account.

1. Merge the branch to main first. The updater reads the corrections from main. Wait for Netlify,
   then record the site as it is.

       mkdir -p .artifacts
       node preview/home/compare.mjs save .artifacts/before.json

2. Build, check and assemble. This deploys nothing.

       sh preview/release.sh .artifacts/release

3. Deploy the timeline while KV is still empty. No page may change. The check should name only
   main.js, ui.js, share.js, style.css and studio.css.

       node_modules/.bin/wrangler deploy --config .artifacts/release/preview/mount/wrangler.jsonc
       node preview/home/compare.mjs check .artifacts/before.json

4. Deploy the updater. The extra schedule makes it run within minutes. A new schedule can take a
   quarter of an hour to start.

       node_modules/.bin/wrangler deploy --config .artifacts/release/preview/updater/wrangler.jsonc --triggers "*/10 * * * *"
       node_modules/.bin/wrangler kv key list --remote --namespace-id ceeb4925e3cd4dc3b8671d6025942c89

   Once `releases:v1` is there, go back to the normal schedule.

       node_modules/.bin/wrangler deploy --config .artifacts/release/preview/updater/wrangler.jsonc

5. After six minutes, only pages that list a changed title may have changed. The check names them.

       node preview/home/compare.mjs check .artifacts/before.json
       node preview/updater/agree.mjs

   agree.mjs compares the README on main with the website, title by title.

When preview/site/data.json is rebuilt, preview/snapshot.json changes with it. Commit that file and
release the updater first. Release the timeline after the updater's next run. The other way round,
a title that just got its page would show twice until that run.

## Rollback

The website as it was before, in one command:

    CLOUDFLARE_ACCOUNT_ID=8d4ef8fe891f53e5658d3fdd5a4c7630 node_modules/.bin/wrangler rollback 37c4544a-2c61-4eae-b417-1dead82aa29d --name marvelorder-timeline --yes --message "Restore the timeline before release updates"

Only the data is wrong: delete the record. The timeline shows its packaged catalog within about six
minutes, and the next run starts over from the checked-in data.

    node_modules/.bin/wrangler kv key delete --remote --namespace-id ceeb4925e3cd4dc3b8671d6025942c89 releases:v1

Stop the updater: remove its schedule under Workers & Pages, marvelorder-updater, Settings,
Triggers in the Cloudflare dashboard.
