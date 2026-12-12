# Three search and answer-engine opportunities for Marvel Order

Research date: December 12, 2026. Recommendation: publish a tightly scoped Doomsday catch-up guide first, improve the existing MCU order page for first-time viewers second, and add an X-Men continuity guide third. These are editorial priorities based on observed questions, existing coverage and competition, not estimates of search volume or promises of rankings.

## Evidence and current coverage

Existing assets inspected:

- `src/pages/marvel-cinematic-universe-movies-in-order.astro` and `src/pages/marvel-cinematic-universe-in-timeline-order.astro` already expose release and timeline lists. Their page bodies instantiate `ListingRow`; they do not author a beginner decision, spoiler policy or rationale for skipping titles. Both pass a title but no custom description to the layout.
- `src/pages/en/avengers-doomsday-1003596.md` contains synopsis, release metadata and a TMDB JSON block, but no catch-up guidance. Individual X-Men records exist, including `x-men-36657.md`, `x-men-first-class-49538.md` and `x-men-days-of-future-past-127585.md`; records alone do not explain viewing order.
- `src/pages/stories/no-way-home-watch-list.md` and `she-hulk-watch-list.md` demonstrate curated lists, but use `src/layouts/list-story.astro`, an AMP story layout. The No Way Home file has a copied She-Hulk introduction and spoiler-heavy descriptions. It is not an appropriate source for a spoiler-free guide without rewriting.
- `docs/plans/growth-prep-guides.md` already proposes HTML guides. This memo narrows that broad plan using current discussion evidence; its March publishing sequence is not a December release schedule.
- `preview/document.js` and `preview/src/pages/[...path].astro` already render an HTML directory alongside the canvas. Do not describe the preview as canvas-only. Its generated phase/title pages still lack the editorial decisions below. Preserve existing routes during any rollout; see `docs/research/search-migration-2026-12-12.md`.

Live extraction of the [homepage](https://marvelorder.com/) and [MCU order page](https://marvelorder.com/marvel-cinematic-universe-movies-in-order/) showed navigable catalog content. It also exposed stale navigation descriptions placing Phase Five's end in 2024 and Phase Six's end in 2025. Correct those statements when implementing the relevant guide so adjacent copy does not undermine trust. These observations do not establish indexation, traffic or JavaScript-disabled visual behavior.

Search sample used the web search tool, not a direct browser or a signed-in Google SERP. Queries included `Avengers Doomsday what to watch before essential movies reddit`, `Marvel movies release order chronological first time spoilers reddit`, `X Men movies watch order timeline confusing reddit`, `site:reddit.com/r/marvelstudios "first time" "post credit" "chronological"`, and official-domain follow-ups. Results below are sampled competing answers, not measured Google positions.

| Rank | Page opportunity | Why this order | Main risk |
| --- | --- | --- | --- |
| 1 | What to watch before Avengers: Doomsday, by prior viewing and available time | Explicit time-pressure questions and an imminent officially dated release; strongest immediate intent | Short launch window and conflicting prerequisite claims |
| 2 | First-time MCU order with spoiler-safe credits guidance | Recurring beginner confusion; improves an established URL and remains useful beyond one release | Strong broad-query competitors; needs a specific practical advantage |
| 3 | X-Men viewing order with clearly separated continuity branches | Direct discussion about where to go after First Class; strong match to the site's timeline assets | More continuity interpretation and editorial effort |

## 1. Doomsday catch-up: prior viewing, time budget and evidence

**Demand.** The [minimal Doomsday watchlist discussion](https://www.reddit.com/r/AvengersDoomsdayFilm/comments/1yi6p3m/minimal_doomsday_watchlist/) asks for the smallest catch-up commitment, distinguishes previously watched projects and asks where recaps suffice. Its replies give conditional, conflicting advice. This supports an audience-specific decision aid, not a universal number of required movies.

**Competitor comparison.** [GamesRadar's prep guide](https://www.gamesradar.com/entertainment/marvel-movies/what-to-watch-before-avengers-doomsday/) separates a reported director recommendation from a longer watchlist. [MarvelWatchOrder's prerequisite hub](https://marvelwatchorder.com/do-i-need-to-watch/) gives title-level verdicts, skip alternatives and a runtime estimate. They disagree on which titles are essential. A generic list or FAQ would duplicate existing answers. The opening is an explicit explanation of who each recommendation is for, its evidence and its cost in time.

**Official boundary.** Disney's [Countdown to Doomsday guide](https://www.disneyplus.com/explore/articles/countdown-to-avengers-doomsday), revised November 25, provides a themed promotional collection and confirms December 18, 2026 theatrical release. It features X-Men/X2, Avengers films and multiverse material. Inclusion in that collection does not establish a mandatory prerequisite or prove a plot dependency. Marvel.com title and watch-guide pages could not be retrieved; the director interview underlying the competitor claim was not independently verified. Do not publish its two-title recommendation as a verified Marvel requirement.

**Specific output.** Proposed source `src/pages/guides/what-to-watch-before-avengers-doomsday.md`; canonical `/guides/what-to-watch-before-avengers-doomsday/`. Suggested title: “What to Watch Before Avengers: Doomsday”.

- Open with a short answer explaining that the best catch-up path depends on prior viewing; show an explicit spoiler policy and dated evidence boundary.
- Supply three clearly labeled paths: newcomer, returning after Endgame, and already caught up through the recent MCU films. Within each, provide the shortest editorial recommendation and optional expansion. Do not invent a guaranteed minimum before checking the underlying evidence.
- Publish an HTML table with order, film/season, verified runtime, spoiler-free reason, recommendation tier and source. Compute total minutes from checked-in verified values; display unknown totals honestly. Distinguish a series from its seasons and recap duration from full viewing time.
- Give anchor answers to “Do I need Loki?”, “Do I need all the X-Men films?” and “Can I skip the Disney+ shows?”. Separate official collection membership, confirmed character connections and editorial opinion. Keep plot explanations behind an explicit spoiler boundary.
- Link from the existing Doomsday title page and relevant phase page; link outward to the official collection and inward to the MCU and X-Men guides. Preserve the existing title URL.

**Google and agent value.** Targets `what to watch before Avengers Doomsday`, `minimal Doomsday watchlist`, and `Doomsday catch up after Endgame`. Stable headings and visible evidence let an assistant answer a constrained request such as “I saw Endgame and have one weekend” while retaining the recommendation's assumptions. The same HTML must serve readers and agents.

**Measurement.** Record a launch baseline, then daily through December 25 because December 18 is close. Track non-brand query impressions/clicks and canonical indexation for this page, plus `guide_to_title_click / guide_view` by selected path. Compare pre-release and post-release windows separately. Test five fixed assistant prompts, including a newcomer, an Endgame returner, a time-limited viewer, an X-Men question and a no-TV question. Record citation URL, factual errors and whether viewing assumptions survive. Initial acceptance: all five answers preserve the page's evidence boundary when directly retrieving it; discovery/citation is a separate observed outcome. No traffic target is defensible without a baseline.

## 2. First-time MCU order with spoiler-safe credits guidance

**Demand.** In [First time MCU watcher](https://www.reddit.com/r/marvelstudios/comments/1sctg1w/first_time_mcu_watcher/), the original question asks what can be skipped. Replies repeatedly recommend release order and describe the inconvenience of deferring credit scenes during a chronological watch. [Order for watching full Marvel collection?](https://www.reddit.com/r/MCU_Timeline/comments/1wt54hy/order_for_watching_full_marvel_collection/) independently surfaces the same beginner/chronological distinction. These are qualitative intent signals, not representative audience research.

**Competitor comparison.** [TechRadar's order guide](https://www.techradar.com/how-to/how-to-watch-the-marvel-movies-in-order) already explains why release order suits newcomers and offers chronological and release lists. Merely adding “best for beginners” will not differentiate Marvel Order. Supply an actionable credits policy and a resumable, spoiler-safe list rather than another broad explainer.

**Official boundary.** Disney's [release-order guide](https://www.disneyplus.com/explore/articles/marvel-movies-in-order), revised November 25, explicitly welcomes first-time viewers and starts with Iron Man. Its list is scoped to Disney+ availability and forthcoming films; do not treat omissions as proof a film is outside MCU continuity. The choice of “best” order and scene-deferral advice remain editorial decisions.

**Specific output.** Enhance existing `src/pages/marvel-cinematic-universe-movies-in-order.astro` at its current canonical URL. Suggested title: “Marvel Movies in Release Order: First-Time Watch Guide”. Do not create a competing second release-order list.

- Add a concise recommendation before the list: start with Iron Man for release order; choose timeline order for a different viewing experience. Explain scope: movies only by default, shows as an explicitly selected extension, unreleased titles separate.
- Add a release-versus-timeline decision table and a spoiler-free credits policy. For an optional chronological path, use instructions such as “defer this credits scene until after [title]”; never explain the character death or reveal the scene being avoided. Verify each instruction before publication.
- Expose a numbered HTML movie list and stable title links without hydration. Provide optional local progress persistence and a printable checklist from the same checked-in list, not a separate manually maintained ordering.
- Link the chronological page back to this recommendation and link relevant guide/title pages into it. Give this page a unique description rather than the generic site fallback.

**Google and agent value.** Targets `Marvel order for first time viewers`, `Marvel release order no spoilers`, and `Marvel chronological order post credit spoilers`. An assistant can cite a clear recommendation and return a safe next title rather than extracting synopsis spoilers from the catalog.

**Measurement.** Compare the 28 days before the edit with days 29–56 afterward, keeping country/device and beginner-query filters consistent. Track query impressions/clicks/CTR, chosen canonical and `next_title_click / guide_view`; annotate the Doomsday release as a major confounder. Test five fixed agent tasks: starting title, release-versus-timeline choice, next title after a given film, deferred credits instruction and movies-only scope. Acceptance: 5/5 match the checked-in guide and reveal no plot outcomes. Measure actual search citations separately. Keep or revise based on qualified traffic and progression rather than raw page views alone.

## 3. X-Men order with continuity branches and a newcomer path

**Demand.** [Help catching up on X-Men movies](https://www.reddit.com/r/marvelstudios/comments/1w9npr5/help_catching_up_on_xmen_movies/) describes starting with First Class and not knowing what to watch next before Doomsday. Replies favor release order, while the question seeks story continuity. The mismatch is exactly what a labeled branch explanation can resolve.

**Competitor comparison.** [Radio Times](https://www.radiotimes.com/movies/scifi/x-men-movies-order/) already publishes release, chronological and alternate-timeline lists; [JustWatch](https://guides.justwatch.com/us/x-men-movies-in-order) supplies release/chronological guidance and US streaming availability. A branch diagram alone is not a unique contribution. Marvel Order should connect a spoiler-free viewing recommendation to precise edition handling and clearly marked uncertainty, with a text equivalent for every visual branch.

**Official boundary.** [20th Century Studios' Days of Future Past page](https://www.20thcenturystudios.com/movies/x-men-days-of-future-past) confirms that the film spans two time periods and joins the original cast with their younger selves. It also supplies a 131-minute runtime and May 23, 2014 release date. It does not validate every fan continuity reconstruction, a single exact timeline, or every Fox film as Doomsday homework. Disney's Countdown collection above provides the narrower official X-Men/X2 connection.

**Specific output.** Proposed source `src/pages/guides/x-men-movies-in-order.md`; canonical `/guides/x-men-movies-in-order/`. Suggested title: “X-Men Movies in Order: Release Order and Timeline Branches”.

- Default to a newcomer release-order list; offer a separate chronological interpretation with the continuity reset clearly explained and spoilers explicitly marked.
- Include a readable HTML branch table beside any diagram: film, release date, viewing position, continuity label, uncertainty note and source. Keep animation such as X-Men '97 separate from the live-action film sequence.
- Explain theatrical versus Rogue Cut as editions of Days of Future Past, not two required sequential movies. Resolve the existing duplicate Rogue Cut observations by stable media identity before reusing them; never dedupe solely on a title string or invent a cross-id equivalence without evidence.
- Answer “What comes after First Class?”, “Where does Logan fit?” and “Do I need all X-Men before Doomsday?” with separate viewing-order and story-time answers. Link into the Doomsday page for that release-specific recommendation, avoiding two divergent homework lists.
- Add links from the existing X-Men, First Class and Days of Future Past records. Do not add live streaming lookup dependencies; link to a region-specific provider guide if needed and avoid evergreen availability promises.

**Google and agent value.** Targets `X Men movies order after First Class`, `X Men timeline explained`, and `X Men Rogue Cut watch order`. A visible branch table lets an agent distinguish release chronology, narrative chronology, editions and animation without flattening them into one sequence.

**Measurement.** Use the same 28-day baseline and days 29–56 comparison, segmenting X-Men queries from Doomsday queries. Track canonical indexing, non-brand clicks and `xmen_title_click / xmen_guide_view`. Test five agent prompts covering First Class, Logan, theatrical/Rogue Cut, animation separation and Doomsday prerequisites. Acceptance: all five distinguish viewing order from story time and none double-count an edition. For site search, compare the proportion of X-Men searches followed by another reformulated search, if event collection exists; do not claim this measurement is currently available.

## Shared delivery and measurement requirements

All proposed guides should have useful server-rendered HTML, a descriptive heading, absolute canonical URL, distinct description, visible source links, author/editor and a truthful last-verified date. Link from the existing catalog, include only canonical indexable URLs in the sitemap, and verify robots/meta/header controls on the final host. A preview canonical alone does not establish production indexability. Add structured data only when it accurately represents visible content; do not expect markup to create authority or guarantee a search feature.

[Google's current AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), last updated December 2, emphasizes useful original content and normal SEO foundations. It states that Google Search ignores llms.txt for visibility/rankings. It also documents Search Console inclusion controls and generative-AI reporting. Check the property's actual settings and available reports before promising either eligibility or a particular measurement. Do not prioritize an AI-only duplicate page or llms.txt over these three content outputs.

For each page, capture a fixed query and prompt set at launch, day 14, day 28 and day 56. Record date, locale, engine/model, prompt, answer, citation and errors; count `answers citing canonical / answers tested`. Separate direct retrieval accuracy, search discovery, agent citation and referral visits. An answer with no click may still be useful; agent referral counts miss zero-click answers. Repeated checks are proposed experiment work, not an automation or recurring owner obligation created by this memo. Once accepted, keep static guides useful when nobody updates them; date uncertain statements and omit unsupported new dependencies rather than creating a review queue.

## Checks and limitations

- Read repo source and existing growth/migration plans; retrieved live Marvel Order pages, competitor pages, Disney/20th Century sources and Google documentation through the web tool. No direct browser, containers, build, test runner or other heavy job was launched; mq2 was therefore unnecessary for this research-only change.
- Marvel.com requests for the Doomsday title, watch guide and MCU timeline guide returned tool errors. No bypass was attempted. Accessible Disney and 20th Century primary evidence is used within its stated scope. The machine rules warn Reddit is blocked locally; the web tool successfully returned the linked threads, so no local Reddit fetch was needed.
- Some Reddit search timestamps and opened-page relative ages disagree. This memo relies on their question content, not exact posting dates, vote totals or claimed trend growth. Search results are volatile and not an exhaustive competitor census.
- No Search Console, analytics, backlink export, Google Keyword Planner or authenticated agent-search performance was available. No numerical demand, keyword difficulty, rank positions, traffic lift, citations or conversion outcomes were measured. Ranking the opportunities is judgment supported by the linked evidence.
- No Lighthouse, rendered browser test, full crawl or deployment validation was performed. Future implementation checks must verify no-JavaScript content, link resolution, canonical/sitemap consistency, runtime arithmetic, spoiler policy and appropriate build checks through mq2. This memo itself needs only document/path/whitespace checks, not an application build.
