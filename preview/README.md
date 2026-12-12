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
