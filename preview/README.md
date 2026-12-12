# Marvel Order timeline preview

From the repository root install the locked dependencies, then run the following through the machine queue.

```sh
bun preview/build.ts
bun preview/sky.ts
node_modules/.bin/astro build --root preview
node --test preview/sync/index.test.js
```

The first command snapshots the existing records, copies available artwork and packs the overview sheet. The second bakes the two dust textures for the moving sky. Serve preview/dist at the origin root for the static experience. The preview Worker adds the daily [catalog sync](sync/README.md) and renders updates into the same Astro shell. Regenerate assets before deploying from a clean checkout. Generated files stay out of Git.

The release eras begin in April 2008, April 2013, April 2016, January 2021, January 2023 and July 2025. All Marvel includes parallel continuities alongside the corresponding era. Mutant Saga is an editorial label. Undated projects have a separate Upcoming section. See editorial.ts for dated sources and exceptions.

Only deploy preview/wrangler.jsonc to the preview Worker. Preview responses request no indexing. Production would need the same routes and assets on the canonical domain before search engines can use them.

[Creator research](creator-notes.md) · [Verification log](PROGRESS.md)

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
