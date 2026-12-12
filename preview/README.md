# Marvel Order timeline preview

From the repo root, install locked dependencies with Bun and run `bun preview/build.ts` and `bun preview/sky.ts`. Serve preview/site. The first step caches the existing image URLs and snapshots homepage records, season labels and canonical links. The second bakes two procedural dust textures for independent movement on Canvas. Generated assets stay out of Git.

Progress for Dec 12 — Data and sky generators in place. Next verify artwork, rail gestures, overview and preview deployment. Production remains separate.

Canvas rail and layered star field implemented. Chrome desktop, portrait, landscape and overview reviewed. Retesting alpha-based fitting, gestures and edge fades before deploying only the named preview Worker. The release eras begin in April 2008, April 2013, April 2016, January 2021, January 2023 and July 2025. After 2027 and undated entries appear under Upcoming. The broader catalog includes non-MCU releases alongside the corresponding era.

Cloudflare deployed the isolated Worker on Dec 12, version d5a06e94-c071-4d98-9b4b-21a16f2264a6. Wrangler reported 193 uploaded assets. The snapshot includes 215 releases with 209 logo references, all present. Six records use text. Local Chromium exercised desktop, portrait, landscape, simulated swipe and pinch, phase selection, search and opening the canonical link in the details panel. The last spacing and pinch-settling adjustments passed syntax and corner checks. Next verify the live preview in mobile Safari.
