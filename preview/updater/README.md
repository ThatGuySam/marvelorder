# Release data updater

[How updates work](../../README.md#how-updates-work) shows where this fits in.

[Homepage and release updates](../../docs/handoffs/homepage-and-release-updates-2026-12-30.md) says where the work stands and what is still open.

marvelorder-updater is a Cloudflare Worker that runs at 01:41, 07:41, 13:41 and 19:41 UTC. It
has no address. It needs no key, no AI and no personal machine.

Each run reads two Wikipedia pages and the hand-checked corrections on GitHub, and decides what
to accept with the same code as `bun run update` (../../src/helpers/node/updater). The result is
one record in the KV namespace marvelorder-releases, under `releases:v1`.

What it believes, all without a person:

- A new title or date has to look the same for 20 hours, or for a week when many change at once.
- A date that says an awaited title came out over a month ago is a slip. Ours stays for two weeks,
  and then the title has no date until the page makes sense again.
- A title counts as released only if the page still gave its day when that day came. A postponed
  film stays in Upcoming with the year or month the page still gives, or without a date.
- A title that leaves the page leaves the list after two weeks. One that was there for a day or two
  goes sooner. A new name for a title keeps its page, logo and address.
- A correction beats what the page said until the day in `checked`. Later news beats the correction,
  and `notes` calls it outdated. corrections.ts has the details.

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

## The README and Netlify

`bun run update` reads the public data about an hour after each run here. It has limits of its own
(../../src/helpers/node/updater/release-feed.ts) and reads Wikipedia itself when the data is
missing, broken, or was last checked more than two days ago. That also counts for one source that
has been failing here for that long.

The two ways cannot fight. When the website works, its data is the only one used. After an outage
the repository can be ahead, because it needed its own two looks at a change. Then its data stays
until the website has caught up. If that takes more than eight days, the website wins.

A run commits only what changed. Netlify builds only when a file the pages read is in that commit,
which includes a title's release day, when it moves from upcoming to released.

## When something goes wrong

- A source fails or looks wrong: the last good data stays, and `sources` says since when.
- The new list lost more than a third of the upcoming titles, or the website would not match it: the
  last list stays, and `notes` says why. If that is still so after a week, the new list counts.
- KV is empty or the record is damaged: the timeline shows its packaged catalog. The next run
  repairs the record from the parts that are still good, or from the checked-in data.
- KV cannot be reached: each running copy of the timeline keeps what it has for a day.
- The updater stops: the site keeps the last record, and `checkedAt` stands still. After two days
  `bun run update` reads Wikipedia itself, so the README and the title pages go on without it.

To correct a title, edit src/json/release-corrections.json on main. It arrives with the next run.
Set `checked` to the day you read the source, because that decides what the correction beats.

## Checks

Run these through the machine queue, after the preview build and mount/build.mjs.

    bun test test/updater-collector.test.ts
    node preview/mount/check.mjs
    node preview/home/check.mjs
    node preview/updater/check.mjs
    NODE_PATH=../recap-stories/node_modules node preview/updater/verify.cjs

updater/check.mjs runs all three Workers in workerd with local KV and saved source pages. It
covers an empty namespace, a damaged record, a moved date, a new show with two seasons, a source
that fails and comes back, and a merged correction. At the end it runs `bun run update` and
`bun run check:live` against them, on a copy of the README.

    bun run check:live

compares the README on GitHub with the live website, title by title. Add README.md to check the
one in your folder.

## Release

Run from the repository root, with bun install done there and in preview/mount/account. Main goes
first, because the updater reads the corrections from there. The site works after every step, so
any of them can be the last one for the day. Until step 5 is done, the README and the release order
link to a Zodiac page that is not there yet.

A release takes nothing from 42022b0 any more. mount/wrangler.jsonc describes the live Worker, and
the EMAIL binding it does not have is a comment there. The live Worker has no secrets either, so
sign-in and the correction form stay off. mount/check.mjs and home/compare.mjs check that.

1. **Main and Netlify.** Push the branch to main. Netlify builds the title pages and the two order
   pages from it.

       git fetch origin && git merge-base --is-ancestor origin/main HEAD && echo "Nothing to merge"
       git push origin HEAD:main
       curl -sI https://raw.githubusercontent.com/ThatGuySam/marvelorder/main/src/json/release-corrections.json | head -1
       curl -s https://marvelorder.com/en/ghost-rider-1738010/ | grep -o "July 28, 2028"

   The second one answers after a few minutes, when the Netlify build is live. If it never does,
   the build failed and the old pages are still up. Fix that before going on.

2. **Record** the site as it is now, after Netlify is done.

       mkdir -p .artifacts
       node preview/home/compare.mjs save .artifacts/before.json

3. **Build, check and assemble** both Workers. This deploys nothing.

       sh preview/release.sh .artifacts/release

4. **Timeline**, while KV is still empty. No page may change. The check should name only main.js,
   ui.js, share.js, style.css and studio.css. If it names anything else, roll back as below.

       node_modules/.bin/wrangler deploy --config .artifacts/release/preview/mount/wrangler.jsonc
       node preview/home/compare.mjs check .artifacts/before.json

5. **Updater.** The extra schedule makes it run within minutes. A new schedule can take a quarter of
   an hour to start.

       node_modules/.bin/wrangler deploy --config .artifacts/release/preview/updater/wrangler.jsonc --triggers "*/10 * * * *"
       CLOUDFLARE_ACCOUNT_ID=8d4ef8fe891f53e5658d3fdd5a4c7630 node_modules/.bin/wrangler kv key list --remote --namespace-id ceeb4925e3cd4dc3b8671d6025942c89

   Once `releases:v1` is there, go back to the normal schedule. If it is not there after half an
   hour, read the log in the Cloudflare dashboard. The site stays as it was in the meantime.

       node_modules/.bin/wrangler deploy --config .artifacts/release/preview/updater/wrangler.jsonc

6. **Compare**, after six minutes. Only pages that list a changed title may be different, and the
   check names them. The README and the website have to agree now.

       node preview/home/compare.mjs check .artifacts/before.json
       bun run check:live

   If the second one finds differences, wait for the next updater run and try again. It says when
   the website last checked and which source fails.

7. **GitHub.** Start Update lists by hand once. Its summary should say "from marvelorder.com" and
   "agree on all", and it should not commit anything.

       gh workflow run update-lists.yml --repo ThatGuySam/marvelorder

A run of Update lists between steps 1 and 6 is harmless. It finds no data yet, reads Wikipedia
itself and at most remembers that in update-state.json.

When preview/site/data.json is rebuilt, preview/snapshot.json changes with it. Commit that file and
release the updater first. Release the timeline after the updater's next run. The other way round,
a title that just got its page would show twice until that run.

## Rollback

The website as it was before, in one command:

    CLOUDFLARE_ACCOUNT_ID=8d4ef8fe891f53e5658d3fdd5a4c7630 node_modules/.bin/wrangler rollback 37c4544a-2c61-4eae-b417-1dead82aa29d --name marvelorder-timeline --yes --message "Restore the timeline before release updates"

Only the data is wrong: delete the record. The timeline shows its packaged catalog within about six
minutes, and the next run starts over from the checked-in data.

    CLOUDFLARE_ACCOUNT_ID=8d4ef8fe891f53e5658d3fdd5a4c7630 node_modules/.bin/wrangler kv key delete --remote --namespace-id ceeb4925e3cd4dc3b8671d6025942c89 releases:v1

Stop the updater: remove its schedule under Workers & Pages, marvelorder-updater, Settings,
Triggers in the Cloudflare dashboard.

The title pages and the README: publish the previous build on Netlify's Deploys page. That is enough
while you fix something. To take main itself back, put the files of the last commit before this
release in a new commit. A revert stops with conflicts once Update lists has committed new data.

    git restore --source=2455423 --staged --worktree .
    git commit -m "Restore the site from before the release updates" && git push origin HEAD:main

Do this last. It also removes the source of both Workers and the corrections file the updater reads,
so roll the timeline back and stop the updater first. It undoes everything that came to main later,
too. The old Update lists then reads Wikipedia itself and the README stays up to date.

Rolling back the timeline alone is fine. `bun run update` then reads Wikipedia itself.
