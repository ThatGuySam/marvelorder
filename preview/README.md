# Marvel Order timeline preview

From the repository root install the locked dependencies, then run the following through the machine queue.

```sh
bun preview/build.ts
bun preview/sky.ts
node_modules/.bin/astro build --root preview
node --test preview/sync/index.test.js
```

The first command snapshots the existing records, copies available artwork and packs the overview sheet. The second bakes the two dust textures for the moving sky. Serve preview/dist at the origin root for the static experience. The preview Worker adds the daily [catalog sync](sync/README.md) and renders updates into the same Astro shell. Regenerate assets before deploying from a clean checkout. Generated files stay out of Git.

The release eras begin in April 2008, April 2013, April 2016, January 2021, January 2023 and July 2025. All Marvel includes parallel continuities alongside the corresponding era. Mutant Saga is an editorial label. Undated projects have a separate Upcoming section. Hand-checked corrections, each with its source and the day it was checked, are in ../src/json/release-corrections.json.

Only deploy preview/wrangler.jsonc to the preview Worker. Preview responses request no indexing. Production would need the same routes and assets on the canonical domain before search engines can use them.

[Creator research](creator-notes.md) · [Verification log](PROGRESS.md)

### Release data

[How updates work](../README.md#how-updates-work) has the whole path, from Wikipedia to the
website, the README and Netlify. The rules for all of them are in ../src/helpers/node/updater.
The modules below never touch files, so they also run in a Worker.

- collect-source.ts fetches a source, parses it and accepts or refuses it. The
  caller passes the last good data and the saved state, and stores both after.
- resolve-releases.ts joins the accepted data, the corrections and our pages
  into one list. getUpcoming() picks what belongs in a list of upcoming titles.
  Projects without a name, rumors and dates only TMDB has are left out.
- timeline-catalog.ts puts that list on top of data.json. Titles that were out
  when the snapshot was taken stay as they are.
- release-id.ts names a release the same way everywhere, such as movie/1738010,
  tv/138503/season-2 or title/zodiac.
- release-record.ts describes and checks the record that the updater stores and the
  timeline serves.

Three more modules belong to the repository's side of it.

- release-feed.ts reads the data the website publishes and says when not to use it.
- stored-releases.ts keeps it in ../src/json/releases.json. The README's Upcoming list
  and the pages Netlify builds (../src/helpers/node/release-pages.ts) read that file.
- compare-upcoming.ts compares the README with the website for bun run check:live.

[The updater](updater/README.md) runs on Cloudflare four times a day. The live
timeline puts the result on top of data.json when it serves a page, so the site changes
without a build. snapshot.json says when data.json was made and which file it describes.
bun preview/build.ts writes both.

To correct a title, edit release-corrections.json. corrections.ts lists the
fields and says which side wins. In short, a correction fills gaps and beats the
one wrong date it names in replaces. When the source later gives another date or
a more exact one, the source wins and the run reports the correction as outdated.

### Motion previews

GET /motion?url=https%3A%2F%2Fyoutu.be%2FdzxFdtWmjto accepts YouTube URLs
matching catalog trailers. The preview Worker stores successful media in
its own CATALOG KV with no expiration. It buffers the whole asset before
writing and backs off failed upstream lookups for one day. Concurrent requests
share a lookup within a Worker isolate. KV propagation across regions can
allow additional cold lookups. Invalidate a saved result by removing its
motion-v1:VIDEO_ID key and replacing any corresponding prepared asset.

To seed a full-motion preview after building the catalog, run through mq2
from the repository root, then rebuild Astro and deploy the preview.

    node preview/clip.mjs https://youtu.be/dzxFdtWmjto

The seed step uses native yt-dlp, FFmpeg and ffprobe. It reads the midpoint
from catalog metadata and skips prepared clips. Generated clips in
preview/site/clips are ignored by Git. Warm each prepared clip through the
motion endpoint after deploy to persist it beyond the current asset bundle.
On a miss without a prepared MP4 the Worker extracts a YouTube storyboard
sheet. Photon WASM encodes six frames into an animated WebP. A missing sheet,
reduced motion or data saver leaves the still visible.

Some YouTube requests from Worker addresses return no storyboard. For a
backfill, save a remote Wrangler KV key list with prefix motion-v1: as
.artifacts/warmed.json. Run these sequentially through mq2.

    node preview/prepare-frames.mjs .artifacts/warmed.json
    node preview/encode-frames.mjs .artifacts/warmed.json

Refresh the key list before encoding. Use Wrangler kv bulk put with the
preview configuration and CATALOG binding for each newly reported upload
file. Do not glob old uploads. The encoder verifies the six frames before
upload. A cached source sheet is also supported for on-demand WASM conversion.
See Vumbnail docs/research/anim-worker/learnings.md for the yt-dlp isolate
limitations and the distinction between URL resolution and WASM encoding.

### Refresh full-motion coverage

After the catalog build, export the current preview KV inventory and inspect the plan.

    wrangler kv key list --remote --binding CATALOG --config preview/wrangler.jsonc --prefix motion-v1: > .artifacts/inventory.json
    node preview/backfill.mjs .artifacts/inventory.json

Run the second command through mq2 with `--apply` appended to generate the missing MP4s. The planner skips IDs already on disk or stored as MP4 in preview KV, including after a fresh checkout. A WebP remains available until the Worker serves a prepared MP4. The player and the HTML link both point to the original YouTube video. A reviewed trailer in media.json takes precedence over new automatic matches.

## Timeline studio

Use the share button on a phase to start with up to 24 titles. Filters narrow
the library. Check titles individually across phases or replace the selection
with the filtered results. Play or scrub the reveal before saving. PNG uses the
finished layout at 4K. MP4 uses the same renderer at 1080p and 30 fps, silent
H.264, and requires browser AVC encoding support in a secure context.

After building with local clips, run `node preview/verify-studio.cjs` from
the repository root with playwright-core available, Chromium at CHROMIUM_PATH
(default /usr/bin/chromium), Python 3 and port 8252 free. Pass a preview origin
to exercise the deployed Worker instead. Screenshots and downloads go to
.artifacts. Check the saved video with ffprobe and a full FFmpeg decode.
