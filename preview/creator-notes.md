# Creator exports and public-source research

**December 12 update.** Use the [checked outreach guide](../docs/research/outreach-2026-12-12.md) before pitching. The draft below is on hold. The preview mixes release markets and formats, and a single export cannot show both Iron Man and Civil War.

Researched 2026-12-12. No outreach, contact collection, copied footage, or private sources. These are editorial-fit suggestions, not endorsements or confirmed interest. Existing timeline order is release order; exports must not be described as an official in-universe chronology.

## Specific outlets and channels

| Outlet / channel | Public evidence and existing format | Suggested Marvel Order asset / angle |
| --- | --- | --- |
| New Rockstars | [Marvel Complete Chronological Timeline! All Loki Branches Breakdown!](https://www.youtube.com/watch?v=BnvEccaC29A), [official channel](https://www.youtube.com/channel/UC7yRILFFJ2QZCykymr8LPwA). Timeline explainer and branch breakdown. | Landscape logo rail as a release-order reference during a narrated explainer; portrait companion showing the surrounding releases. |
| ScreenCrush | [How to Understand the Marvel Cinematic Universe Timeline](https://screencrush.com/how-to-understand-the-marvel-cinematic-universe-timeline/). Its own article introduces a video laying out movies and discussing chronological inconsistencies. | Six-second original logo reveal under a host's release-history explanation; fixed PNG for pausing on neighboring entries. |
| A bit of Everything | [Official channel](https://www.youtube.com/channel/UCWWAgP_xPeTHJm5BS1eqkeg), [The complete cover to cover breakdown of the MCU Timeline book](https://www.youtube.com/watch?v=0VT2GAI3sBY). Channel listing explicitly includes MCU timeline videos. | A clean release-order comparison insert alongside the creator's story-order research. Strong specialist fit; preserve the distinction between the two orders. |
| GamesRadar+ | [Marvel timeline: movies and TV shows in chronological order](https://www.gamesradar.com/mcu-timeline-marvel-movies-tv-shows/). Long-form chronological reference guide. | A landscape still that links to the interactive release timeline as a complementary view. |
| Radio Times | [Marvel movies in order](https://www.radiotimes.com/movies/marvel-movies-order/). Guide compares chronological and release orders. | A crisp release-order illustration or portrait carousel panel explaining a phase transition. |
| Rotten Tomatoes editorial | [Marvel Movies in Order: MCU Chronological & Release Order](https://editorial.rottentomatoes.com/guide/marvel-movies-in-order/). Guide covers both orders and organizes releases by phase. | Phase-focused landscape illustration with the visible site watermark and adjacent releases. |

Evidence limit: article pages were readable through public web retrieval. YouTube search listings supplied channel/video metadata; direct retrieval returned a minimal shell for New Rockstars and an error for the A bit of Everything video. Video contents were not watched. No audience-size, contact, licensing, or partnership claims were verified.

## Formats to make now

- Landscape PNG: 3840 × 2160 (16:9), suitable for video inserts, editorial illustrations, and social posts.
- Portrait PNG: 2160 × 3840 (9:16), suitable for a full-screen social still or a carousel source panel.
- Landscape / portrait video: 1920 × 1080 / 1080 × 1920, six seconds, nominal 30 fps, requested 14 Mbps, silent. Layer creator narration separately.
- Composition: selected title plus up to two supplied neighbors on each side; current logo assets, local dust texture, release dates, phase labels, and a persistent `marvelorder.com` watermark. Portrait alternates logos around a vertical rail; landscape uses a horizontal rail.
- Original motion: staggered cubic ease-out logo entrances and restrained sinusoidal drift. Background, date labels, and watermark are drawn by this module. No trailers, film clips, channel branding, audio, or copied title sequences.
- Keep the watermark visible when placing the asset in an edit. The footer identifies a fan-made guide and says dates may change. Existing Marvel logos remain third-party marks; a watermark does not establish a license or official affiliation.

## Integration contract

```js
import { exportTimeline } from './export.js';
await exportTimeline({ rows, index, video, portrait, onProgress: message => { /* update dialog status */ } });
```

`rows` is the entire currently displayed ordered record list; `index` is the center position (rounded and clamped). The function snapshots presentation fields without changing records. `r.logo` should be a same-origin absolute path such as `/logos/example.webp`; `r.box` optionally contains `[sourceX, sourceY, width, height, brightness]`. Phase 7 means Upcoming; phase 8 means Mutant Saga. Bebas must be declared in the page's loaded font styles. `/dust0.webp` is the only background asset.

The promise resolves after requesting a download, not after a user saves it. File names include `marvelorder`, the selected title, orientation, and actual file extension. `onProgress(string)` reports preparation, rendering, recording percentages, encoding, fallback, and download initiation. Catch errors and show `error.message` in the supplied dialog. Disable the export controls while pending; a module-level guard also rejects simultaneous exports.

Codec selection probes MP4/H.264, WebM/VP9, WebM/VP8, then generic WebM/MP4 with `MediaRecorder.isTypeSupported`. Unsupported recording or absent `captureStream` downloads the 4K PNG and reports that fallback explicitly. Encoding failures throw an actionable error. Keep the tab visible during recording; switching away cancels with a retry message. A watchdog bounds recording time. Recorder streams, animation frames, listeners, canvas buffers, and download URLs are cleaned up.

Missing or cross-origin logos become readable title text; a missing dust texture retains the gradient and stars. Font failure throws instead of exporting substitute typography. Invalid crop bounds use the complete image. Asset loading is bounded to 12 seconds. PNG output resolution is independent of display pixel ratio; logo detail remains limited by the checked-in source resolution. No extra libraries or live data APIs are used.

Browser API references: [canvas captureStream](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream), [MediaRecorder.isTypeSupported](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/isTypeSupported_static). A positive codec probe does not guarantee encoding resources; actual frame rate and bitrate depend on the browser/device. Some browsers may restrict download behavior after asynchronous work; the promise cannot prove a file was saved.

## Validation and handoff

Only `preview/site/export.js` and this document are owned by this task. No commits or deployments. Lightweight syntax and mocked browser-API checks cover PNG sizes, portrait layout, watermark and phase text, crop use, missing assets, video fallback, codec extension, stream cleanup, observer exceptions, and validation errors. Syntax check (`node --input-type=module --check`) and mocked API checks passed. Generic corner check passed through mq2 job `q8798`: one file, zero fixable errors, zero informational findings. `git diff --check` passed for the assigned paths. No real browser, visual inspection, device encoding, or download test was performed; the coordinator should verify those during integrated dialog testing, especially Safari MP4 and mobile portrait export.

## Outreach routes reviewed December 12, 2026

Desk research only. No messages sent. The order below reflects editorial fit and how directly the route reaches the right person. No inbox delivery or open DMs verified.

1. **ScreenCrush**. Email staff@screencrush.com, asking for the video producer. Their [MCU timeline explainer](https://screencrush.com/how-to-understand-the-marvel-cinematic-universe-timeline/) lists the staff inbox in the footer. Offer a six-second landscape example comparing theatrical release order with the dates mentioned in Civil War.
2. **Radio Times**. [Patrick Cremona](https://x.com/Patcrem94) co-wrote the [watch guide](https://www.radiotimes.com/movies/marvel-movies-order/) with Molly Moss. The [masthead](https://www.radiotimes.com/about/) lists his X account. Reply once to a relevant post asking where to send a matching release-order graphic. Alternatively ask [Reader Services](https://www.radiotimes.com/contact-us/) at feedback@radiotimes.com to forward to the film desk.
3. **New Rockstars**. The [show notes](https://podcasts.apple.com/gb/podcast/spider-man-brand-new-day-update-doomsday-news-sneak-peek/id1460168984?i=1000770625085) list business@nrdigitalstudios.com for business inquiries. Ask for the producer who handles graphics for Erik Voss and Jessica Clemons. Explicitly say whether this is an unpaid resource offer. Show releases around Doomsday.
4. **A bit of Everything**. Check the [channel](https://www.youtube.com/@AbitofEverything4U) for a business address. None verified. Ask in the [official Discord](https://discord.com/servers/1059457226252746803) where feedback requests belong if rules permit. Ask how the creator would visually distinguish release dates from story order. Avoid unsolicited promo links.
5. **GamesRadar+**. Use news@gamesradar.com for a timely tip tied to a confirmed schedule change. Their [pitch guide](https://www.gamesradar.com/gamesradar-pitching-guidelines-how-to-pitch/) distinguishes tips from freelance submissions. Reference the [watch guide](https://www.gamesradar.com/how-to-watch-marvel-movies-in-order-mcu/) and give the source for the change and one updated graphic.
6. **Rotten Tomatoes**. [Alex Vo](https://editorial.rottentomatoes.com/author/alex-vo/) wrote the [guide](https://editorial.rottentomatoes.com/guide/marvel-movies-in-order/). No direct pitch route verified. The [help desk](https://www.rottentomatoes.com/help_desk) is for support and press inquiries. Wait for an introduction or a public request.

### First message

Send one personalized email before local noon with one public sample link. Follow up once after five days if you have something useful to add. See [Muck Rack's 2026 journalist survey, page 36](https://media.muckrack.com/documents/State_of_Journalism_2026_1.pdf#page=36). This is general journalist guidance. Creator preferences may differ.

Subject — Six seconds of MCU release dates for ScreenCrush

Hi ScreenCrush team,

Your MCU timeline explainer points out how confusing Vision’s “eight years” line can be. I built Marvel Order, an independent release calendar. Here’s a six-second clip showing the gap between Iron Man and Civil War as audiences experienced it.

[Public sample link]

Would a version covering a different run of films help with an upcoming breakdown?

Sam

Before sending, make that specific sample using the Marvel Studios filter, check the dates and link on mobile, label it release order, and keep third-party logo rights separate from permission to use the layout.

### Muck Rack figures to keep

[Muck Rack, State of Journalism 2026, page 36](https://media.muckrack.com/documents/State_of_Journalism_2026_1.pdf#page=36) summarizes eight years of surveys. Individual email was preferred by 62%, under 200 words by 69%, and before noon by 78%. Half favored one follow-up and 51% indicated a three-to-seven-day interval. Half had no day preference. Use the recipient’s local time and published instructions. These are preferences among journalists, not response-rate predictions or evidence of what any specific creator wants.
