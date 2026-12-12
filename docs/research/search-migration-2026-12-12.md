# Keep the existing routes when introducing the timeline

Do not replace the domain with the preview Worker as built. On December 12 the [production sitemap](https://marvelorder.com/sitemap-0.xml) had 476 URLs. Only / also appeared in the 226-page preview. The 475 others are 438 /en/ pages, 34 stories and three guides. This measures URL exposure, not indexed pages or traffic. No Search Console performance export was available for this assessment.

[Iron Man](https://marvelorder.com/en/iron-man-1726/), [Phase Three](https://marvelorder.com/stories/phase-three/) and the [MCU guide](https://marvelorder.com/marvel-cinematic-universe-movies-in-order/) returned 200 with self-referencing canonicals. The Worker only accepts its own routes and would return 404 for these pages. The new canvas has server-rendered HTML alongside it, but the detail text and links differ from live pages. The new phase pages include non-MCU releases, so they may serve a different search intent.

## Safe rollout

1. Export Search Console pages and queries for the last 90 days and prior period. Include pages with external links and traffic absent from the sitemap. Record existing traffic and conversions by URL. Preserve popular pages, internal links, media URLs and indexing directives.
2. First add a separately mounted timeline alongside the existing site. Keep /, /en/, /stories/, the three guides, existing APIs, robots.txt and sitemap-index.xml on their current origin. Namespace the timeline's root-relative links, assets and history before mounting. Keep the preview host noindex. Choose one indexable canonical per equivalent title and link from the existing pages.
3. Audit the full combined staging host for 200s, canonical destinations, content parity, rendered HTML links, structured data and real 404s. Test with JavaScript disabled too. Only move genuinely equivalent pages using single-hop permanent redirects. Keep series hubs where one old URL maps to several seasons. Do not redirect everything to the homepage.
4. Link a small pilot from existing content, measure performance, then consider changing the homepage separately. Monitor Search Console and server logs for lost clicks, indexing changes and 404s. Roll back routing on unexpected failures. Maintain permanent redirects for at least a year. See [Google's site move guide](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

## Reproduce the sitemap comparison

Save the live sitemap-0.xml locally. From the repo root after building the preview, run `node preview/audit-migration.mjs .artifacts/live-map > .artifacts/route-map.json`. A nonzero exit flags uncovered paths for review. Of the 475 missing paths, 177 had one possible match via an original listing link, 14 had multiple and 284 had none. The script does not approve redirects or test a combined origin.
