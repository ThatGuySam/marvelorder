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

## 21 December 2026. Only the homepage changes

This narrows the advice above. The timeline becomes the page at https://marvelorder.com/ and nothing else moves. Replacing the whole domain is still wrong for the reason given at the top.

- Every /en/, /stories/, guide, API, robots.txt and sitemap address stays on Netlify. The 475 addresses that would have returned 404 are untouched.
- No address is retired, so no redirects are needed. Google's advice on yearlong redirects is for moves that change addresses.
- The Search Console export in step 1 is needed only if marvelorder.com is missing from Search Console. Open it before the switch and look for clicks on /. If they are there, go ahead, because Search Console keeps [16 months of data](https://support.google.com/analytics/answer/10737381). If the site is missing, its history isn't being recorded. Google starts collecting [when someone adds the property](https://support.google.com/webmasters/answer/34592). Then either add it and wait a few days, or accept having no before and after comparison. The domain has a google-site-verification DNS record, which doesn't show which Google product it was for.
- /timeline/ keeps returning 200 because outreach links use it. Its canonical is now /, and it has left /timeline/sitemap.xml. sitemap-0.xml already lists /.
- The old homepage linked 202 /en/ pages, 17 stories and three guides. The new one links 201, 17 and three in its HTML, and readers reach the same list from the Full list button. The missing one is an untitled Deadpool and X-Men project, which preview/policy.js keeps off the timeline until it is announced. Its page stays up and in the sitemap.
- The timeline used to swap its address to /timeline/phase-six/ and its title to Phase Six as soon as it loaded. It now leaves both alone until the visitor reaches another era, so / is not listed or counted as Phase Six.
- Google Analytics is live on the site, but it never measured /. Property G-D07GXH7YVR is active on all 428 title pages and on none of the other 48 sitemap pages. The old homepage's own tag is for another property and sits inside an HTML comment. The new homepage carries G-D07GXH7YVR, so homepage visits start appearing there with this release, first at /timeline/ and then at /. There is no earlier homepage figure in Google Analytics to compare them with.
- That property counts a page view on every address change, and the timeline changes its address in every era. The homepage sends one view per visit instead. Other timeline pages, embedded timelines and the planner have no Google tag. Cloudflare Web Analytics covers all of them.

Expect rankings for / to move for a few weeks, because the address now has different content. Google says this about [any significant change](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) and suggests a time of lower traffic for a move. Avengers: Doomsday opened on December 18, so interest may be high right now. There are no traffic figures here to measure that. Against waiting, the old homepage has little text and much of its title artwork fails to load. See "Timeline as the homepage" in preview/PROGRESS.md for how it is served, checked and reversed.
