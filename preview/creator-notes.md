# Creator exports and public-source research

**December 12 update.** Use the [checked outreach guide](../docs/research/outreach-2026-12-12.md) before pitching. The draft below is on hold. The preview mixes release markets and formats, so verify market-specific dates even when selecting Iron Man and Civil War together.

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
- Silent H.264 MP4 at 1920 × 1080 or 1080 × 1920, 30 fps, 12 Mbps target. Choose four, six or ten seconds.
- Select up to 24 releases across phases. The two rails show logos, optional dates and a custom or automatic heading. Titles drop into place before a final hold. The exported artwork includes a MarvelOrder.com watermark. Trailer clips stay in the title sheet.
- Check dates for the intended market. Confirm permission for third-party marks before distribution.

## Integration and validation

The studio calls `prepare(rows, mode)` from site/export.js once per selection, sky or frame change. Its returned function draws any normalized playback position. The final frame supplies the still. The MP4 encoder loads Mediabunny on demand and supplies timestamps frame by frame. The browser needs an H.264 encoder for video. PNG remains available independently. Missing logos fall back to text.

See the [browser checks](README.md#timeline-studio) for local or preview verification. Physical phones and Safari still need testing.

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
