# Timeline revision · Dec 12

For the current Battleworld viewer, see [the firebird and shockwaves](#dec-25--smaller-ignitions-and-a-rising-firebird), [one shell, three finishes](#dec-25--one-shell-three-finishes) and the [visual review](../docs/research/battleworld-v2.md#resume-the-lighting-review).

## Battleworld handoff · December 15, 2026

The [reference-only Battleworld](https://marvelorder.com/battleworld/) is live
from `e8c33d0`. The public explorer shows 39 locations with visual references.
The phone-size Chromium smoke test opened [Bar Sinister](https://marvelorder.com/battleworld/#sinister)
and [King James’ England](https://marvelorder.com/battleworld/#1602), checked
their source timestamps, and confirmed that the excluded Doombase link
returns to orbit. Physical iPhone testing remains open.

- [Visual audit and sources](../docs/research/battleworld-1984.md) explains the
  location decisions and exclusions.
- [Reference manifest](battle/references.js) controls which locations appear.
- [Crystal optics](battle/optics.js) implements the Bar Sinister refraction.
- [Battleworld Worker](battle/wrangler.jsonc) defines the scoped release routes.
  See the December 15 release log below for the deployed version and checks.

On the next pass, test pinch, interrupted descent and crystal framing on a
physical iPhone. Keep additional stops hidden until their visual evidence is
recorded in the manifest.

Starting from 7a2304e on preview/stellar-rail. Separate work on scheduled sync, motion and creator exports. Coordinator owns catalog enrichment, Astro, panels, integration and verification. Keep production untouched.

Before deployment, verify catalog survival during failed updates, named routes and reloads, default placement, touch and zoom recovery, overview frame times, detail navigation, search and watermarked downloads. Review final candidate independently. Provision only a dedicated preview KV for scheduled release observations.

Provisioned the preview-only KV namespace. Astro phase, title and catalog endpoints plus mobile sheets and editorial release notes added. Firefox baseline at 1486 × 952 on this shared machine had 10 and 11 callbacks in 1.2 s on opening overview. Next integrate the scheduled Worker and repeat browser verification.

Sol through Codex handled sync, rail motion and creator research/exports in three scoped jobs. Integrated a packed logo sheet, preview Worker and daily cron. Captured public source test found 42 films and 34 series. Two simulated days preserved all 217 entries. Nine sync tests passed including simulated AI repair. Discovery covers MCU films and series premieres only.

Local Firefox overview at 1486 × 952 with the packed sheet delivered 49 then 56 callbacks over 1.2 s (one then zero gaps over 50 ms). Chromium exercised phase reload, search, detail reload, portrait, zoom, reset and both downloads. WebKit could not start due to missing libicudata.so.74. A real iPhone check remains open.

Pending independent acceptance, deploy the reviewed preview only with the scheduled trigger, AI and dedicated KV bindings. Then check HTML, live catalog, phase reloads, a title and both exports.

The local workerd scheduled invocation caught an unsupported redirect option. Switched to manual handling with rejection of non-success responses. q8831 passed HTML, sitemap, JSON, matching asset bytes and real-source scheduled refresh in local workerd, publishing the first observation to local test storage. q8832 passed all ten tests including the new redirect check. Repeat independent review before deploying.

Cloudflare deployed b83117603478476448d7c77723d93135db111f1e as version 906fe0c2-2230-45e6-9a62-0d2d65bac637 to the existing preview Worker only (q8838). Daily trigger 09:17 UTC, KV and Workers AI bound. Live home, Phase Three, Mutant Saga, Doomsday, Blade, JSON and sitemap returned 200 with preview noindex. Sampled scripts, CSS, sheet and Doomsday artwork matched local bytes. All 227 local HTML pages passed heading, canonical and sitemap checks. All 211 logo references resolved. Six records use text.

Roles were coordinator-selected. Three Sol jobs on Codex handled source review and sync, motion, and press/channel research with exports. Astra on Codex reviewed the actual reference and renders (q8833), Sonnet 4.6 on Claude reviewed the Worker fix (q8834). Both accepted b831176. Firefox q8835 also passed phase, search, sheet and overview navigation. The local scheduled test exercised public sources. The first hosted cron and live AI repair have not been observed. Production is unchanged.

Live Chromium q8839 passed All Marvel landing on Doomsday, 125% back to 100%, Phase Three reload, search, title reload, mobile overview and archived Blade. A horizontal touch drag left scrollX, scrollY and viewport scale unchanged. Pinch reached 125%, reversed to 50% and reset to 100%. Both downloads completed. PNG measures 3840 × 2160. The portrait H.264 clip measures 1080 × 1920 and runs 5.72 seconds.

## Detached title browser

The March 2010 record is Stark Expo Shorts. Both source markdown files contained the identical cropped poster URL. Double Agent shared its parent series artwork too. Suppress cross-title reuse while preserving seasons. Exclude speculative untitled entries from baseline, scheduled imports and cached reads. Recheck the desktop and mobile title sheet before updating only the existing preview.

Media import reads public TMDB title logo and video pages by matching media type and ID. Run node preview/discover.mjs after snapshot generation, then rebuild the snapshot and Astro assets. Supplying a directory of captures named movie_7220_videos or tv_69088_images_logos skips network access. The daily Worker rotates through six known IDs at a time, requiring repeat observations before serving new transparent artwork. Catalog entries without TMDB IDs still need a match before artwork can be discovered.

Detached title browser ready for preview deployment. The snapshot has 216
titles with 207 backdrops, 152 YouTube selections and 107 Prime Video links.
All 13 tests passed with captured sources, plus 226 static pages and 211 logo
references. Local scheduled refresh published with 42 film and 34 series
observations. Chromium checked adjacent navigation, still fallback, phone
layout, reduced motion and a simulated midpoint player. The real embed loaded
but playback was unconfirmed. Deploy only the stellar preview, then check its
catalog, assets and title navigation.

Cloudflare preview version f4e5d27e-dfbb-4892-8bc9-758553669504 deployed
from 49e256f. Daily schedule confirmed. Live HTTP and Chromium checks passed,
including the old X-Men redirect, a separate typed Stark Expo Shorts, no
untitled listings, matching UI bundles and detached sheet navigation. Verify
autoplay on physical iOS and check the first hosted two-day art cycle later.
Production remains unchanged.

## Rail spotlight and motion thumbnails
The V2 transparent-source pass now pins reviewed Morbius and Guardians Vol. 3
PNGs. Their 8 score is above automatic candidate scores. Vumbnail's actual
renderer is a container with native binaries. Use its buffered cache pattern
with the preview KV. Prepare MP4s separately and use a Worker storyboard on
cold misses. Next verify the rail selection and live cache.

The detached sheet now uses the original rail. Local Chromium passed selection,
adjacent navigation, closing, reduced motion, MP4 playback and storyboard
fallback. All 15 tests passed. Deploy the existing preview only, then exercise
the 22 prepared clips and a cold storyboard on the deployed Worker.

Preview ea131fee-068c-4f19-801a-95dfa3acd279 served all 22 MP4s. Verified
the exact bytes over HTTP and all 22 remote KV entries without expiry. The
hosted cold Iron Man lookup returned 404 even though local workerd succeeded.
Prepare missing sheets separately and exercise the Photon WASM encoder on
one cached Iron Man sheet before populating the remaining animated WebPs.
Only populate motion-v1 keys absent from this preview. Leave production alone.

The single Iron Man sheet was uploaded. Local workerd generated a six-frame
animated WebP and Chromium rendered it. All 16 tests, 226 pages and 211
logo references passed. Deploy the Photon-enabled preview and verify the
same conversion on Cloudflare. Backfill missing motion entries afterward.

Version 5da94e29-3a14-4630-bca1-46f55c7fc918 converted Iron Man in hosted
WASM to a 320 by 180 animated WebP. Chromium confirmed playback and navigation.
The backfill exceeded the initial width ceiling on wide trailers. Raising it
to 640 yielded 123 validated six-frame files. Populate those missing keys
with four preview-only bulk writes. Remove unavailable trailer links and
prefer a general audience trailer for Deadpool before the final build.

All four bulk writes succeeded, giving 124 WebPs including Iron Man.
The final build has 24 clips including Deadpool and X-Men Apocalypse.
Four unavailable links were removed. All 16 tests passed, with 148 trailers
across 216 titles. Deploy to preview only, warm the clips and verify KV.

Preview version 3c3b71e1-8974-4d29-86a2-f864633115d0 passed hosted Chromium
playback, navigation, dismissal and mobile reduced-motion checks. All 24 MP4s
matched local bytes. Remote KV contained all 148 catalog trailer IDs, 124
animated WebPs and 24 MP4s with no expiry. No production change. New URLs
can still require offline preparation if YouTube declines Worker requests.

## Trailer expansion and migration review

The sitemap comparison in docs/research/search-migration-2026-12-12.md
blocks a direct replacement of production. Preview only. The entire preview
image now links to the original YouTube video, with a separate text action
and a server-rendered link. Reviewed matches survive rediscovery. The motion
and catalog tests and the corner checks passed. Next verify the local clip
backfill, add available new trailers and test on the preview.

A new dry-run planner skips prepared local clips and remote MP4s. First
backfill pass confirmed 84 valid local clips including 60 newly produced.
Discovery identified 28 further candidates to check for playable media.

Added 28 researched YouTube entries across the 68 open slots, including
25 season matches. Three use Japanese trailers (Agent Carter season 2,
Agents of S.H.I.E.L.D. seasons 3 and 4). Confirmed 176 distinct HTML
watch links, 226 canonical pages and 211 artwork references in build q8992.
Keep still art for the remaining 40 until a matching source is verified.

q8990 produced 22 MP4s from the 28 new links. q8995 encoded six verified
animated WebPs for the rest. Write only those six new keys to preview KV,
then rebuild and deploy the expanded preview. Further MP4s can replace
WebPs through the same endpoint. No production change.

The six preview-only WebPs were saved. Worker 30bbee8a-7f45-4dd2-8833-87ccd5be41c9
passed Chromium checks for linked images, the separate YouTube action, paging,
dismissal and mobile reduced motion. All 176 live endpoints passed. 106 MP4
responses matched local files byte for byte and 70 WebPs contained animation
frames. KV confirmed every key without expiry. A paced conversion job is
checking further upgrades. Current coverage survives failures.

q8999 validated 11 additional MP4 upgrades and stopped after repeated encoder failures. Rebuild and deploy the preview only with 117 clips, then verify all 176 responses and cache metadata.

Preview 61b7ce1c-03d5-4a64-a7fa-cc6b624cd303 passed 16 tests and the
static link audit. Chromium passed playback and navigation. All 176 hosted
responses passed verification, with 117 matching MP4s and 59 animated
WebPs. All 176 KV entries have no expiry. The remaining 40 titles use
still or logo fallbacks. No production switch or outreach. Next, preserve
the existing routes using the plan in ../docs/research/search-migration-2026-12-12.md
and check market-specific dates before offering any graphic.

## Timeline Studio preview deployment

Code and visual reviews accepted b928f25e03c88622e46fcc8f59d8d4e3d429c9de.
The candidate is on preview/stellar-rail. Local checks passed for the build,
16 tests, desktop and phone layouts, 4K PNG and both H.264 orientations.
Next, rebuild and verify before deploying only to marvelorder-stellar-preview.
Check noindex, studio exports, title links and all 176 motion responses live.

The preview deployment completed in q9152 after 16 tests and checks of
226 pages, 211 logos and 176 trailer links passed. Production was unchanged.
Live browser, noindex and media checks remain unverified. Resume with the
existing deployment from q9152 without redeploying.

## Isolated timeline mount

q9152 deployed preview version 29cab36c-27a5-4d81-b6af-96cfd0fb783f.
The production zone had no Worker routes. Both timeline paths were checked
before launch. Production is unchanged. Hosted preview verification remains
open. q9174 packaged the reviewed snapshot and q9177 passed 226 route
checks and the corner scan. Browser checks and independent reviews are next.

Run node preview/mount/build.mjs once with a clean preview/mount/dist and
the reviewed preview/dist present, then node preview/mount/check.mjs.
The package freezes that catalog, links and artwork. Only motion uses the
existing preview service. Title pages are noindex to protect existing listings.
Deploy only preview/mount/wrangler.jsonc after approval. Verify the two
patterns and compare production with the baseline. To roll back, remove
only those two newly created route IDs after verifying their script and
patterns, then repeat the baseline probes. Leave DNS and Netlify untouched.

Sonnet q9183 and Astra q9188 independently accepted the mount at
e62ef4a20a813cc85de5369169baa6761bbae337. q9176 passed local workerd
Chromium with preview MP4 fixtures, including six renders at 1486 × 952
and 390 × 844. q9199 confirmed 3840 × 2160 PNG and 180 H.264 frames at
1920 × 1080. q9191 passed phase and title reloads, dismissal, request
isolation and the JavaScript-disabled directory. q9192 passed Wrangler
dry run with ASSETS and MEDIA. No production changes.

The existing slashless 302 comes from the 404 sitemap substring lookup.
The slash path returned 404. Check query strings separately on the exact
route because they may still reach Netlify. Never widen the wildcard.
A content filter interrupted hosted preview verification. The remote
Studio and link checks, noindex and all 176 motion responses remain
unverified. Keep the launch on hold until those pass. See the local
.artifacts/mount-status.md for the frozen package manifest and baseline.

## December 12 • isolated launch attempt

Both reviewers accepted the frozen package and all 436 hashes still match. Use the requested isolated /timeline/ mount for remote verification since the separate preview check could not run. Check production paths against the baseline, then Studio, links, noindex and media. Roll back the isolated routes if the mount breaks existing pages.

Cloudflare deployed version 4505d676-7dab-44f2-a8bd-430a557bd1fd on both requested routes. Live checks pending.

Live verification passed. Eight non-mount paths matched status, redirect,
body hash and canonical baseline. Venom returned noindex. Studio exported
4K PNG and 1080p MP4. Five title checks passed and all 176 media URLs
returned successfully (165 MP4, 11 animated WebP).

A separate data revision uses distributor dates for The New Mutants,
Holiday Special and VisionQuest. Keep existing regional differences for
review. Check this revision against the original snapshot before rollout.

Data-only rollout started after exact three-record diff, source checks, sort inspection and 226 route checks. No visual code, configuration, media or unrelated assets changed.

Version d807553d-945c-426b-b633-9d02e4782937 deployed. The public data
matched the corrected catalog byte for byte and each of the three title
pages returned its corrected date. Use /timeline/ with the trailing slash
for campaign links. Query strings on /timeline without that slash reach
the old origin redirect. Keep the route boundary narrow.

The December 12 catalog audit records remaining regional and evidence
gaps. See docs/research for the search priorities, outreach sources and
storage comparison. The mount is a snapshot. Rebuild for future updates.

## December 13 • startup, scroll experiment and guides

The phone recording shows the server-rendered index during startup.
A head script now defers display until the first draw, with a four-second
fallback and immediate recovery on a failed module request. The original
index and links are in HTML with JS disabled. Settings still opens it.

Compare /timeline/phase-six/ with /timeline/phase-six/?scroll=native.
The existing fixed canvas already uses document scroll. The experiment
hands portrait panning to the browser, drops synthetic touch momentum,
scales travel at settled zoom and avoids scroll writes during toolbar
resizes. Search and phase navigation preserve the flag. Test a slow drag,
abrupt stop, fling, pinch, rotate, and sheet dismissal on physical iOS
before considering a default change. Canvas repaint still needs the main
thread. No physical iOS latency or ranking measurement is claimed.

The three static guides are linked in the catalog menu and HTML index
and included at /timeline/sitemap.xml. The film-only first-time checklist
links to the older MCU catalog. Refresh the dated guides at release time.
Run preview/verify-scroll.cjs with Playwright on NODE_PATH and the mounted
base URL as the argument. Route checks, mobile touch emulation, JS-off,
delayed data, module failure, desktop wheel in both axes and corners passed.
The independent code review accepted the source. The next deployment
targets only marvelorder-timeline on the existing two route patterns.
Previous version d807553d-945c-426b-b633-9d02e4782937.

Final visual review passed on phone and desktop. Deploying the accepted build now.

Cloudflare deployed version 4d700604-043d-4f83-a5ea-bb4ef6141705 to the existing timeline routes. Live checks passed for both Phase Six modes, three guide canonicals and indexing headers, sitemap, matching catalog and scroll/startup assets. Real iPhone feel still needs comparison.

## December 13 · Native portrait momentum
Candidate 2ec0eb5a (SHA-256 manifest of preview/site/main.js, preview/site/style.css and preview/bench-scroll.cjs) on 37f04ea. Only fast portrait scroll with ?scroll=native uses the small atlas, pauses sky/blur and uses CSS resolution until 110 ms past the last fast sample. Normal scrolling and zoom use full detail. No live changes yet.

Local software Chromium, DPR 3 and 4x CPU throttle, 3.6 s synthetic scroll out and back on Phase Six. At 390×844 the original gave 10.3 fps, atlas 14.9, pausing sky and blur with fewer DOM writes 42.9, then reduced backing resolution and no rail shadow 47.0 (paired baseline 10.2). Held-out 430×932 and longer travel gave 44.8 vs 8.7. These are rAF samples, not presented frames or physical Safari results. Run node preview/bench-scroll.cjs http://127.0.0.1:8271/timeline with Playwright on NODE_PATH on each build. Add --wide to repeat the second case. Device follow-up should check fast reversal, braking and toolbar resize.

Review found a temporary catalog background on narrow phones. Removed the color override (manifest 41a05521). Rebuilt and measured 46.2 rAF/s with a 33.4 ms p95 at 390×844. The local instrumented comparison (.artifacts/fps/bench.cjs) uses the same distance/time curve plus draw counters and local JS routing. The committed benchmark omits that instrumentation. Earlier curl connection errors were the local startup readiness retries. Re-review pending.

Both reviewers accepted 41a05521. Repeat benchmark 46.5, touch, restore, history, fallback and mount checks passed. In-flight capture shifted, so confirm on iOS. Updating only existing marvelorder-timeline from 4d700604-043d-4f83-a5ea-bb4ef6141705.

Deployed 20d7f4ae-6d83-4ea6-870c-c7e47fbe3519. Only main.js and style.css uploaded. Public bytes match and Phase Six canonical passes with and without the flag.

## December 13 · iPhone scroll latency and browser chrome
The previous build resized both canvases on six simulated toolbar changes. The new portrait ?scroll=native path uses a large viewport height for the fixed canvases and a dynamic viewport spacer. Logos, dates and connectors now scroll in the document. The phase stays fixed. Only nearby art upgrades after settling. Normal mode, overview and landscape still use canvas. Removing the native touchstart cancellation lets one-finger panning start without consulting that handler.

Run preview/verify-native.cjs against the local mount using the same setup as preview/bench-scroll.cjs. It checks movement within the same task, toolbar heights, tap selection, zoom, overview and rotation. Test on physical Safari for actual input-to-display latency. Local Rust wasm32 visibility kernel (216 rows, 100,000 passes, matching checksum 90582352) took 0.000257 ms per pass vs JS 0.000262 ms warm. No runtime change justified. Browser comparison and review pending before rollout.

Fable recommended the document rail over a large overscan canvas. Integrated passive pointer handlers, canvas-only live pinch with a single row rebuild at settle, one new high-resolution raster per frame nearest first, and adjacent-row hit testing. Existing CSS supplies pan-y and full container size. The test now checks the Ironheart tap and sprite dimensions and restores the native innerHeight descriptor before rotating. The earlier failed rotation was caused by deleting the mocked window property.

Initial paired run with DPR 3 and 4× throttle on software Chromium, 390×844 then 430×932, improved 48.7 to 55.9 and 46.5 to 53.6 rAF/s against 3880958. Rail drawImage calls fell from 1289 and 1228 to zero. No consistent p95 gain. The fixed sky pauses during scroll and resumes after 110 ms of rest. Older browsers without large viewport units may still resize the canvases.

Final q9775 passed mounted checks, touch, toolbar, rotation, history and JS-off fallback. Standalone 57 rAF/s. Final paired averages 50.9 → 58.1 and 51.2 → 55.3, rail image draws 1348 and 1350 → 0. p95 unchanged at 16.8 ms for 390 and worse from 16.8 to 33.3 ms for 430. Deploying the existing /timeline Worker from version 20d7f4ae-6d83-4ea6-870c-c7e47fbe3519 with native scrolling still opt-in.

Deployed 4142f46c-96dd-4b94-9d83-3d8203bb713d. Public main.js and style.css match the tested files byte for byte. Both Phase Six URLs, three guides, sitemap and catalog passed live checks. Physical Safari fast reversals and pinch remain unmeasured.

## December 13 · Missing releases on iPhone
The screenshot showed the fixed Upcoming rail without any scrolling content. At 393×852 the release layer ended at y = −29,536 while the last logo ended at 448. Chromium painted the overflow anyway. The layer now fills the body spacer and ends at 852. Run node preview/verify-logos.cjs http://127.0.0.1:8271/timeline with Playwright on NODE_PATH to check both layer bounds and visible logo pixels on cold entry and reload. The bounds assertion failed before the change and both checks passed after it.

Added a handoff check for an undersized or unpositioned layer. The canvas keeps drawing if the layout is invalid. A deliberately clipped stylesheet passed the fallback screenshot test. Desktop WebKitGTK under a headless display with timer-driven frames showed artwork with both layouts, so the exact physical iPhone symptom remains unconfirmed.

q9815 passed the 229 mount checks, logo tests, gestures, toolbar, rotation and route history. Deploying only the existing /timeline Worker from 4142f46c-96dd-4b94-9d83-3d8203bb713d.

Deployed afad1513-a263-408d-a222-f7b44f1291f0. Live script and stylesheet matched. q9823 passed on the public Upcoming URL for cold load, reload and forced clipping.

## December 13 · Thumb controls and shared Seen list
Mobile title sheets keep Previous, Next and Close below the scrolling article. Desktop keeps the top controls. Title details and the catalog menu open the Seen list. The timeline reads and writes the original site's localForage seen-<listing ID> booleans in place. Seasons share one entry. Run preview/verify-seen.cjs with the mounted base URL and Playwright on NODE_PATH. q9871 passed 229 mount checks, navigation, shared history, reload, series, logo and toolbar checks. Next deploy only the existing /timeline Worker from afad1513-a263-408d-a222-f7b44f1291f0 and repeat the checks on the public URL.

Deployed 133ebe0d-c369-43a3-bb9a-b0630d4f604a. All three changed assets matched the tested build. The public phase, guide and catalog checks passed. q9874 passed navigation and shared storage on the live domain with an isolated Chromium profile. Physical iPhone testing remains unverified.

## December 13 · Native scroll by default
Standard timeline URLs use native scrolling and keep clean paths. Existing ?scroll=native links still work. For comparison use ?scroll=legacy. The logo, toolbar, Seen and benchmark scripts now exercise ordinary URLs. The gesture suite covers all three modes and checks the URL after navigation. q9877 passed the 229 mount checks and measured 58.6 fps in Chromium. Roll out only the existing /timeline Worker from 133ebe0d-c369-43a3-bb9a-b0630d4f604a after the gesture and route checks pass.

Deployed 69c4efc6-2da5-41ac-bf6e-a7bffc166212. Public ui.js matched the tested build. q9884 passed default native, explicit native, legacy, toolbar and logo checks. The local isolation check flagged Cloudflare /cdn-cgi/rum requests. q9890 passed desktop navigation and asset isolation with that one production analytics path allowed. Physical iPhone performance was not measured.

## December 13 · Rewatch guides and source-backed corrections
q10019 passed all 231 mounted pages and the mobile, desktop, guide, issue URL and scroll checks. Deploy the two guides, menu and public GitHub suggestion links to /timeline only from 69c4efc6-2da5-41ac-bf6e-a7bffc166212. Confirm both live canonicals and sitemap entries. See docs/research/rewatches-and-contributions-2026-12-13.md.

Deployed d806dedf-3ccb-4b6b-aac2-6582dd3a91ff. Confirmed both public pages, canonicals, sitemap entries, issue links and matching assets. q10025 passed the five-guide mobile checks and all three scroll modes on the public domain.

## December 13 · Personal watchlists and creator timelines
The new planner shares the original Seen store. A separate local list feeds the studio in groups of up to 24. Run bun install --frozen-lockfile --ignore-scripts in preview/mount/account before building. Plan to create dedicated empty D1 databases marvelorder-watchlists and marvelorder-corrections, apply their initial schemas and bind to the timeline Worker. Never use personal credentials for public submissions. Both cloud features stay disabled without service credentials.

q10194 created both dedicated databases. Initializing them once with account/0001.sql and corrections.sql. Local q10181 passed 233 mounted paths. q10193 passed all three tailored studio links, planner, six guides, scroll and shared Seen. q10172 verified a reordered 1080p H.264 MP4 in Chromium. q10185 and q10163 tested accounts and corrections with simulated service calls. No public intake until the required service credentials are provisioned.

q10196 successfully applied both schemas. Deploy the tested /timeline mount only, from d806dedf-3ccb-4b6b-aac2-6582dd3a91ff. Confirm no account or submission controls without service bindings, then verify the three shared links and planner in a fresh profile. No messages or notifications are part of the release.

Deployed 97f13edf-598e-4acb-9767-0e795e389b9a. q10200 passed the public planner, custom studio URLs, six guides, sitemap, fallback, three scroll modes and feature gates. The two databases are initialized. Better Auth and correction intake remain disabled pending the service credentials listed in the setup docs. Agent review is a documented manual handoff.

## Watch plan rail, calendars and creator pages
Apply preview/mount/calendar.sql to the timeline ACCOUNT_DB. This adds isolated, revocable feed data and rate counters. No account reads or user data migration. Keep email sign-in off until sender setup.

q10215 applied the calendar schema. Verify the slider endpoints, Seen, calendar downloads and the three ten-title watchlists before updating the /timeline mount from 97f13edf-598e-4acb-9767-0e795e389b9a. After release create one synthetic single-film feed, update the time, revoke it and confirm 404. No outreach sends.

Deployed 42022b0 as 5dc93f1a-3d38-4788-8568-89cc54dc9c85. q10240 passed 233 mounted pages, share and feed checks. q10243 verified planner, guides, scroll modes and Seen. q10244 and q10246 checked creator editing, schedule persistence, calendar controls and DST in mobile Chromium. q10252 passed live planner, download, three watchlists, old links, sitemap and scroll modes. Calendar publishing is explicit and managed from the publishing browser. Email sign-in still needs the sender and secrets described in mount/account/README.md.
q10253 verified the production feed with one synthetic film, confirmed the new start time after updating, deleted the feed and confirmed 404.

## Cloudflare transactional mail
Sign-in codes and live correction notices use the native EMAIL binding restricted to hello@notify.marvelorder.com. No sending domains were configured for MarvelOrder at the time of the check. Before enabling public sign-in, onboard the sending subdomain, verify DNS, confirm Workers Paid for arbitrary recipients and follow mount/account/README.md. No customer email or DNS change is part of this code update.
q10282 passed account sync, single correction notice and Wrangler dry run using simulated email delivery. Production remains unchanged.

## Battleworld atlas

Preparing an isolated noindex prototype for the previously unused /battleworld/
route on marvelorder.com. Only the marvelorder-battleworld Worker owns these
two route patterns. No catalog, account or timeline deployment. Source notes
in docs/research/battleworld-1984.md. The Three.js globe leads to six original
scenes with optional lazy Babylon.js and PlayCanvas surface comparisons.
Run npm ci --prefix preview/battle, node preview/battle/build.mjs and
NODE_PATH="$PWD/../recap-stories/node_modules" node preview/battle/verify.cjs
through the machine queue with .artifacts/battle present. Chromium software
rendering covered desktop and phone dimensions, all sites and all renderers
on Doombase. Physical phone performance remains to be checked.

Released f942b09 as marvelorder-battleworld e6c8ef49-5060-41ab-9071-34416dfd9a74.
Browser check q10735 passed. Live /battleworld redirects to /battleworld/
with 308. HTML, JS, CSS, both optional engine bundles and /timeline/ returned
200. Share a site with #doombase, #herobase, #magneto, #village, #denver or
#tower. Next check touch and GPU cost on an actual phone before promoting.

## Publisher links and Battleworld expansion

q10844 and q10872 passed the share and 233 mount checks. Prepare a scoped
/timeline release from 5dc93f1a-3d38-4788-8568-89cc54dc9c85. Use the Worker
and configuration from deployed 42022b0 with the rebuilt assets and routes
to keep the separate email work out of this release. Verify ?scope=mcu,
#studio, the planner and publisher iframes via preview/verify-interactives.cjs.
No outreach is part of the deploy.

q10883 was cancelled before execution. The legacy studio flag includes
War Zone, promotional releases and standalone animated series. Keep that
broader filter and add an editorial MCU-only collection. Check search and
reload on the shared URL. The selected MCU set still includes MCU specials,
One-Shots and multiverse entries. Recheck the deployed Worker snapshot and
fresh asset bundle before deploying /timeline.

Three.js is now the only active atlas renderer. q10871 and q10878 tested
the formation, 50 sites and a 550ms stall during flight. The follow-up
q10887 covers 53 sites with two more Manhattan stops and Earth-311.
If checks pass, update only marvelorder-battleworld from
e6c8ef49-5060-41ab-9071-34416dfd9a74. Use Field notes to copy an iframe
or replay the intro in orbit. See docs/research/battleworld-1984.md.

q10887 passed all 53 sites and recorded 43 flight frames despite the simulated
stall. q10899 passed both 233-page checks and link tests. q10904 passed
the MCU reload and search, Studio, planner and both cross-origin iframe
checks with local assets. Release the revised /timeline assets on the
42022b0 backend described above. Then run preview/verify-interactives.cjs
without --local against both live routes.

q10910 deployed atlas fa068a9 as 32a68a3c-6208-4759-a3b3-87bf369be71c.
The public JS SHA-256 matches the tested bundle. Embed HTML includes the
copy control. iPhone timing and touch remain unmeasured.

q10941 deployed the five changed timeline assets from 3073f04 on the
existing backend as b8a44d4f-b7b9-4ecc-ba17-95c115383a2d. q10942 passed
live scope, search, reload, planner, seven-title selection, iframe replay,
copy code and full links in a simulated third-party page. No mail sent.

### Battleworld surface and gesture pass

The atlas now blends the globe with the nearest modeled landing scene under
a pinch. Reversing the gesture retraces the altitude range. It uses discrete
sites rather than a fully tiled planetary surface. Compare the 390 × 800
captures for Manhattan, Technopolis, Bar Sinister, Utopolis and New Mars.
Run preview/battle/verify.cjs after building, then check timing and foreground
coverage on iOS hardware. Automated browser check q11014 queued.

Tulsa's viewer caps the longer dimension and pixel ratio on small screens.
Here we use a 1080 pixel mobile long edge, one static shadow map, instanced
facades and one reusable noise tile. Check shader errors and flight frames
again whenever the Three.js version changes.

Other orbit ideas worth testing are an eclipse that lights the coastlines,
a fragmented moon grazing the horizon, magnetic filaments blooming into a
lattice, and a seam pulling loose shards inward before sealing behind them.

q11014 passed 53 sites, pinch in and out, and 42 frames of the interrupted
tap flight. The second pass (q11020) narrows the foreground fade outside
the tallest skylines, textures the lava and walls, staggers the weather and
tests a closer turn in Technopolis.

q11020 passed all 53 selections, pinch round trip, embed navigation, and
44 sampled frames during the interrupted flight. Corners had no fixable
errors. Release target is the existing marvelorder-battleworld Worker only,
from 32a68a3c-6208-4759-a3b3-87bf369be71c to commit 6990355.

q11031 released 6990355 as cfa630f2-6421-490f-846f-a3fc69507a94.
The public HTML and JS hashes match dist. Only the atlas Worker changed.
Manual pinch is tested with Chromium touch input. Real iOS performance,
Safari GPU behavior and exhaustive obstruction checks remain unverified.

### Orbital scale

q11085 passed the planet timing and geometry test plus phone-size orbit and
surface rendering. The plume, wake and pressure ring share a 0.1 scale.
The wave clock runs at one fifth speed independently of the initial burst.
Lightning retains its reach with two generations of offshoots. The next
check is a centered view of each effect before updating the atlas Worker.

q11089 confirmed the flash, wave and storm in centered close-ups. Update only
marvelorder-battleworld from cfa630f2-6421-490f-846f-a3fc69507a94 to 1d30fa5.

q11093 deployed d8cf2fc1-f76f-43a1-8b8e-162bbdf4d8a7. Public main.js matches the tested file byte for byte.

### Orbit effects inventory

- Implemented previously and retained here — eruptions with sparks and a
  pressure front, chained blasts, branching lightning, violet implosions
  and blue energy columns. Surface views have distant storms, beams and
  explosions. Orbital disturbances can brighten seams and push clouds aside.
- This pass — nine staggered event slots instead of three. A separate red
  optic burst chooses a fresh origin and direction every six to ten seconds.
  A low shot opens a temporary channel in the clouds along its trajectory.
  A skyward shot leaves the clouds alone.
- Proposed by the council, still unbuilt — an eclipse lighting up coastal
  waters, a fragmented moon crossing the horizon, auroral filaments forming
  a magnetic lattice, and a rift drawing in fragments before closing.

Run node --test preview/battle/planet.test.mjs to check scale, timing,
event count, pause and the directional cloud wake.

q11103 passed three regression tests and phone-size browser checks. Captures
show a low red beam and its wake after the flash. Updating the atlas Worker
only from d8cf2fc1-f76f-43a1-8b8e-162bbdf4d8a7 to 90623ec.

q11107 released a3882f7e-d5e4-4528-bde6-42f2f448bd33. Public main.js
matched the tested build byte for byte.

### Battleworld panel study

Two 1984 destinations bring the atlas to 55. Rebuilt the silhouettes of
Magneto’s fortress, the Shield and New Attilan. Revised Weirdworld and the
Valley of Doom. Localized water, sediment and steel shaders share the
atmosphere texture. See docs/research/battleworld-1984.md for frame links.
Corpus captured the transcript privately. No reference media ships.
q11293 checked all sites. A second pass refined camera framing, canyon
geometry and vegetation. Check the result on physical iOS next.

q11294 passed all 55 stops, route and era checks, pinch reversal, embed and flight. Releasing 2943a32 to marvelorder-battleworld from a3882f7e-d5e4-4528-bde6-42f2f448bd33.

q11295 released cdf29d41-cc9a-4e72-9998-b657153b3b51. Live HTML and JavaScript matched the tested build byte for byte.

### December 15 · Reference-only Battleworld

Reviewed all 55 stops against the video. The 39 supported locations have
timestamp links in Field Notes. See docs/research/battleworld-1984.md for
the 16 exclusions. Rebuilt scenes around the establishing views and added
single-pass crystal refraction. The comparison PDF stays outside the public
repository. Review the mobile Bar Sinister framing and confirm the gesture
suite before release. No deployment in this step.

q11878 passed geometry, optics, all 39 mobile destinations, source URLs,
hidden links, pinch reversal, embeds and the 43-frame interrupted descent.
q11890 rebuilt the portrait adjustment. The tallest crystal now clears the
back button at 390 × 800 in Chromium. Next check physical iOS before a live
release.

Sam authorized release of e8c33d0 to marvelorder-battleworld only. Expected previous version cdf29d41-cc9a-4e72-9998-b657153b3b51. Check the deployment list before retrying.

Deployed e8c33d0 directly after the delegated attempt stopped before upload. Cloudflare version 40b71e2a-24b3-4c8f-b429-0816fd3a5f65 serves only the Battleworld routes. Production HTML, JS, CSS and font matched the release byte for byte.

## Timeline as the homepage

December 22. Built, reviewed and checked on feat/timeline-homepage. Nothing is
deployed yet.

The timeline document is now the homepage. preview/mount serves it at
/timeline/ with its canonical set to /. A second small Worker, marvelorder-home
in preview/home, serves the same document at /. A route for / alone misses
/?utm_source=x, so its route is marvelorder.com/*. It passes everything except
/ to Netlify unchanged, and it falls back to the old homepage if the timeline
fails. Routes for /timeline and /battleworld are more specific and still win.

Checked with the unmodified branch built first as a control. That build
matched all 423 live timeline pages and logos and every live script, style and
data file. The new build differs in three files, the homepage document, ui.js
and style.css. All other timeline pages are byte for byte the same.

The homepage document carries the Google Analytics tag that the /en/ pages
have, G-D07GXH7YVR. It sends one page view per visit, whatever eras the visitor
passes. It stays off on other hosts and in embedded timelines.

- node preview/home/check.mjs covers the head, old links, canonicals, query
  strings, untouched paths, fallback and rollback without a network.
- node preview/home/compare.mjs save|check FILE records 511 live addresses
  and reports what changed. Two live readings a minute apart were identical.
  Run through both Workers locally, only the homepage's addresses changed.
- node preview/home/verify.cjs SHOTS [live] drives Chromium on phone and
  desktop with scripts on and off. It loads Google's real script but blocks
  what it sends. It also covers the logo leading home and Back returning to
  the same place in the list. The seen, native, scroll, logos and planner
  suites also passed. Safari and a real phone are unchecked.

### Release

Run from the repository root, with bun install done at the root and in
preview/mount/account, and preview/site data and artwork copied from the last
build. The live timeline Worker still runs the 42022b0 backend without the
email binding. These steps keep it that way. Expected current version is
b8a44d4f-b7b9-4ecc-ba17-95c115383a2d.

Before step 4, open Search Console and confirm that marvelorder.com is listed
with data for /. If it isn't, Google has not been recording that history. Add it
and wait a few days, or accept having no before and after comparison. See
../docs/research/search-migration-2026-12-12.md.

The front Worker sees every request to the domain. The Free plan's limit of
100,000 requests a day would then apply to the whole site. This account runs
Containers, which need the Paid plan, so that limit shouldn't apply.

1. Choose the account, because this login can reach several. Build and check.

       export CLOUDFLARE_ACCOUNT_ID=8d4ef8fe891f53e5658d3fdd5a4c7630
       node_modules/.bin/astro build --root preview
       rm -rf preview/mount/dist && node preview/mount/build.mjs
       node preview/mount/check.mjs && node preview/home/check.mjs
       mkdir -p .artifacts && node preview/home/compare.mjs save .artifacts/before.json

2. Assemble the timeline release and deploy it.

       REL=$(mktemp -d)
       git archive HEAD preview/mount preview/site/ics.js | tar -x -C "$REL"
       git archive 42022b0 preview/mount/account/index.js preview/mount/corrections.js preview/mount/wrangler.jsonc | tar -x -C "$REL"
       cp -r preview/mount/dist preview/mount/routes.json "$REL/preview/mount/"
       cp -r preview/mount/account/node_modules "$REL/preview/mount/account/"
       node_modules/.bin/wrangler deploy --config "$REL/preview/mount/wrangler.jsonc"
       node preview/home/compare.mjs check .artifacts/before.json

   Only /timeline/, /timeline/sitemap.xml and the three /timeline/for/ pages
   should change.

3. Put the front Worker in place with the old homepage still showing. This
   tests the pass-through on its own.

       node_modules/.bin/wrangler deploy --config preview/home/wrangler.jsonc --var HOMEPAGE:netlify
       node preview/home/compare.mjs check .artifacts/before.json

   The result should match step 2. If any other address changed, delete the
   marvelorder.com/* route under Workers Routes in the Cloudflare dashboard.

4. Switch.

       node_modules/.bin/wrangler deploy --config preview/home/wrangler.jsonc
       node preview/home/compare.mjs check .artifacts/before.json
       NODE_PATH=../recap-stories/node_modules node preview/home/verify.cjs .artifacts/home live

   /, /?utm_source=x and /?fbclid=x should now change as well.

### Rollback

Repeat the first command of step 3. / returns to the Netlify homepage without
a build. preview/home/wrangler.jsonc names the account, so the command works in
a new shell. Netlify keeps building that page, so leave src/pages/index.astro in
place. Deploying preview/home later without --var HOMEPAGE:netlify switches the
timeline back on.

If the old homepage is staying for more than a day, roll the timeline back too.
Until then /timeline/ names / as its canonical, which is a different page again,
and Full list of titles in the timeline menu opens a page without that list.

       CLOUDFLARE_ACCOUNT_ID=8d4ef8fe891f53e5658d3fdd5a4c7630 node_modules/.bin/wrangler rollback b8a44d4f-b7b9-4ecc-ba17-95c115383a2d --name marvelorder-timeline --yes --message "Restore the timeline before the homepage switch"

### Next

The homepage no longer updates when main does. Its titles come from the
timeline's own snapshot, taken December 12, and reach / only when the timeline
is rebuilt and deployed. Automate that before relying on it.

Once the switch has settled, point the timeline's own links home at / rather
than /timeline/. Google asks sites to link to the canonical address, and the
era pages, planner and guides still link to the duplicate. It is a separate
release because it changes every timeline page, which would hide mistakes in the
before and after comparison, and because a rollback would send those links to the
old homepage. In preview/mount/build.mjs, add
.replaceAll('href="/timeline/"', 'href="/"') as the last step on html, and end
the pattern in the link check below it with + instead of * so it skips /.

### December 22 · Homepage release log

Sam asked on December 21 to make the timeline the homepage. A Search Console
property could not be confirmed. The domain has a google-site-verification
record, and Cloudflare Web Analytics gives a second baseline. Releasing
0c6094f to marvelorder-timeline from b8a44d4f-b7b9-4ecc-ba17-95c115383a2d,
then marvelorder-home in HOMEPAGE=netlify mode, then the switch. Check the
deployment lists before repeating any step.

Released. marvelorder-timeline 37c4544a-2c61-4eae-b417-1dead82aa29d and
marvelorder-home 9df08cc6-a1f1-47ef-aa90-7dacb78dafb0 are live, and / serves
the timeline. Two control comparisons were clean. Pass-through mode changed no
address outside /timeline/, /timeline/sitemap.xml and the three /timeline/for/
pages. The switch then changed only / and its query strings, across 511
addresses. verify.cjs passed live on phone and desktop Chromium. The rollback
command was rehearsed once and worked. Safari, a real phone and arrivals in
Google Analytics are unchecked. Main fixed the image host and README updater.

Next, rebuild the timeline from fresh catalog data on a schedule, because /
still shows the December 12 snapshot. Then point the timeline's links home at /.

### December 23 · Release updates on Cloudflare

Built on feat/shared-releases. Nothing is deployed and KV is still empty. Sam asked for
automatic updates on Cloudflare, with the README and the website showing the same data.

- preview/updater is a new scheduled Worker. It reads Wikipedia and the corrections on main four
  times a day, uses the rules of bun run update, and keeps one checked record in KV.
- The timeline puts that record on top of its December 12 snapshot when it serves a page. Six
  titles appear and Ghost Rider gets its day. Without a good record every page stays byte for byte
  as built.
- https://marvelorder.com/timeline/releases.json will hold the accepted data, when it was last
  checked and what is failing.
- mount/wrangler.jsonc now describes the live Worker, so a release no longer borrows files from
  42022b0. Sign-in, corrections and email stay off as they are.
- Share links can name titles without a TMDB number. Before, one such title broke every link.

Checked on this machine: bun run netlify-build passed with 152 tests. updater/check.mjs ran all
twelve scenarios in workerd. One scheduled run in wrangler dev read the real Wikipedia pages and
showed the 14 upcoming titles in the feed and on the homepage. home/verify.cjs passed with newer
data on phone and desktop Chromium. updater/verify.cjs passed before two late style fixes, for long
titles in the studio and for search results without artwork. Run it again before the release.
Safari and a real phone are unchecked.

[The updater guide](updater/README.md) has the checks, the release steps and the rollback. Live
versions before this release are 37c4544a-2c61-4eae-b417-1dead82aa29d for marvelorder-timeline and
9df08cc6-a1f1-47ef-aa90-7dacb78dafb0 for marvelorder-home, which does not change.

### December 23 · The README and the Netlify pages follow the website

Built on the same branch. Nothing is pushed or deployed.

- bun run update takes the release data from https://marvelorder.com/timeline/releases.json and
  writes the README and src/json from it. src/json/releases.json is new and holds the list as the
  website shows it. When the website's data is missing, broken or old, the run reads Wikipedia.
- The README's Upcoming list has the website's 14 titles, with X-Men '97 seasons 3 and 4, Armor
  Wars, and X-Men under its name.
- Title pages name the dates still to come. The release order keeps its 94 titles that are out and
  takes the rest from the shared list, without 27 rumored, shelved or TMDB-only titles. The timeline order follows Disney+ instead of the archived
  spreadsheet, so the older ABC, Hulu and Sony titles are no longer on it. The README's viewing
  order still has them.
- bun run check:live compares the README with the website. Update lists runs it four times a day,
  after bun run update, and never fails because of it.

Release order: main and Netlify, a recording of the site, the timeline with empty KV, the updater,
a comparison, then Update lists once by hand. [The updater guide](updater/README.md#release) has
the commands, the check after each step and what to do when one fails.

Rollback: the timeline goes back in one command, to 37c4544a-2c61-4eae-b417-1dead82aa29d. The
updater stops when its schedule is removed. The title pages go back on Netlify's Deploys page, and
main by restoring the files of 2455423. [The updater guide](updater/README.md#rollback) has the
order. None has been rehearsed.

### December 23 · Two reviews, and what changed

Both reviews said to fix first. Every data finding was reproduced with their scripts before the fix.

- A mistyped past year removed a title for good, and a postponed film was published as released on
  its old day. Neither can happen now. A page that is right again gives a list that is right again.
- Titles the page drops leave the list after two weeks. They used to stay as "No date yet".
- Long delays and new names keep a title's page, logo and address. Slips to another month or year
  are followed.
- A correction beats what Wikipedia said until the day in its `checked` field. Before, one that was
  made as the README describes often did nothing.
- The website shows exactly the published list. The limit that could set the two apart is gone, and
  the updater holds a doubtful list back for a week at most.
- The README's own limits now also refuse data that moves over a third of the upcoming dates at once.
- Two tests failed on this branch and would have stopped the Netlify build. Two more failed as soon
  as someone corrected a date. Both are fixed. Ghost Rider's correction has its day now.

test/updater-recovery.test.ts makes up three months of slips, delays and new names, then six weeks
of a page that is right. The list has to match the website on every day and the page at the end.
Run it with TRIALS=250 after changing a rule. That takes five minutes.

Checked on December 24: bun run netlify-build passes with 185 tests, and passed before the last two
style fixes with outside connections refused. The suite also passes with every correction date
changed. preview/release.sh ran from start to finish at 32f6065. updater/verify.cjs passes on phone
and desktop Chromium. It found artwork that shrank next to long names, which is fixed. The new
title pages and both order pages were looked at in Chromium. Safari and a real phone are unchecked.

Known and harmless: on the release order, the line of a short card crosses its season label.

Next: the release, by the steps in [the updater guide](updater/README.md#release).

### December 24 · Shared release data live

Released 98ce2f8 to main and Netlify, then marvelorder-timeline
17e332df-7fd3-45af-90ad-a0507d860e59 with KV empty, then marvelorder-updater
96285128-c864-42c5-b982-3bdd6af1eb0e on its normal schedule. The first run on
Cloudflare took 4 seconds and 353 ms of CPU, and all three sources answered.
With KV empty no page changed across 769 addresses. After the first record
only the pages that list releases changed. `bun run check:live` agrees on all
14 upcoming titles. The GitHub job read the feed and changed nothing.

Unproven in production: a real change at the source, and every rollback.
Safari and a real phone are unchecked. The older daily sync in
marvelorder-stellar-preview still runs but feeds nothing live. It can go once
/motion moves.

## Dec 24 · Battleworld v2
Rebuild in preview/battle with plates.mjs, surface.js, orbit.js and atlas.js. Keep the existing scoped Worker. Previous live version 40b71e2a-24b3-4c8f-b429-0816fd3a5f65. Next check both modes, close zoom and mobile index before release.

Release candidate for marvelorder-battleworld only. The two finishes share a 4096 × 2048 procedural texture. The [source notes and 51 pins](../docs/research/battleworld-v2.md) cover visual inference and film versus comics. Seven tests passed. Corners has no fixable errors. UI check clean at 390 and 1280. Check the live assets against dist/v2 after deploying. Physical iPhone still untested.
Deployed 74699a3 to Cloudflare version da83491b-021b-47e1-9dbb-b7310338305c on both Battleworld routes. Chromium verified orbit, both finishes, pin selection, embed and animation past 4×.

The first texture request briefly returned 404 during propagation. A subsequent full check verified byte-identical production HTML, plate texture, script, stylesheet and font. The bare route redirects to the slash route. Desktop and 390 px screenshots are in docs/research/battleworld-v2/. Test on iOS Safari next.

## Dec 24 · Matched views
Compare the six supplied references in a private local capture rig. Keep photos outside dist and git. Improve broken silhouette and depth, check phone and orbit again, deploy only Battleworld. Last release da83491b-021b-47e1-9dbb-b7310338305c.

Astra, Neon and Opus reviewed the paired views. Tasko supplied the procedural event renderer. Eleven raised pieces share one physical displacement field across finishes. Preview passed at widths 390/1280, eight unit tests passed across two runs, and verify.cjs checked the phone layout, orbit, zoom, embeds, animation and matching Helios depth/projection at 1× and 5.96×. Reviewed eight paired boards and an 11.2s recording. Release to marvelorder-battleworld only, then verify dist/v2. No reference photos in the public files.
Deployed 8925119 as 6aaea49d-d59c-4f0d-ba1e-d884af0c8859. Both routes verified and live HTML, texture, JS, CSS and font matched dist/v2 byte for byte. Private review package delivered. Next check real iPhone Safari performance.

## Dec 24 · Lighting pass
Local WIP after 8925119. Volumetric blasts, light spill and plate shadows with 15 raised plates. Baseline captures q21617/21618 and trial q21619 queued. Next inspect matched views, rate a revision, check close events and alignment, verify through the queue and deploy only the Battleworld Worker.
Trial passed unit tests and comparison. Revised ice, cleft, air, plate colors, beam and pressure waves. q21637 builds, captures and verifies, q21638 scores, q21639 records and archives. Inspect results before shipping.
q21637 passed alignment, unit tests, browser, corners and UI. Independent still review gave 8.2 ivory, 6.8 color, 6.5 tabletop, 7.5 effects. Follow up with reflection and pressure-wave pass before deploy.
Pressure fronts, beam sparks, shifted lower plate rings and warm reflections. Verification q21664, rescore q21665, recording q21666. On success inspect polish images and rating2, commit, deploy, verify live files and share cinematic reel and archive.
q21664 passed shaders, alignment, browser, three tests and both layout widths. q21665 visual scores 8.5/7.5/6.5, overall 7.5, still effects 7.0. Selected the broken wavefronts over the wire cone after inspecting frame 133. Deploy tested dist/v2 to marvelorder-battleworld only.
Deployed bf92983 as 637c5c3a-4dbe-40e3-9092-e77807a5dc02. Verified redirect and matching live HTML, JS, CSS, plates and font. Delivered cinematic MP4 and comparison ZIP via Tailscale. Next check physical iOS frame pacing and the tabletop lighting.

## Dec 24 · Battleworld surface and night lights

Resumed at `6ac7b56`. Recovered all six supplied photographs. Only the private
comparison rig reads them. Check all eight fitted views and fixed close crops
before and after each material pass. Preserve the white default, shared geometry,
mobile orbit, reduced motion, and the lights on the night side. The production
Worker is still at `637c5c3a-4dbe-40e3-9092-e77807a5dc02`.

The first baseline recorded mean absolute RGB differences of 25.77, 24.81
and 35.96 on the white, orbital and tabletop views using grid averages on
the inner disc. The rig also captures ten close views with `DETAIL=1`.
Wheel and pinch now retain the selected patch of ground, including at night.
The camera and event tests and local bundle passed. Next check actual gestures
in the browser and refine the rock, metal and lighting. Release only Battleworld
after the visual, interaction and build checks pass.

The shader and light modules now generate multiscale detail in globe coordinates.
The loader keeps the coarse texture intact on failure. The deterministic volume,
lamp tiers and load/fallback tests passed, along with the rest of the 15 unit
tests. Both candidate shader sets linked and the bundle and corner checks passed.
A headless Intel HD 530 comparison at 720 × 540 reproduced the same pixels after
rotation and return. Next compare the updated surfaces with the private references,
measure tile culling and check the production bundle on phone-size Chromium.

Full build q21841 and the 15 tests passed. The new 1024 × 512 field is
1,087,968 bytes. The lossless 4096 × 2048 field is 12,146,501 bytes, down
from 24,409,970. q21991 decoded both maps, compared every high-resolution
channel with the previous bake and verified all 2,097,152 direct averages
in the base map. q21998 confirmed the live version and the two Battleworld
routes. Next verify the gesture, light, texture and depth checks in Chromium.

The first interaction pass, q21948, passed cursor zoom, touch pinch, return
from a pan, slow and failed texture responses, light visibility, pins, embeds,
effects and depth checks in Chromium. q21926 measured the same animated
camera path with and without tiled terrain at 720 × 540 on an Intel HD 530.
Median frame time including a pixel read went from 37.3 to 16.5 ms in orbit
and 19.1 to 10.2 ms up close. The largest adjacent distance-field jump along
the side join dropped from 37 to 2 steps in the corrected bake. q22050
verified the extent of the change, image checksums and all base averages.
The two PNGs now weigh 1,091,211 and 12,178,062 bytes. q22094 passed all 17
tests, four shader link checks and the bundle build. Next review the combined
lighting, contours and metal highlights against the eight private pairs.

The first four rounds of lighting calibration rendered 292 frames. The
combined trial q22093 lowered the grid error to 17.56, 20.78 and 17.09
in the same three views. Close inspection still showed clipped gold, a
dim upper shelf and a line across the back. The larger test q22126 also
exposed a 57.4 ms median during a moving 975 × 2110 close-up on the old
Intel GPU. Compare the next material pass and a full-resolution terrain
cache with identical geometry and lighting before deciding what to ship.
Sam approved a release confined to Battleworld once the checks pass.

q22137 and q22150 compared the revised shelf, gilding and stepped metal
with all six photos. The new red and amber spill field and the smaller
lights on connecting paths passed the seam and repeatability tests (q22258).
White, orbit and tabletop grid errors were 15.41, 19.77 and 17.43. The small,
high-contrast orbital crops in photos 2 and 3 remain harder to match. All
eight GPU motion probes returned to the same pixels after each rotation.
At a pole the new low-angle lighting made the longitude filter visible.
Check a direction-based polar sample, reduce clipping over the northern shelf
and test stationary close-up depth and performance next.

The second lighting search (q22254) compared 388 more renders and verified
that the two browser PNG decoding paths gave the correct raw channel data.
The five small crops now use centers, scales and rolls fitted from the other
photos. Re-rendering the starting revision at the same camera settings
(q22394) gave 25.84, 24.77 and 35.84 in the three main views. The next
candidate scored 15.27, 19.23 and 16.95. All eight comparisons improved.
The 2× phone-size check showed a full-resolution return after dragging.
The first depth probe rendered its overlay before the clouds. Match the
order of the actual effects and check it again before accepting the cache.
Compare one-pixel movement across the pole, ice, metal and night lights.

q22473 compared full redraws with saved color and depth at four stationary
poses. All static frames and all test-bar occlusion masks were identical.
A one-pixel pan exposed a repeating 2 × 2 lighting pattern over smooth metal
and near the poles. Precomputing slopes on the 3D noise lattice reduced
the aligned silver crop error from 5.91 to 0.37 per channel. The broad
slope along the cliff still moved. q22598 passed six unit tests and linked
four shader pairs for a candidate that moves that slope onto the mesh.
The next comparison covers the close-up pan, the transition between mesh
sizes, a context restore and the contours of the raised plates. The private
review is in progress. The live Worker is still unchanged.

The mesh-based slopes in q22500 kept the ridge and the night lights stable
to within 0.001 per channel on a one-pixel pan. Its context loss recorder
tried to read uniforms after a lost draw. Guarding both the draw and the
recorder fixed that check. q22528 passed touch pinch and pan, wheel zoom,
delayed and missing 4K, restore, resize, materials, close effects and the
Helios comparison. Every one of the 17 motion probes returned to the same
pixels. The three primary grid errors were 15.38, 17.40 and 17.18.
q22827 passed 20 tests, the shader and bundle builds, and both corner scans.

q22532 used 1,036 renders to fit the outlines of 26 raised pieces on the two
color views. Compare the rebuilt shadows and bevels at several strengths,
review the cliff lighting at oblique angles and check the fainter branches
around night lights. Keep the photos out of the public build. Production
still has version 637c5c3a-4dbe-40e3-9092-e77807a5dc02.

q22679 compared the fitted outlines and bevels, q22824 checked cliff
lighting and light spill, and q22885 tested 371 more material settings.
The final fit improves all eight measured views over 6ac7b56. Mean RGB
difference fell from 25.84 to 14.76 on the white globe, 24.77 to 14.58 in
orbit and 35.84 to 15.45 on the tabletop. Angles on the far side and the
individual small lights remain interpretations of the photographs.

q23006 passed 21 tests, all four shader links, two continuous corner scans,
the rebuilt texture checks, phone and desktop UI checks and the full browser
review. With 4K withheld, night lights grew from 1,054 bright pixels at 4×
to 2,159 at 12×. All 17 motion checks returned to identical pixels. The
worst aligned one-pixel pan differed by 0.27 per channel. The release
manifest and a checked 24-second flyover are in the ignored review folder.
q23012 rendered the eight-page private review. All eight pages were checked.
Next update the public guide with viewer-only images and recheck the release
manifest and scope before publishing the Battleworld Worker.

The tested source is 82390a5 on main. The public guide now includes the
matched measurements and four viewer screenshots. Sam authorized publishing
Battleworld only after the checks passed. Publish the checked eight-file
bundle with preview/battle/wrangler.jsonc to marvelorder-battleworld, only
on marvelorder.com/battleworld and marvelorder.com/battleworld/*. Confirm
the outgoing version is 637c5c3a-4dbe-40e3-9092-e77807a5dc02 before upload.
Then compare live bytes and repeat the interaction and recovery checks.
Leave the main site and other Cloudflare routes alone.

q23023 verified the old release and the eight-file manifest, then published
version 2269f4f1-131f-4c60-96a9-76170e676bf7 on both Battleworld routes.
Only orbit.js, base.png and plates.png changed. q23058 verified live bytes,
the slash redirect and all four opening URLs. q23029 passed the live browser
suite. The night, tabletop, color, white and Helios phone screenshots matched
the local captures byte for byte.

q23042 exposed a separate issue with mobile viewport sizing at 3×. The
canvas initially expanded to 750 pixels, widening the 430-pixel viewport
and moving the night lights under the controls. After rotating back from
landscape the document could still be 932 pixels wide. q23191 reproduced
this without WebGL and checked a narrow fix. Clip overflow at the bounds
of the stage and pin layer. Retest with actual mobile layout enabled, at
12× zoom and through both orientations before publishing the stylesheet.
The original photos and the review package remain private.

q23216 reproduced a 430-pixel mobile viewport after the fix and the same
framing after the two turns. Its full-screen equality assertion caught the
temporary blue tap highlight. q23268 confirmed all 1,936 changed pixels
fell inside the 44 × 44 button. Check the full width of the terrain between
the controls independently of the browser highlight. q23222 found that
some controls entered simulated display cutout or home indicator areas.
q23232 passed all nine layouts with the updated safe margins. q23261 checks
the combined result against the original viewer and the release manifest.

q23261 passed all 21 tests, both corner scans and UI checks, the nine
mobile layouts, 3× portrait and landscape, 12× return, depth recovery
and all 17 motion checks. The desktop and phone captures still match.
The verified stylesheet is the only changed asset. Recheck the manifest
and version 2269f4f1-131f-4c60-96a9-76170e676bf7 before publishing this fix
to the two Battleworld routes. Then repeat the live phone checks.

Next, give the center a partially hollow appearance. Preserve the visible
mouth of the opening, the outside silhouette and the night lights. Compare
the interior at several angles against the six photos and the current mesh.

q24081 published only atlas.css to the Battleworld Worker. Version
6fd970a6-451c-4a38-8dca-0b261c2a76e9 serves both routes. q24082 confirmed
the version, all eight assets, redirects, four opening URLs, zoom, rotation,
recovery and the eight matching screenshots. Phone results are from Chromium
with mobile layout and simulated safe areas. Physical Safari remains unchecked.

## Dec 25 · Interior

Start from a66b301. Compare a recessed central basin with the current
view head-on and at both sides of the opening. Keep the interior closed
and the raised plates in place. No source photo establishes the full depth.

The oblique photos suggest an opening under the shelf. I chose a partial
chamber with a closed floor. In cavity.js the rock turns back underneath
the lip, with exposed ribs, mineral seams and a layer of mist above the
amber light. Both finishes and the lamps follow the same cut. The new
?view=core opens at 2.72×, tilted toward the underside. Drag across the
opening to see the far wall and the light pass behind the near rim.

The first basin looked flat from one side. Compare the west and east
close-ups in compare.cjs when changing it. The third terrain resolution
in tiles.js reaches 1792 × 896 cells across the globe, drawing the visible
patches when close. A fourth level cost nearly twice as much time and
made little visible difference. The floor by the glow measures 0.634
globe radii from the center and its neighboring ledge 0.911 in the depth
buffer. These are model measurements. The photos leave the depth open.

q24119 passed 23 tests, the shader checks, both corner scans, the UI
and mobile checks, texture fallback and context recovery. All 21 pans
returned to the same pixels. Rendering all the tiles matched the culled
result in 23 views, including both sides of the shelf. The eight matched
views are closer in broad color than 6ac7b56. Only dist/v2/orbit.js
differs from the phone release. The local evidence and manifest are in
.artifacts/battle/globe/review/core. Keep the originals and paired views
out of Git and production. Next update the rendered stills and guide,
then recheck the active version before the Battleworld-only release.

e0bf29a is on origin/main. The six screenshots in the guide are renders
from q24119. q24122 rendered and decoded the 29-second private flyover.
Its 29 sampled views matched the reviewed keyframes. q24123 produced
the nine-page comparison with the supplied photos for local review.

Before publishing, check the eight hashes and confirm that the active
version is 6fd970a6-451c-4a38-8dca-0b261c2a76e9. Publish just the tested
bundle to marvelorder-battleworld on /battleworld and /battleworld/*.
Afterward verify the version, asset bytes, direct views and mobile gestures.

q24125 uploaded orbit.js alone. Cloudflare version 420f2bec-2bef-4cfa-86c5-eb5405946a8c
now serves both Battleworld routes at 100%. q24126 confirmed the redirect,
all eight files byte for byte, five opening URLs and ten captures, including
the desktop and phone close-ups. The live camera, pinch, pan, fallbacks,
depth, context recovery and rotation checks passed. Physical iPhone Safari
has not been tested. The public guide is at 40a75c2.

For further visual tuning, compare photo 5 with the upper pale plate and
the curved cloud bands west of the opening. Preserve the night lights,
the overhang and its shadow in oblique views.

## Dec 25 · Ice and clouds

Photo 5 shows bright ice curving around a dark western channel, with
broken cloud bands above the northern lip. The previous surfaces had
similar diagonal grain. The new ice follows the channel, the northern
wind crosses the crest and fine lines on the darker plate run down its
face. The high clouds and surface use separate layers. In compare.cjs
the polar-front and ice-pack views give fixed close-ups of both.

The first ice trials used a shared buffer when rendering the small
insets. This made the lamps too large. q24139 and q24146 repeated the
fit at each photo's own dimensions, which the final comparison also
uses. q24147 caught a shadow reaching the southern embers. q24148
measured the difference and q24151 confirmed the shorter shadow and
the separate shading for the far green cape fixed it.

q24152 passed all 23 tests and both UI checks, 26 motion checks, 23
tile comparisons, depth recovery and pinch through 12×. Both dark-side
close-ups and the four white or metal images matched the previous
release pixel for pixel. All four orbital views improved in broad color.
The camera and cut are unchanged. The release evidence and manifest
are in .artifacts/battle/globe/review/horizon. Only the viewer script
changed. Next refresh the guide and verify the live version before
publishing to the same two Battleworld routes.

f537dd9 is on origin/main. The guide now shows the five updated renders
from q24152. White and gold was unchanged. The full-color photo's mean
channel difference fell from 24.77 at handoff to 13.08. q24153 decoded all
1,080 frames of the 36-second flyover and checked one frame per second.
q24156 put those frames in order for visual review. q24154 verified the
ten-page comparison. Both files stay in the private evidence directory.

Before publishing, check the eight release hashes, the two Battleworld
routes and the active version 420f2bec-2bef-4cfa-86c5-eb5405946a8c. Then
verify the new version, live asset bytes, close-ups and phone interaction.

q24157 confirmed the eight hashes and the previous version, then
uploaded orbit.js alone. Cloudflare version b4037d51-106d-4ddb-9f9c-93a9dfea886e
serves 100% of the two Battleworld routes. The public guide at 0c80e6d
shows this build.

q24158 verified the active version, redirect, all eight files byte for
byte, five opening URLs and ten desktop and mobile captures. All eight
additional stills also matched the preview. The two moving frames changed
as expected. The live checks included the interior depth, camera, lamps
through 12×, texture fallback, touch controls, rotation and context recovery.
The private results are in .artifacts/battle/globe/review/horizon-live.

For a device check, open https://marvelorder.com/battleworld/?view=core
in iPhone Safari and drag sideways to see the rim cross the amber light.
Pinch over the lamps in ?view=lights and turn the phone. Chromium passed
these checks with mobile emulation. A physical iPhone remains untested.

## Dec 25 · One shell, three finishes

Starting from ec54fbd. Sam wants the same visible faults and overhangs
across white and gold, full color and metal, with open space through
the center, green light between the fragments and slow, large blasts
across the visible terrain. Keep the night lights. Add the site name
in a corner and a small affiliation notice along the bottom.

Two independent read-only reviews of the public geometry and renders
(q24192 and q24193) found that the split is in the materials. White
and color emphasized different fracture fields. The tabletop view
assigned a second hook to the opposite face. Test a single front scar
and register the tabletop by camera angle. A shared mesh alone does
not guarantee the seams look aligned.

yt-dlp retrieved video-only streams from YouTube and X. At 15.19 s
in the X clip green light runs through the main opening. At 49.42 s
in the YouTube clip it also travels across the dark hemisphere.
Reddit required authentication. Keep all private inputs out of Git
and the viewer. The local check directory is .artifacts/battle/globe/review/shell.

Next test viewport coverage and the scale of a single detonation. Then
compare the registered landmarks, verify open space with a depth probe,
check all three finishes at the same camera poses and verify mobile
controls. Publish only Battleworld after the checks pass.

### Viewport and duration check

Select each impact from the latest visible depth, including side walls,
after a gesture settles. The pressure front moves across terrain in world
units. A detonation lasts 12 or 13.5 seconds. The ?view=impact link starts
with a blast near the night lights. Ordinary impacts have no fixed target.

q24200 checked 520 starts in each of six poses. All 3,120 were in frame
on terrain, including the cropped limb and the uncached large screen.
An earlier smoke study showed grain and stripes. Reusing the terrain's
volume texture removed the stripes and kept the smoke coherent. Frames
are under shell/checks/ember. q24203 passed the unit, shader, corners,
layout and browser checks after fixing reduced-motion reset resolution.

Next collapse the three overlapping fault traces into one and check the
camera fit against each source. Production is unchanged.

### One shell and three finishes

All three finishes now use one terrain distance, one set of raised plates
and the same gallery, both cut walls and lining. Removed the second
tabletop opening from the reverse hemisphere. Reprojected the copper
shield and two steel ribs onto the eastern plates. The lower split
continues under them. Color carries green light through the opening and
around the limb. The rear is inferred from one continuous noise field.

The lining radius is 0.45. That leaves 27.5% of a diameter from surface to
lining. At center a depth sample hit z = −0.4499, at the main light −0.3426,
and on the ledge +0.7987. The central volume is open space. The light in
it writes no depth. The corner link is marvelorder.com and the affiliation
notice is under all three finish controls.

The fitting run q24223 tried 378 metal and 357 pale poses against photos
6 and 1. Require a match to the copper shoulder or the lower gold fault as
well as the dark opening. The camera fits in framing.js are estimates.
Only the reference URLs set an angle. Switching material keeps the view.

q24231 rendered the 8 photo crops and 19 near views. Moving the discard
after derivatives fixed non-repeatable terrain pixels. q24232 passed 25
unit tests, shader linking, both corner passes, ui-check, a transparent
limb check and 13 phone sizes. WebGL depth and pin placement matched in
all three materials on four sides, both fitted poses and Helios at 1×
and 6×. See shell/trial4/angles and shell/trial5 in local review evidence.

Next compare lighting and the lower gallery again, especially in the
casting, check the effect landing zones against this shell and run the
release build. The previous Battleworld Worker is still live.

### 25 Dec · Register both rims on one shell

The third independent review (q24234) marked a dark bay near (−.72,
−.25) and two overlapping plate ends. Sampling the atlas confirmed the
bay had no trough. The distance channel there is now .396 instead of
.573. All three finishes cut the same bay. Merge the overlapping ends
in the north and south and check every pair for accidental repetition
in tiles.test.mjs. The inferred rear continues the lateral faults
around the sphere. Its long rifts replace the regular polygon pattern.

q24239 verified all four 1K channels against 4K averages. q24242 lowered
mean RGB error on all eight fixed photo crops against trial4. Improving
the fill, metal reflections and amber light changed the three main
errors from 24.43, 19.57, 36.95 to 23.47, 18.49, 33.97 in photo order.
These compare colors inside 94% of the disc radius. q24243 caught an
overlap in a short 440 × 320 window. q24246 passed the shader, unit,
corner, browser and layout checks including 19 sizes after the fix.

q24245 sampled 520 impacts on each of eight views. All 4,160 centers
hit visible geometry, including the back of the hollow. See the local
shell/checks/ember2 sequence. Next remove the hard edge where a smoke
volume intersects that wall and recheck the lighting before release.

### 25 Dec · Depth through smoke

q24247 repeated the same fireball over the far wall. Compare core05
and pole07 under shell/checks/ember2 and ember3. The ray now samples
smoke only up to the visible rock. q24248 found zero static color or
occlusion differences in six cached views. The lit pass has small
differences where clouds and glow blend over a flash. Its largest mean
absolute channel difference in those views was 0.266 on a 0–255 scale.

q24249 matched every pixel between the normal and uncropped 392-patch
draws in 31 views. q24250 passed the unit, shader, browser, corner and
phone checks with the new depth test. Next compare the metal shoulder
and the upper white opening with their reference angles.

### 25 Dec · Broken courses under the main opening

Compared the revised copper shelf, reflected bands, white rim, green
mist and amber source against the fitted photographs. q24276 measured
20.53, 17.27 and 31.56 for photos 1, 5 and 6, down from 24.43, 19.57
and 36.95 on the first shared shell. A separate surface for each photo
used to score better. Keep the geography continuous between finishes.

The first close passes showed spikes and some low ledges inside the
empty volume. The supports now angle under broken stone courses.
q24270 found every triangle clear of the inner radius. q24274 passed
29 tests, shader linking, corners, ui-check, 19 screen sizes and the
browser suite. The impact shortcut held its position through a change
of finish. Its wave reached 15.4% of a globe radius after 10.5 seconds
in this sample. The scale and durations in events.js are designed.

See shell/checks/turnsA for the quarter turns. Next check the lighting
of the inferred rear, then build and verify the isolated release. The
previous Battleworld Worker remains live.

### 25 Dec · Night-side continuity

q24277 showed that the fractures wrapped onto the back, but the light
fell away on rotation and the ground lacked contrast. faults.js now
supplies the same inferred paths to the texture generator and the short
lines of lights at their edges. The original light coordinates are
unchanged. There are 308 primary lights, 4,177 satellites and 13,749
finer lights. q24279 checked the coasts and the narrower metal glints
both from orbit and up close.

q24281 rebuilt the maps, compared all 2,097,152 channel averages and
passed 30 tests, shader linking, layout and phone checks. q24282 placed
4,160 strikes on visible terrain across eight views. The night view had
390 of 520 outside the central quarter. q24283 matched the photos and
checked all 19 close views. q24284 found no changed pixels from culling
in 31 poses. q24285 rendered the twelve views in shell/checks/turns.
The large uncached display was slow while the wave expanded. Check
that case, then verify the deployment against the tested file hashes.

### 25 Dec · Blast timing on cold and large displays

q24286 measured a median 376 ms for twelve warm 3840 × 2160 frames on
the Intel desktop GPU, including a synchronous readback. q24290 measured
48 ms in the same test after allowing up to 64 MiB for a 4K color and
depth cache and drawing only the soft volumes into a smaller buffer.
Terrain, pressure fronts, sparks and depth stay at native resolution.
Above the cache limit, q24291 verified the direct path at 4096 × 2160.
q24292 checked the updated seven-effect reel over live depth samples.

q24295 exposed a skipped opening on a cold shader build. The second
frame in phone emulation had jumped to a wave radius of .0348. Cap the
event clock advance at 100 ms per rendered frame. q24296 passed the
new simulated 1.5 s stall, 30 tests, nine shader pairs, 19 layouts and
the full build and browser suite. In q24298 the second frame stayed at
.0038 on both sizes. The first blast remained in place for 12.0 s on
390 × 844 and at least 12.2 s on 1440 × 900, each at 2× pixel density.
Short stalls during texture upload remain possible.

Check the western plate and reflected metal at the reference angles
before publishing. The deployed version is unchanged.

### 25 Dec · Eastern terraces, green light and lamp depth

Use the same front for the three finishes. The dedicated photo links
rotate it. q24305 tried the new shelves across 618 renders. q24307
tested 855 poses. Keep yaw, pitch and roll of 11°, 22°, −23° for the
ivory photo and −20.5°, −3.5°, 3.5° for the tabletop. The latter holds
both reflected bands on the central plate. The far side is inferred.

q24311 exposed a chain of lamps underneath the new eastern shelf.
Project the traced chains onto the upper triangles at load time. Match
their displacement during rendering and spread their warmth over the
rock. The main amber group now follows the exposed edge. q24316 checked
heights against independent ray intersections. q24317 measured 823
illuminated pixels at 4× and 1,308 at 12× in the fallback view. All
31 tests, shader links, full build, 1K and 4K channel comparison, two
corner passes, ui-check, 19 layout sizes and browser checks passed.

q24318 landed 4,160 impacts on visible terrain. In the night view, 390
of 520 landed outside the middle quarter. q24319 measured 19.72, 17.21
and 27.29 on photos 1, 5 and 6. The worst compensated pan error among
19 close-ups was 0.219 per channel. q24321 and q24322 captured the
quarter turns and 4.8 s green pulse. The pulse follows the channels on
entry to full color below 4× and then stops. Reduced motion and screens
over the cache limit retain the steady light. q24323 verified culling
against all 392 patches in 31 views. Evidence is in shell/release4 and
shell/checks/release{Fire,Turns,Green,Cull}.

Next update the matched-view notes and verify the scoped release.
The previous Battleworld version remains live.

### 25 Dec · Foil and close-view checks

The old close-up for gilding was looking at the white plate beside
the seam. Recentered it and the lamp crop. The lower gold band looked
like rough sand. q24325 through q24331 compared directional highlights
at six angles and scales, including 189 parameter trials with the
fitted white photograph. Kept the softer ridge and a second narrow
reflection on the lower seam. The four illuminated color and metal
views and the phone close-up still match their earlier captures.

q24332 rebuilt the release, linked all nine shader pairs and passed
31 tests, texture averages, both corner passes, ui-check, 19 screen
sizes and browser verification. q24333 measured a white-view error
of 19.35, down from 19.72, with all other photo scores unchanged.
Compensated pan error over the gold detail is 0.002 and on the amber
chain is zero. q24334 captured the four headings for each finish.
q24335 passed 31 culling comparisons. Use shell/release5/release.sha256
to check the eight files before publishing. Next record the references
and scope immediately before deployment.

### 25 Dec · Texture upload and gesture latency

The first warm-up still stalled. q24339 measured a 218 ms upload and
a later 681 ms gap on 1440 × 900 at 2× density. q24340 found that
decoding the existing image early did not help. q24341 cut the upload
to 67 ms with an unpremultiplied bitmap, but the newly available frames
queued too many full terrain passes. q24342 and q24343 confirmed that
a nonblocking GPU fence can skip obsolete blend steps without changing
the settled frame.

Keep the high-resolution map and original geometry. Apply the same
backpressure during gestures and keep accumulating input. Return to
the full pixel ratio when the gesture settles. q24345 found 2,614 ms
of queued drawing at the end of a rapid desktop zoom and 1,816 ms at
phone size. q24350 measured 40 ms and 27 ms on the final settings.
These are GPU readback waits in Chromium on Intel HD 530, not input
latency measurements on an iPhone.

q24348 passed all checks, including a forced decoder rejection with
one download and identical 4K pixels. Twelve preview screenshots match
the previous release candidate. In q24351 the opening blast lasted
11.95 s and 12.14 s respectively at 390 × 844 and 1440 × 900, each at
2× density. The median frame interval was 33.3 ms and the worst gaps
were 133 ms and 234 ms. A short hitch is still possible.

Next check the final build against shell/release6/release.sha256,
publish the notes and then deploy only Battleworld.

### 25 Dec · Before the scoped shell release

Source 472dd0c is on main. q24352 rebuilt all eight files, reproduced
the release6 hashes and 12 captures, linked the nine shader pairs, ran
31 tests, checked the corner rules and layout, all 19 viewport sizes,
the 1K averages and browser interactions. q24353 verified all 33 local
links and the 12 generated viewer images in the updated review notes.
The source images, paired comparisons and silent reference clips stay
outside Git and the public assets.

Sam approved publishing Battleworld only after these checks passed.
Deploy the tested dist/v2 using preview/battle/wrangler.jsonc. Only
marvelorder-battleworld owns marvelorder.com/battleworld and its
/battleworld/* subtree. Check the previous active version
b4037d51-106d-4ddb-9f9c-93a9dfea886e and shell/ship/release.sha256
immediately before deployment. Then verify the new active version,
all live files, the redirect, opening links and browser screenshots
against shell/ship. Check the current version before any retry.

### 25 Dec · Shell deployment

q24354 confirmed the eight file hashes and previous version, then deployed
marvelorder-battleworld version 91886d55-ca02-411d-a5d2-5f8e74aea41d
to the two Battleworld routes. Five assets changed. Three were reused.
Verify the live responses and browser captures before closing the review.

### 25 Dec · Live shell verified

q24356 confirmed 100% of the Battleworld traffic on version
91886d55-ca02-411d-a5d2-5f8e74aea41d, built from 472dd0c.
The slash redirect returned 308. Eight live files, nine opening links
and all 12 Chromium captures matched the tested release byte for byte.
The live test followed the flash, slow wave and green sweep. It also
checked the shared camera and depth in three finishes, a wall behind
the center, pinch and pan, texture fallbacks and graphics recovery.

For the next visual review, open /battleworld/?view=core, turn the
globe slightly and switch to Metal. Then try ?view=impact. Compare with
the captures in docs/research/battleworld-v2.md. The upper white bend,
the lower metal opening and the unseen far side remain estimates.
Check pinch, rotation and frame pacing in Safari on a physical iPhone
when available. Phone-size Chromium tests passed. No deploy is pending.

## Dec 25 · Smaller ignitions and a rising firebird

Sam asked for an initial diameter of 20–30% with the same vertical
reach, slower explosions, wide pressure waves and a burst that opens
into a bird of fire. Start with 25%. Keep effects on visible terrain
and retain the three registered finishes. The previous shape review
resolved a second hook on the back, two overlapping pairs of plate
ends and the missing western bay.

q24394 captured the e55c94a orange impact over the same patch of night
terrain used for the shell review. Its radius approaches 0.172 globe
radii in 12 seconds. Keep that reach as a control. The private working
captures live in .artifacts/battle/globe/review/firebird. Test the new
footprint before adding the wings, then check the full motion and all
three materials before a Battleworld-only release. Version
91886d55-ca02-411d-a5d2-5f8e74aea41d is still live.

### First impact check

q24396 and q24399 rendered the previous and new blasts from the same
three positions. At the night site the equivalent diameter above a
70-level brightness increase fell to 26.0%. The glow also depends on
the rock and existing lights. The source itself is 25% as wide.
The orange and green waves now take 24 and 27 seconds, respectively,
to cover the same ground. Added shear to the rising column and rolling
dust behind the front, then softened the trailing dust.

q24400 passed 32 tests, shader linking, UI checks and all 19 small
screen layouts. Chromium tracked an impact as the material changed.
The radius was 0.056 at five seconds, 0.121 at 12 and 0.168 at 21.
Next add the firebird and verify its position, timing, wings and tail
from orbit and the ground. The live release is unchanged.

### Flight, clearance and clock

The first firebird looked like wire and disappeared behind a white
ledge. q24418 confirmed the revised wings in seven framings. A launch
can shift by at most four local effect units from its random site to
clear a nearby ridge. The force still starts on sampled visible rock.
The flight holds its launch orientation in globe space. Feathers and
the moving light drop away before 15 seconds. Cinders follow their own
paths and the shock continues to 30. Use ?view=phoenix for the first
flight. The scheduler also includes it during ordinary close inspection.

q24425 passed 34 tests and linked all ten shader pairs. q24426 passed
UI checks but the simulated clock ran ahead of the GPU fence while
the texture refined. Advance the clock only once per rendered frame.
q24442 passed the updated expiry check for both links, material changes,
and reduced motion. Check real time separately.

Next let the smaller projectile hits leave sustained waves as well,
test overlap, repeat the full release checks and update the visual
guide before deploying. The old Worker is still active.

### Secondary impacts and opening performance

The blue strike, pressure cone and low beam now hit the sampled rock.
Their ground fronts last 18 seconds after contact. A beam aimed into
the sky leaves none. At most one large explosion and one projectile
shock can overlap. The two linked demonstrations let the first wave
finish before the next event. Field notes can replay both.

q24459 timed the 30-second flight in real time on two Chromium windows.
The median interval was 33.3 ms. q24466 traced the early pause to shader
compilation and texture upload. q24485 compared three starts. Compile
the offscreen terrain and onscreen effects while the fine map downloads.
q24492 measured 423 ms in the first desktop draw after that change.
The download can still arrive mid-flight and cause a short pause.

q24472 rendered the three smaller hits. q24475 simulated six minutes of
mixed effects. q24492 produced 192 proof frames and checked 4,160
visible ground sites. q24493 caught an absolute link in embed mode.
After keeping it relative, q24502 passed 38 tests, shader linking,
layout, 19 small screen sizes, the complete browser run and both replay
links. With the 4K file held back at the network, the bird lifted off.
Its anchor stayed in place when the high-resolution terrain appeared.

On two runs the seeded phone capture still varied in wingspan. Make
the opening shot independent of graphics allocations while keeping
ordinary play random. Check pins when sharing the opening view. Then
record the public captures and retest before publishing. No deploy yet.

### Reproducible openings

Use a per-shot random seed only for the first linked blast. The next
strike draws from ordinary local randomness. Embeds carry the chosen
finish and pin visibility. Moving or resetting clears the opening pose
from newly created embeds. Removed the global test seed so the browser
checks the same randomness as production.

q24510 passed all 39 tests, linked 10 shader pairs, checked the corners,
UI, interactions and 19 small layouts. All 18 previous still views
were byte-identical. At 390 × 844 and 1440 × 900 with pixel ratio 2,
each firebird run held its launch point for 29.83 seconds. Median
frame time was 33.3 ms, with a longest gap of 48 ms and 41 ms,
respectively. The earlier delayed download test allowed the bird to
launch with the base field. Slow uploads can still stall a few frames.

q24522 repeated the landing test with 4,160 firebirds. All started on
sampled rock. In the night view 400 of 520 started outside the middle
quarter. The regular blast at the original test site measured 26.04%
of the earlier apparent diameter. Keep these captures under
.artifacts/battle/globe/review/firebird. Next finish the public proof
sheets, rebuild from source and compare with flight4/release.sha256
before deploying to the two Battleworld routes.

### Before the Battleworld firebird release

Source bcb51c7 is on main. q24526 checked the camera, site, unchanged
background and wave positions in the before and after comparison.
q24529 checked 15 generated images and 38 local references, including
anchors, in the visual guide. All clips and photographs remain private.

q24527 rebuilt the two maps and the bundle. All eight files matched
flight4/release.sha256. All 19 comparison images matched, including
the six-second phone view. The 39 tests, ten shader pairs, corner
checks, ui-check, 19 phone layouts and playback checks passed. The
delayed large-map run reproduced the same launching radius on both
screens and both links worked from Field notes.

Sam approved a Battleworld-only deployment after checks. Confirm
firebird/ship/release.sha256 and the existing active version
91886d55-ca02-411d-a5d2-5f8e74aea41d immediately before publishing.
Use preview/battle/wrangler.jsonc for marvelorder-battleworld at
marvelorder.com/battleworld and /battleworld/* only. Check the active
version before any retry. Then confirm all eight live files, the slash
redirect, opening links, interaction checks and browser captures.

### Firebird deployment

q24549 confirmed the previous 100% version and eight hashes, then
deployed marvelorder-battleworld version e433336f-2551-487a-a0ed-2a0f3c6381a3
to the two Battleworld routes. Only index.html and orbit.js changed.
Six assets were reused. Next compare the live files and 19 repeatable
screenshots with firebird/ship and run the live playback checks.

### Live firebird check

q24550 verified 100% on e433336f-2551-487a-a0ed-2a0f3c6381a3.
Eight live files, 11 opening links and all 19 comparison captures
matched the local release. The redirect returned 308. Both impacts,
the material changes, the hollow center, pinch, pan, lighting and
reduced motion passed. The phone-size flight took 29.82 seconds and
the large desktop flight 30.13 seconds. Both held 33.3 ms median frame
times on this machine. These are Chromium tests, not iPhone Safari.

Unlike the local run, the desktop map arrived during ignition. Between
0.37 and 0.87 s, three gaps of 113, 153 and 233 ms interrupted the
unfolding wings. Try a short establishing view on the two demonstration
links in a private build. Measure it with delayed and stalled terrain
requests before deciding whether to change the release.

### Timing the opening over the night side

The replay links now have a private timing comparison in
.artifacts/battle/globe/review/firebird. q24576 reproduced the desktop
pause with a map delayed by 520 ms. A fixed 720 ms delay and a longer
timeout measured from the first animation callback both missed the
upload. The first draw itself took up to 300 ms in q24620.

q24758 timed the opening from the frame after the first draw. Allow
720 ms to see the terrain and up to 1.6 s if the map is still in transit.
Finish any blend that has started. With a 520 ms network delay the
worst frame in the first six seconds dropped from 235 to 38 ms on
desktop and from 138 to 37 ms on the phone layout. The shot started
while a 2.6 s download was still pending. It still paused for 267 ms
when that map reached the graphics card. The six-second firebird capture
matched the live release. The rest of the viewer needs no opening delay.

q24826 and q24878 tested updating sections of the stationary terrain
as the wave advances. q24944 compared those with a full redraw. The gold
view had five channel differences of 1 on a single row. Next check the
pixel pairs used by the shader, compare the complete terrain under all
three finishes and exercise a pan, resize and material change mid-load.

In q24944 a native BGRA transfer preserved all four map channels and
uploaded in 13 ms. Asking the decoder to convert to RGBA changed some
values. Test native bytes on a separate browser thread with the current
bitmap and image fallback paths. The verified release remains live.

### Ready to release the opening and terrain update

q25088 matched a full redraw after moving the strip edge to an even
pixel row. Six tests covered the three finishes, an interrupted pan,
a resize and a change of finish. The uncapped 320 ms transition with
off-thread decoding had worst gaps of 100 ms and 90 ms on the two screens
during a 2.6 second delay. The same desktop test with the original
full-screen transition took 235 ms. The new texels.js is a static asset
that runs in the browser. There is no new Cloudflare service.

q25100 passed the renderer and browser tests but the still comparison
caught two frames too early. q25167 isolated the native tap highlight
and the night terrain. q25172 repeated the checks after letting Chromium
present the finished frame and clear the tap overlay. All 19 settled
views matched, including the two retaken from production. Night matched
the old view with all three decoders. The guide now uses the settled
phone capture at maximum zoom.

q25172 also reproduced the nine hashes in firebird/lead2/release.sha256,
passed all 40 tests, ten shader pairs, both corner checks, ui-check and
19 small layouts. All six interrupted or incremental renders matched a
full repaint. Median frame times were 33.3 ms and the real-time flights
took 29.90 and 29.91 seconds. With a 520 ms network delay, the longest
frame in the first six seconds on the desktop was 41 ms and on the phone
layout 40 ms. At a 2.6 s delay it was 114 ms on desktop. A separate
phone screenshot paused the test before the map arrived. Keep screen
captures out of timing measurements.

Sam approved releasing only Battleworld after the checks passed. Verify
the nine hashes and confirm the current 100% deployment is still
e433336f-2551-487a-a0ed-2a0f3c6381a3. Publish orbit.js and texels.js
through the existing preview/battle/wrangler.jsonc. Verify the active
version, assets, links, six late-map cases and all 19 settled views
against firebird/lead2 before closing.

### Opening and map deployment

q25230 checked 15 viewer images, 39 local references, all nine release
hashes and 19 comparison captures. q25237 confirmed the prior deployment
and published 356cb07 as 6b1a14ba-06f8-4613-89cf-edcab35448c9
on marvelorder-battleworld. Cloudflare uploaded only orbit.js and texels.js
and reused seven files. Both routes remain under marvelorder.com/battleworld.
Next check traffic, file hashes, links, camera and motion controls, the
19 captures, the six map updates and flight duration on production.

### Live checks after the opening update

q25238 found 100% traffic on 6b1a14ba-06f8-4613-89cf-edcab35448c9.
All nine live files and 19 settled screenshots matched lead2. The 11
opening links and the 308 slash redirect passed. Three decoders yielded
the same detailed terrain with a single download. Each of the three
finishes, a mid-update pan, a resize and a finish change matched a full
repaint pixel for pixel. Zoom, pinch, pins, light, depth, context restore,
both replay links and reduced motion passed.

The live firebird launched after 752 ms on the phone layout and 768 ms
on desktop. Its wave took 29.91 and 29.94 seconds. Median frame time
was 33.3 ms in both runs. The worst gaps were 42 and 45 ms. Check the
orange shot in real time and repeat the slow map delivery without
taking screenshots during the flight.

q25244 measured the live orange wave at 23.93 seconds on the phone
layout and 23.85 seconds on desktop. With the live texture request held
for 2.6 seconds, both firebirds launched on the base map. Both stayed
on their original sites as the wings opened. The largest gaps during
the delayed upload were 87 ms and 166 ms respectively. The active
version remained unchanged at 100%.

The production build is 356cb07. The browser runs used Chromium on
this machine. The next useful device check is to open ?view=phoenix
on iPhone Safari, try the first load on cellular, then switch to Metal
and pinch while the front crosses the ledge.

### Dec 25 · White & gold and Metal on iPhone

Sam sent two zoomed-out White & gold views and a Metal view with Egyptia
on the right. Most of the sphere has the finish normally used inside
fractures. The raised pieces and polar caps still show stone. The pins
put the Metal camera near +44.85° yaw and −16.8° pitch at 1×.

q25277 matched the nine deployed hashes and two rebuilds of 356cb07.
Saved the prior release under .artifacts/battle/globe/review/channels/previous.
q25282 found 85% of each original map above the 0.526 land threshold.
Treating the fourth channel as opacity leaves six such samples in the
large map. Compare the release under simulated decoder failures at the
phone angles, prove a test fails, then verify the fix against normal
rendering. Keep the supplied images private.

### Reproducing the finish regression

q25281 reproduced the dark blue finish in Chromium by multiplying color
by the fourth channel. A missing upload produced visibly darker plates.
The WebKit driver on that run mismatched the installed browser. q25300
used the matching driver and reproduced the bug in native headless WebKit
with the unmodified release. The worker returned premultiplied BGRA.
The green average fell from 138.86 to 64.55 and just three of 8,388,608
samples remained above 0.526. ImageBitmap also lost precision. Direct
image upload preserved all four fields.

q25293 fitted the two White & gold angles. q25302 confirmed that two
healthy runs of the original Chromium build agreed. q25312 reproduced
the phone failure in WebKit and q25345 ran the final regression against
the saved release. Both native WebKit and Chromium with simulated
premultiplication failed it. In WebKit, navy covered 21.2% on the base
map and 69.8% after the upgrade. The two White & gold views had 86.9%
gold on the east side and 27.7% pale stone on the west.

### Preserving all four fields

The packed.js reader inflates the generator’s single IDAT and restores
Sub prediction on each scanline, south first in the upload. texels.js
runs it off the page. refinement.js accepts only the new worker format.
It reuses the download through the base map’s direct image path after
a worker failure. A browser without workers or native deflate goes
straight to that path. Both PNGs, the shaders and the effects are unchanged.

q25320 matched all 33,554,432 terrain bytes. q25327 passed the phone
checks with raw data, a stale worker and a missing decompressor.
q25336 passed all 43 tests, ten shader pairs, both corner checks, ui-check,
19 small layouts, the browser suite and six partial updates. All 19 prior
settled views and the four new phone captures matched healthy Chromium
renders exactly. In WebKit the detailed map gave 21.0% navy, 9.0% gold
on the east side and 89.5% pale stone on the west. The checks used
Playwright Core 1.66.0 with headless WebKit 2405 and system Chromium.
The phone poses use 430 × 776 at 3×. No physical phone was controlled.

The candidate hashes are in channels/check1/release.sha256. Check the
fallback on WebKit, compare the two builds at the phone angles, exercise
a delayed map during the firebird and verify the guide before release.

q25348 confirmed all three finishes and both gold angles were identical
in WebKit with the worker, without a worker and without native deflate.
With the 4K response held for 2.6 seconds, the phone and desktop firebirds
stayed anchored. Median frame time was 33.3 ms and the longest gaps were
88 and 117 ms. The guide’s 16 generated images and 43 local references
passed. The comparison uses only rendered captures.

Sam approved publishing Battleworld alone after the checks passed.
Before deploying, verify channels/check1/release.sha256, confirm that
6b1a14ba-06f8-4613-89cf-edcab35448c9 is still active at 100% and check
the two route patterns. Only orbit.js and texels.js should change.
Afterward confirm the version, hashes, phone views and fallback behavior
against production.

### Finish deployment

q25349 confirmed the nine candidate hashes, the prior version at 100%
and the two Battleworld routes. Cloudflare published d416730 as
d9a64dc1-9189-4bd8-a515-914954379859 on marvelorder-battleworld.
It uploaded only orbit.js and texels.js and reused seven identical files.
Next verify traffic, assets and opening links, then compare the deployed
phone views and interaction checks to channels/check1.

### Production finish checks

q25353 verified that all traffic went to d9a64dc1-9189-4bd8-a515-914954379859.
All nine file hashes, eleven opening links and the slash redirect matched.
Live WebKit passed the texture hash and the three finish measurements.
One gold capture differed from the preview in fine texture. q25358
localized the difference to the globe. q25366 matched that exact capture
to the 744-pixel drag buffer. All four WebKit views matched the local
ones twice after presentation of the 1075-pixel buffer.

q25357 matched all 23 live Chromium screenshots and passed interactions,
lights, effects, recovery and six interrupted or incremental texture
updates. The firebird waves lasted 29.93 and 29.92 seconds. With a 2.6 s
map delay, the longest measured gaps during the flight were 103 ms on
the phone layout and 117 ms on desktop. These are Linux browser timings.

Use the last terrain draw size and let the full-resolution frame reach
the screen before measuring the finish. This test-only change requires
no deployment. Check the old build still fails and the live and local
views agree in both engines.

### Dec 26 · Checking the settled phone views

q25372 passed all 43 tests, ten shader pairs, the viewer suite and 19
small layouts. The old build failed in both engines. All 23 Chromium
views were unchanged. Each engine matched its four live captures.

q25383 hit Chromium’s 30-second screenshot timeout using SwiftShader.
q25388 timed the first capture at 46.6 seconds on the shared CPU.
The focused check runs with node verify.cjs --finishes. Its software
path allows 150 seconds per operation and passed at the original CPU
limit in q25402. The visual thresholds stayed the same.

q25394 repeated the earlier soft WebKit capture on the west side.
Its bytes matched the moving buffer exactly. Check the draw recorded
after the pointer actually moves, then compare repeated captures to
the verified release.

q25404 reproduced the race. In three of four runs the zoom-out frame
satisfied the old test before the first draw of the new angle. The
test now discards draw sizes at the pointer move and waits for the
1075-pixel frame before capture. Seven runs of the same WebKit sequence
produced 28 exact matches with the settled live screenshots.

q25415 passed 43 unit tests, the guide and layout checks, and the
standalone phone regression in software Chromium, hardware Chromium
and WebKit. Both browser engines rejected the prior release and matched
the four corresponding live views byte for byte. The nine deployed
asset hashes still match d416730. The test and guide changes needed
no second deployment.

For a physical Safari check, reload /battleworld/, rotate Metal with
Egyptia on the right and inspect the silver surface. Switch to White
& gold and zoom out. Gold should follow the seams through the turn.

### Dec 26 · Battleworld guides and publishing

Build the comparison using the two model generations in
docs/research/battleworld-press. Keep the photographs out of the bundle.
The reader should be able to inspect evidence, try the optional film
mystery, move a section through the imagined shell, and share the view.
See docs/research/battleworld-press-2026-12-26-sample.md for the story.

Split the 48 comics records from the three names in the dialogue. Each
film record now separates the transcript from the reason for choosing
the pin. Six atlas and reference checks passed. Next, gate the film
records on every entrance, integrate the guides and verify a fresh
iframe at an arbitrary camera angle. No deployment yet.

The camera and mystery modules passed 22 tests, including all routes
to the last clue, malformed links and more than 3,000 pan-limit cases.
The mystery starts with an unlabeled pair. The final interview leaves
the setting open. Consent belongs to the reader and is absent from the
URL. Next, attach these modules to the viewer and test the combined
result in both browser engines.

Tested the section plane against the main lip, opposing wall and
three light positions. The section cap starts outside the clouds.
Its face follows the displaced terrain and the vault stays hollow.
The 17 section, light and tile tests passed. In Chromium the phone
and desktop suite passed with the guides, including the original
gold and Metal regression. The free-camera reload differed by 0.005
on a 255-point channel scale. Next, check WebKit, isolated shell
thickness, the generated iframe and the shipped UI before deploying.

### Dec 26 · Guide release candidate

Explore opens Reconstruction, Evidence overlay, Cutaway or The mystery.
The cut stays in model coordinates through a change of finish. Isolate
slice removes the opposite wall and uses a variable inner radius. Our
27.5% per wall is a hypothesis. Spoiler consent belongs to this page
only. Share exports the camera, selected guide state, an article frame,
a PNG of the view, caption and alt text. The frame has a still fallback.

q25760 checked four guides at twelve screen sizes, including landscape
568 × 320. q25761 found no layout faults in six views at 390 and 1280.
q25764 checked corners and all 78 unit tests, generated both terrain
maps and recorded the 13 release hashes in the local evidence directory
.artifacts/battle/atlas/candidate.sha256. q25767 passed Chromium, WebKit
finish coverage and the guide suite on both engines. WebKit navy was
21.2% before and 21.0% after refinement. Free camera reloads changed
mean RGB by 0.005 in Chromium and 0.001 in WebKit on a 255 scale.

Before publishing, recheck the candidate hashes, Worker routes and
d9a64dc1-9189-4bd8-a515-914954379859 at 100%. Sam approved the
Battleworld-only release after checks. Next, verify the deployed files,
the slash redirect, live phone renderings, optional spoilers and the
generated article frame. No other routes or outreach.

q25772 published a043cca as b5dd8809-6325-4198-8276-043614e89fec on
marvelorder-battleworld. Wrangler updated the page, style, script and
four fan renders, reused six files and reported the two Battleworld routes.
The previous version held all traffic before release. Check live traffic,
files, phone browsers and links next.

### Dec 26 · Production guide checks

q25773 confirmed all traffic on b5dd8809-6325-4198-8276-043614e89fec
and all 13 file hashes. q25774 passed the public WebKit and Chromium
finish and guide suites, including the iframe on a separate document,
camera round trips, 320 × 568 and 568 × 320. q25777 matched 14 opening
URLs to the release body and checked the publisher links. All 16 Chromium
captures matched the local files byte for byte.

Use /battleworld/?explore=… with the slash, as the share and embed
controls do. Bare /battleworld redirects with 308. During q25773 an
extra check of /battleworld?explore=cutaway&step=study without that
slash reached a catalog 302. q25777 and curl reproduced it. The exact
route excludes queries and the other pattern starts at /battleworld/.
Cloudflare describes this at
https://developers.cloudflare.com/workers/configuration/routing/routes/#matching-behavior.
A broader wildcard could also intercept catalog URLs. The approved
routes are unchanged. Publisher notes include the slash.

WebKit initially differed on 513 pixels inside the 58-pixel tap ring
on the earlier model. The cursor was over the ring in one run.
q25784 moved the test cursor clear and all 12 guide pairs matched
exactly. The four finish pairs already matched. No runtime change or
second deployment. See docs/research/battleworld-publisher.md for
the openers, screenshots, embed, caption and alt text. For the next
reader study, try the repeated shelf and one uncertainty on a physical
phone. Safari hardware and comprehension with new readers remain
untested. No outreach sent.

## Dec 28 · History and shared views

Back and Forward now restore the requested Battleworld view, including guide and camera state. Run `node build.mjs` in `preview/battle`, then `node verify.cjs --links` and repeat with `--webkit` with Playwright Core and sharp available. Both engines passed four history scenarios plus illustrated sharing, competing readings and spoiler gates on the local minified build. All 78 Battleworld Node tests and 185 project Vitest tests passed. Vitest excludes archived copies under .artifacts. Physical Safari and the live build remain unverified.

## Dec 31 · Doomstadt release candidate

[Open Doomstadt](https://marvelorder.com/battleworld/?city=skyline#doomstadt) with the trailing slash before the question mark. See the [source guide, 17 views, four generated studies and placement research](../docs/research/doomstadt-2026-12-31/). Source photos stay private. The tower, throne room, city and browser shaders are under `preview/battle/doomstadt`. The pin is the fan estimate at 6° E, 26° N. The gallery and three GLB downloads load separately.

Candidate `2fcdf93` includes the Dec 28 history update. q30530 built `preview/battle/dist/v2` with `node build.mjs`. q30546 passed 99 tests. q30532–36 and q30541 passed the local globe, links, finishes and guide checks. q30519–20 recovered from a graphics reset and late textures. q30543–45 and q30548–50 passed mobile, desktop, downloads, gallery and camera checks in Chromium and WebKit. The prepared local visits took 373 ms and 329 ms respectively to the first GPU fence, including the 285 ms globe move. The terrain sample file now has a binary Git attribute so line-ending normalization cannot alter the relief.

q30527 confirmed version `b5dd8809-6325-4198-8276-043614e89fec` on the two routes of `marvelorder-battleworld`. After the layout checks, publish only this Worker with `wrangler deploy --config wrangler.jsonc` from `preview/battle`. Verify the traffic, files and openers, city, gallery and globe on the live site. No catalog changes.

q30538 and q30540 completed the continuous corners checks. q30542 checked the local files and links. q30551–52 found no layout faults on the globe, spoiler choice, open city or gallery at 390 and 1280 CSS pixels. No GitHub push workflow is attached to this page.

### Dec 31 · Live Doomstadt

q30553 rechecked the previous version at 100%. q30554 published the candidate from `b5f2851` as `7fd797de-c317-4b6b-93c0-70c95e8e64ab` on `marvelorder-battleworld`. Wrangler uploaded 46 files and reused 10. It reported only `marvelorder.com/battleworld` and `marvelorder.com/battleworld/*`. Next, check the deployed version, bytes and controls.

q30557 confirmed 100% of traffic on this version. q30558 fetched the 56 files from the public URLs. All 37,186,042 bytes matched the local build by SHA-256. The GLBs had the correct download names and media type, the bare path redirected with 308 and the skyline, dusk, throne and gallery links returned the correct pages.

q30556 (Chromium) and q30559 (WebKit) passed all eight live views in each engine, the spoiler decisions, three downloads, Back and Forward and phone-sized visits. From accepting entry, with the city prepared, the first frame took 332 + 26 ms and 321 + 11 ms respectively. The first number includes the 285 ms zoom. The second measures GPU completion. Mobile emulation used reduced motion. These measurements come from one machine. A physical iPhone remains untested.

q30560–62 and q30564 covered the gallery and live inputs in both engines, including phone, keyboard, history, 15 layouts and cancelling during startup. q30565 and q30567 passed the live globe finishes and guide suite in Chromium and WebKit, including the article fallback. q30589 checked all 59 internal references and confirmed none of the eleven original photo files are in the build, model assets or research folder.

q30570 and q30572 exercised four live visits in each engine. The first three shared one scene, with 173 buffers, 28 textures, 65 vertex arrays, 10 framebuffers and 22 programs each time the city was open. Once back on the globe, the mobile cache released the city after 45 seconds. Seven decoded photos closed, leaving 24 buffers, 8 textures, 7 vertex arrays, 3 framebuffers and 7 programs. The next visit rebuilt the scene once and restored the same counts. This check is now available with `node verify.cjs --city --cache` and optional `--webkit` or `--live`.

q30582 and q30586 passed the new cache test on the local build. q30563 captured the gallery's 3D link before the four samples had settled. q30580 isolated a second difference to a photograph's gold hover outline. The checks now use the same settled view for gallery links and place the cursor in the margin before a scroll. q30588, q30590 and q30591 matched all 32 WebKit captures pixel for pixel between the local and live builds, covering eight city views, the two dusk views, five phone views, the gallery at four widths and its interactive aerial. No runtime changes were needed.

The next useful comparison would be a new front or side view from the film, especially one showing the back of the tower. Use the camera list in the source guide to line up the approach first. Physical iPhone timing remains unmeasured.

## Dec 31 · Adaptive Doomstadt rendering

Doomstadt now uses elapsed time through the existing WebGL fence to choose its resolution during a visit. It starts one tier higher and increases quality during a smooth orbit. Two preview frames after motion inform the final resolution, up to 4K. Four or eight samples refine the view, then drawing stops. The city keeps the prior lower limits after a lost context. The globe, cache lifetime and downloaded models are unchanged.

q30654 passed 105 tests. q30656 and q30658 found no corner issues. q30655 built the page. q30659 and q30661 verified progressive refinement, idle behavior, motion and sharing in Chromium and WebKit. Both reached 1170 × 2532 in an emulated 390 × 844 phone viewport. Desktop WebKit reached 3840 × 2160 throughout. Chromium reached 2718 × 1529 on entry and 3840 × 2160 in the hall. These timings reflect the test host, not physical phone performance.

q30662 found no layout faults at 390 and 1280 px. q30664 and q30665 passed delayed loading, Data Saver and context recovery in both engines. Next, publish only the Battleworld routes over version 7fd797de-c317-4b6b-93c0-70c95e8e64ab and compare the deployed files and browser results.

q30667 published 5bc1d1e as c201a648-a96e-485d-829d-729558e0c724. Only orbit.js changed among the 56 assets. Live verification follows.

q30671 confirmed 100% traffic and q30669 matched all 56 live files. q30668 and q30670 reached 1170 × 2532 on the emulated phone skyline after 691 ms in Chromium and 532 ms in WebKit from the preview. Both reached 4K in the hall. The desktop skyline reached 2752 × 1548 and 3840 × 2160 respectively. q30672 and q30673 passed all eight views, navigation, entry, downloads and mobile checks. From the prepared planet the first frame completed in 373 ms and 327 ms including the camera move. Next useful check is sustained orbit on a physical handset. The browser runs do not measure phone heat or battery draw.

## Dec 31 · Orbit across Doomstadt views and western dusk

Automatic orbit stays enabled when a view or the lighting changes. Motion resumes from the arrival pose after the flight or 240 ms hall fade. Inside, a 0.31 radian arc keeps the camera on the audience side of the dais. Manual control, pausing and sharing still stop orbit. Throne is last in the view strip.

The daytime composition stays unchanged. Dusk uses a west-northwest bearing about 11.5 degrees north of west and elevation 1.6 degrees above horizontal, low enough to set behind the mountains. This is an artistic lighting choice. The sky, reflections, warm light and shadow projection follow that direction. Only a lighting switch requires a fresh shadow pass during a normal orbit. Distant trees drop their baked daytime highlights.

q30694 built the page. q30696 passed 105 tests. q30697 and q30701 passed the Chromium and WebKit city checks including WebGL sunlight and shadow matrix changes, daylight restoration, orbit through the throne room and all eight views. The corner tool rejects HTML as a directory. q30702 and q30703 checked supported files and the associated city stylesheet. Next, verify the updated manual controls and layouts, deploy the Battleworld routes and check the live views.

q30704 and q30706 passed the two input suites and 15 layouts per engine. q30708 found no layout issues on the throne room at 390 and 1280 px. q30705 confirmed the current version is c201a648-a96e-485d-829d-729558e0c724 before publishing.

q30709 published 4d3ee1a as 993b6b25-5774-45f1-8583-2845c258ed3d on the two Battleworld routes. Changed assets are index.html and orbit.js.

q30710 confirmed the [western view](https://marvelorder.com/battleworld/?city=1.16,0.065,2296,0,119,0,24.78&tower=dark#doomstadt) shows the sun just above the ridge, left of the tower. q30711 matched all 56 files. q30712 and q30713 passed the live Chromium and WebKit tests for orbit across views, lighting direction, restored shadows, navigation, mobile layouts and downloads. No release work remains.

## Dec 31 · Remember Battleworld spoiler choices

Until March 31, 2027 at midnight in Tulsa, Show spoilers enables the city, guide and film locations on subsequent visits in the same browser. Only that affirmative choice stores a flag. Hide film spoilers removes it. Keep hidden, Escape and closing the dialog leave the visitor protected. Restricted storage falls back to the current page. Shared URLs do not carry consent.

At 05:00 UTC on March 31 the browser skips the warning for everyone and hides the spoiler switches, with no scheduled deployment. The cutoff is fixed in battle/spoilers.js. Run node verify.cjs --spoilers from preview/battle with the browser dependencies to check both sides of that instant, optionally with --live or --webkit.

q30721 built the page. q30722 and q30723 passed simulated pre-cutoff and post-cutoff checks in Chromium and WebKit. q30724 and q30726 passed links and history, q30727 passed 105 tests. The corner checks q30728 and q30730 covered JS and the associated atlas stylesheet, with no fixable issues. Next, check the prompt layout and guides, publish the two Battleworld routes and repeat the cutoff tests live.

q30729 found no layout faults at 390 or 1280 px. q30732 passed guide navigation and article focus. q30731 confirmed version 993b6b25-5774-45f1-8583-2845c258ed3d before publishing.

q30733 published 6aa8c61 as ce4d7215-f042-48ea-95aa-edb04d5f37f0. Only index.html and orbit.js changed.

q30734 and q30736 passed the live Chromium and WebKit checks immediately before and at the March 31 cutoff, including denial, persistence, revocation, blocked storage and embedded guides. q30735 matched all 56 files. No March deployment is needed.

## Dec 31 · Continuous Doomstadt sunlight

The exterior follows a reversible 1.8 second arc. The sun disc, material highlights, directional light, canopy occlusion and depth camera now use one direction. The palace and peaks no longer have fixed directional accents. The sky, lamps, tower finish and haze blend with the moving sun. Stale pool captures are dropped while lighting changes. Reduced motion, shared stills and direct entries resolve to the selected light immediately. The throne room keeps its own indoor lighting.

q30936 built Battleworld. q30939 passed 107 tests. q30937 and q30942 verified the sun direction against the shadow matrix through the sweep in Chromium and WebKit, including daylight restoration, camera changes and orbit. q30940 checked corners. q30943 confirmed ce4d7215-f042-48ea-95aa-edb04d5f37f0 on the live Worker. Next, finish layout checks, publish only preview/battle/wrangler.jsonc and verify live.

The combined-width ui-check timed out on navigation. q30950 checked the dusk skyline separately at 390 and 1280 px, both clean. q30945 exposed missing timing marks under the spoiler test clock. The shared test helper now pins only Date.now so native performance marks are preserved. q30946 passed touch, keyboard, orbit, zoom and 15 layouts. Publish the cd33523 build to the two approved Battleworld routes and check the served bundles and moving shadow camera.

q30951 published ef68bf5c-ee6c-4c3c-8c84-2398d9664be3 to marvelorder-battleworld. Two changed assets, 54 reused. Verify both JavaScript bundles and the live city.

q30953 matched both deployed bundles. q30952 passed the live Chromium city suite, including 129 aligned shadow matrix observations, daylight restoration, orbit across views and mobile controls. Release verified.

## Dec 31 · Tower and Jewel recording views

Tower places the full monument against the daylight sun. Jewel looks down past the circular lens toward the city. Choose either button or use ?city=tower#doomstadt or ?city=jewel#doomstadt to start an orbit unless reduced motion is enabled. Neither changes the lighting. The other views carry the play state onward, with Throne last. The phone panel uses two rows of five.

q30963 built the revised framing after a first pass cropped the jewel on phones. q30964 passed 107 tests and q30965 checked corners. q30968 checked the direct Tower link, repeated selection of both presets from pause, phone and desktop framing, manual lighting, 15 layouts and touch and keyboard controls. Next verify the WebKit orbit checks and layout scan, then publish the Battleworld Worker if approved.

q30970 found no layout faults at 390 and 1280 px. q30972 passed WebKit across all ten views, automatic orbit, reduced motion, dusk, sharing and history. Deployment pending separate approval.

## Dec 31 · Slow default orbit and persistent view selection

Opening any named city view starts orbit at 0.0000093 radians per millisecond, 30% of the previous rate. Reduced motion and exact camera links start stationary. Play or pause now persists across all ten buttons, including Tower and Jewel. The pressed button follows the last selection through flights, orbits and manual corrections. The shared camera still records the precise angle.

q30984 built the combined camera update. q30987 checked corners and ran the Battleworld tests. q30989 confirmed live version ef68bf5c-ee6c-4c3c-8c84-2398d9664be3. Sam approved publishing both camera changes together after browser checks. Next check the controls and layouts, then deploy only preview/battle/wrangler.jsonc and verify the live orbit.

q30986 passed Chromium controls, 15 layouts, ten views, selected buttons through flight and orbit, pause and reduced motion. q30988 cleared the 390 and 1280 px layout scans. All 107 tests passed. Ready to publish.

q30990 published 15dead0 as version 67a15dd0-b6a3-4556-99da-81e7d594ccb5. Three files changed. Next verify the live build and WebKit controls.

q30991 passed WebKit on the live site, including default orbit, persistent selection, paused changes and all ten views. q30992 matched the production HTML, CSS and orbit bundle. Release complete.
