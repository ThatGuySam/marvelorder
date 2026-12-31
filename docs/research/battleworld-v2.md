# Battleworld · reconstruction notes

31 December 2026 · [Open the globe](https://marvelorder.com/battleworld/) · [Compare all three finishes at four angles](battleworld-v2/turns.jpg)

This fan reconstruction uses one hollow globe. White & gold, Full color and Metal share the same rim, broken plates, supporting ribs and inner wall. Switching finishes leaves the camera, zoom and selected pin alone. The model opens in white and gold with the pins visible. Use the crosshair to hide them.

Every latitude and longitude below describes our model. We use film dialogue for names and comics panels for visual references. The locations on the globe are estimates.

## Release handoff

On 31 December 2026 we added [Doomstadt in 3D](https://marvelorder.com/battleworld/?city=skyline#doomstadt). Select the gold diamond on the globe, then use **Enter Doomstadt** or zoom through the selected pin. The city contains film spoilers. Choose **Gate** to see all four guardians and **Throne** for the interior. [Compare the tower finishes](https://marvelorder.com/battleworld/doomstadt.html#tower) without WebGL or [inspect the evidence, camera positions and geometry](doomstadt-2026-12-31/). See the [live release checks](../../preview/PROGRESS.md#dec-31--live-doomstadt).

On 26 December 2026 we published [the four guides and sharing tools](https://github.com/ThatGuySam/marvelorder/commit/a043cca664a671368099a1760e34d6186fac3e63) to Battleworld. The [release record at a84b992](../../preview/PROGRESS.md#dec-26--production-guide-checks) covers the 13 deployed files and all 32 matching Chromium and WebKit captures. Physical phone checks remain with the device owner.

For a visual review, start with [the comparison](https://marvelorder.com/battleworld/?explore=reconstruction&step=split-50) and [the evidence behind the match](#how-the-views-line-up). For a story, the [publisher guide](battleworld-publisher.md) supplies the embed and stills. Keep the slash in `/battleworld/?…` when sharing a view.

## Explore the reconstruction

[Publisher guide and embed example](battleworld-publisher.md) · [Illustrated comparison](battleworld-press-2026-12-26-sample.md)

- [Reconstruction](https://marvelorder.com/battleworld/?explore=reconstruction) starts with the back of the earlier model. Tap the striped shelf to reveal the current front on the right. Drag or use the arrow keys. Both are our renders. The [fitted angles](#how-the-views-line-up) explain why we now treat the shelf as one feature.
- [Evidence overlay](https://marvelorder.com/battleworld/?explore=evidence) follows three landmarks. Turn the [striped back](https://marvelorder.com/battleworld/?explore=evidence&step=back) to see where we continued the cracks without a matching picture. Hatching is a hemisphere marker. Unstriped features also involve interpretation.
- [The mystery](https://marvelorder.com/battleworld/?explore=mystery) asks first about film spoilers. Follow either clue, compare the reporting, then make a choice. The final interview leaves the answer open. Locations starts with 48 comics records. The [three spoken places](https://marvelorder.com/battleworld/?explore=evidence&step=names) each have a source for the name and a separate explanation for the pin. Consent lasts for that page and never travels with a link.
- [Cutaway](https://marvelorder.com/battleworld/?explore=cutaway) sweeps a plane inward, ending just short of the center. Its percentage tracks the movement of the tool. Switch finishes or orbit to inspect the exposed layers. [Isolate slice](https://marvelorder.com/battleworld/?explore=cutaway&step=study) hides the opposite wall and shows a section through the center. Wall thickness here runs from 20% to 40% of the diameter on each side. Adjusting this sample leaves the globe unchanged. The percentage of open space measures a length along the diameter.

**Share this view** makes a direct link, responsive iframe and PNG with a suggested caption and alt text. Motion resumes from the start for a named event. The link stores a pose for free views. The [browser checks](../../preview/battle/verify-guides.cjs) compare pixels across a fresh load, exercise article focus and check that changing the thickness moves the rock itself. To verify the public release, use `node verify.cjs --live` and `node verify.cjs --live --webkit` in `preview/battle`. Both run the finish and guide tests.

## Resume the lighting review

1. Look into [the main fracture at 2.72×](https://marvelorder.com/battleworld/?view=core) and turn the globe a little in each direction. Watch the two rows of broken columns slide past the amber light. Switch to Metal to inspect the gaps behind them. [Desktop](battleworld-v2/core.png) · [Phone](battleworld-v2/phone-core.png)
2. Open [Full color](https://marvelorder.com/battleworld/?color=1&pins=0) to see a wave of green light cross the fractures. Below 4×, selecting Full color replays the 4.8-second sweep. The steady glow remains after it passes. [Nine frames](battleworld-v2/green.jpg)
3. Open [the night side at 4×](https://marvelorder.com/battleworld/?view=lights) and pinch over the amber chain. At 12×, small branches appear around the brightest points. Move two fingers together to pan. The warmth reflected on the shelf follows the lights. [Night side](battleworld-v2/night.png) · [Phone at 12×](battleworld-v2/phone-max.png)
4. Open [the impact at 7.4×](https://marvelorder.com/battleworld/?view=impact). Watch the tiny flash near the settlements. As the smoke rises, a broad wave crosses the shelf and breaks against the cliff. It travels for 24 seconds. [Twelve frames of the blast](battleworld-v2/blast.jpg)
5. Open [the firebird at 7.4×](https://marvelorder.com/battleworld/?view=phoenix). The wings open over the vent and scatter sparks as the bird banks. Switch to Metal mid-flight to see the light move along the rock. The wings fade within 15 seconds. The wave continues to 30 seconds. [Flight sequence](battleworld-v2/phoenix.jpg) · [Phone at six seconds](battleworld-v2/phone-phoenix.png)

The ⓘ button opens Field notes. Under **Watch a battle**, either link replays the opening strike. You get a moment to see the ground and the settlements before the flash. After its wave fades, battles resume at random points across the visible terrain. Zoom past 4× to see them from other angles. Reduced motion keeps the lighting steady and disables battles.

The [white reference angle](https://marvelorder.com/battleworld/?view=ivory) and [tabletop angle](https://marvelorder.com/battleworld/?view=tabletop) start at estimated camera poses. [Metal from orbit](https://marvelorder.com/battleworld/?view=metal) starts at the standard front. Reset returns to the front at 1×. The images below show only the rendered globe and controls.

[White and gold](battleworld-v2/ivory.png) · [Full color](battleworld-v2/living.png) · [Metal](battleworld-v2/metal.png) · [Tabletop](battleworld-v2/tabletop.png) · [Phone layout](battleworld-v2/mobile.png)

## Matching six references

The same notch may look like dark rock in one view and polished gold in another. The six supplied photographs and paired comparisons stay private. The [release log](../../preview/PROGRESS.md#dec-25--one-shell-three-finishes) records the source changes and checks.

- **1, white globe.** The sphere is roughly 288 pixels across, centered near (345, 195). Its main wound rises from the lower left toward the upper right. A second opening grazes the lower rim. The widest areas have a dark floor with broken reflective edges. The pale crust changes value across broad areas, with the strongest contrast at the faults.
- **2 and 3, paired views.** The object beside the person and the orbital view have similar openings. These composites repeat views, so they supply scale and orientation clues without establishing more sides of the planet.
- **4, wide film capture.** The bright upper left and dark lower right survive a change in crop. The near-black area reads as the night side. Its geography is uncertain.
- **5, color reference.** Approximate center (639, 655), radius 607. The hooked northern gap bends left into a basin. A green projection hangs from its upper lip. The amber pool is left of center. The ribbed band follows the western and lower edges. The east side has scattered points of orange light. The strongest atmospheric edge is cyan.
- **6, close object view.** The reflected bands on the silver shelf, copper shoulder at right and stepped left wall are the useful landmarks. Turning the front about 20° lines up the channel with the metal photograph. The lower end remains hard to place.

### How the views line up

Three independent reviews of the published renders and geometry flagged a second copy of the hooked opening on the reverse, different fracture maps in white and full color, a missing western bay and two pairs of overlapping plate ends. The revised model uses one distance field and one set of raised outlines, with a separate channel for light. Both pairs of plate ends have been merged. The western bay near (−0.72, −0.25) cuts into all three finishes. The reverse continues the smaller faults around the globe. Its land, ice and settlements are inferred.

We tested the proposed rotation against the private originals. The fitted angles are yaw, pitch and roll in degrees. [The camera code](../../preview/battle/framing.js) uses the same values for the reference links and the [comparison tool](../../preview/battle/compare.cjs).

| Photograph | Yaw | Pitch | Roll | Features used to check the fit |
|---|---:|---:|---:|---|
| 1 · White & gold | 11 | 22 | −23 | Dark opening and lower gold seam |
| 5 · Full color | 0 | 0 | 0 | Western ribs, upper hook and amber light |
| 6 · Metal | −20.5 | −3.5 | 3.5 | Dark channel, double reflection and copper shoulder |

### Landmark checks

Fractions run from the left and top of the fitted disc. The aim is to preserve the silhouette and lighting hierarchy across changes of scale.

| Feature | Horizontal | Vertical |
|---|---:|---:|
| Main white opening, lower end | .399 | .743 |
| White opening, upper bend | .729 | .163 |
| Lower gold seam | .684 | .854 |
| Color opening, north elbow | .442 | .155 |
| Projecting green plate | .476 | .316 |
| Amber pool | .365 | .418 |
| Lower end of rib band | .499 | .639 |
| Western sparks | .250 | .828 |
| Tabletop opening, lower bend | .262 | .514 |

### What the video adds

We used yt-dlp to inspect the video without audio. At about 15.19 seconds in the [X clip](https://x.com/victor_von__/status/2135305890001457176/video/1), green light pours down the opening toward its lower end. The [YouTube video](https://youtu.be/22xb36Zd7yE) shows pale uprights around 35.7 seconds and a network of green light across the dark hemisphere near 49.42 seconds. We used the latter as a guide to movement. It is an edited commentary video. The [Reddit link](https://www.reddit.com/r/DoomsdayLeeks/s/UkSmVFfgPg) required an authenticated session and contributed no frames. The viewer draws the globe procedurally. The photos and clips stay outside the build.

### How deep is the opening?

The overhangs and rows of ribs suggest space under the crust. The photographs leave its depth open. We chose a hollow center with a shell 27.5% of a diameter thick on each side. The cavity spans the remaining 45%. We interpret the green light between the fragments as Doom’s magic.

[The cut](../../preview/battle/cavity.js) opens under the rim. [The gallery](../../preview/battle/gallery.js) leaves spaces between the lower stone courses and two irregular rows of supports. Through those gaps the viewer sees the inward face of [the opposite wall](../../preview/battle/vault.js). Light scatters in the mist between the viewer and the far wall. The depth buffer records the rock behind the mist.

In globe radii, the depth test saw a ledge at +0.837, the wall behind the amber source at −0.343 and the center of the far wall at −0.450. Positive values are on the viewer’s side of the center. [The browser test](../../preview/battle/verify.cjs) compares opaque depths, camera matrices and pin positions across finishes at four quarter turns, both fitted angles and Helios at 1× and 6×.

### How the layers work

- [The terrain generator](../../preview/battle/plates.mjs) computes one repeatable set of channels for energy, fracture distance, relief and fine grain. [The raised pieces](../../preview/battle/shards.js) cast shadows. [The finishes](../../preview/battle/finishes.js) give the same edges chipped gold, exposed rock or reflected light on brushed metal.
- [The loader](../../preview/battle/refinement.js) starts with a 1024 × 512 map (1.11 MB). Each value averages one channel of a 4 × 4 block of the 4096 × 2048 map (12.64 MB). Above 460 device pixels of projected radius, capable GPUs load the larger map and blend in its detail over 320 ms. A [browser worker](../../preview/battle/texels.js) unpacks the four fields off the main thread when available. If the worker fails, the viewer reuses the same download. The geometry retains the same heights. A failed request leaves the base and procedural layers visible. Reduced motion skips the fade.
- [The mesh](../../preview/battle/tiles.js) divides the globe into 28 × 14 patches. It skips hidden patches, subdivides the visible ones as the globe fills the screen and blends the new vertices out of their parent triangles. [The material](../../preview/battle/detail.js) computes up to nine bands of relief per visible pixel according to its footprint. Rock, ice and weather stay in place during a pan across the seam or a pole.
- [The night side](../../preview/battle/night.js) has 308 primary lights, 4,177 satellites and 13,749 fine points. The brightest groups follow the photographs. Individual branches and the rear settlements are estimates. Lamps on raised pieces follow the highest triangle at each traced point. They illuminate nearby ridges.
- [The event picker](../../preview/battle/sites.js) samples visible depth on a 64 × 64 grid after the camera settles. Each [impact](../../preview/battle/events.js) stays on its rock during a drag. At most two waves travel together. An incoming beam ends on the sampled ground. An outgoing beam leaves no wave.
- [The firebird](../../preview/battle/firebird.js) is an original effect. Curved strips form the neck, crest, wings and tail. The launch site can shift a short distance to clear a nearby cliff. The strips, light and falling embers follow the globe as it turns. The opening links use a repeatable flight and blast so the timing of texture downloads cannot change the shot.
- [The renderer](../../preview/battle/backdrop.js) can reuse up to 64 MiB of stationary color and depth. On large screens it reduces the cost of soft smoke while keeping the ground, sparks and pressure fronts sharp. Screens beyond the cache limit draw the steady green light and sample a smaller depth pass for placing impacts. If fine detail arrives during a battle over stationary terrain, the renderer updates a soft strip of the cached view at a time. A change of pose or finish refreshes the whole view. During a gesture or texture transition, the viewer keeps the latest camera input and skips intermediate frames while the GPU is busy. It recovers full drawing resolution at rest, up to 2.5× pixel density. The streaming thresholds follow the full resolution throughout.

### When gold or blue covers the globe

[Compare three matching views before and after the fix](battleworld-v2/finishes.jpg). These are renders from headless WebKit at a phone viewport. The original phone photos stay private.

The 4K worker used to ask an image decoder for RGBA or BGRA pixels. In WebKit, it got back color values multiplied by the fourth byte. [WebKit’s decoder](https://github.com/WebKit/WebKit/blob/7040d58fe3bd/Source/WebCore/Modules/webcodecs/WebCodecsImageDecoder.cpp#L111) requests premultiplied pixels. On this globe the fourth byte stores grain. Multiplying the green channel by grain put almost the entire surface inside a fracture. White & gold showed gilt or deep bronze and Metal showed the dark blue of the trench. The raised plates and polar caps use separate rules, which explains why they stayed visible.

The [decoder](../../preview/battle/packed.js) now reads the four fields directly from the PNG that the terrain generator writes. As the bytes decompress, it reconstructs one scanline at a time and writes it into the upload buffer, southern row first for WebGL. The [loader](../../preview/battle/refinement.js) rejects the old worker’s output. If the worker is unavailable, the browser uploads the image directly as it does for the base map.

Run these checks from `preview/battle` with the project dependencies, Playwright Core and matching browser binaries.

- `node build.mjs` generates the complete viewer. `node --test *.test.mjs` checks the four channels, row order, malformed inputs and terrain behavior.
- `node verify.cjs --finishes` runs the four phone captures in Chromium with a simulated premultiplication fault and checks the worker against an independent decode. Chromium uses software rendering by default. The first capture can take over 45 seconds on a shared CPU.
- `HARDWARE=1 node verify.cjs` runs the same checks with the machine’s graphics driver, then exercises both fallback paths and the rest of the viewer.
- `node verify.cjs --webkit` runs the phone regression on WebKit’s own decoder path without simulating the failure. Set `BATTLE_EVIDENCE` to an existing output directory to keep the screenshots.

The test holds the 4K response, rotates to the Metal view and measures the same disc before and after the upgrade. It then switches to White & gold, zooms out to 0.73× and checks two angles. The percentages below count color samples inside 86% of the radius. Each percentage applies to that particular camera angle.

| View in WebKit | Before | After |
|---|---:|---:|
| Metal, dark blue before 4K | 21.2% | 21.2% |
| Metal, dark blue after 4K | 69.8% | 21.0% |
| East side, gold | 86.9% | 9.0% |
| West side, pale stone | 27.7% | 89.5% |

The four channels also matched all 33,554,432 bytes of the independently decoded 4K image. The headless check covers the rendering engine. A physical iPhone can still differ in memory and frame timing.

### Impact scale and timing

[Compare the earlier and revised blasts side by side](battleworld-v2/impact-scale.jpg). The new wave takes 12.6 seconds to reach the ridge that the old one crossed in 6.3 seconds.

We reduced the initial diameter to a quarter of its previous size. At the same site and zoom, the bright area fell from 173,532 to 11,763 pixels. For circles of equal area, that gives a diameter ratio of 26%. We counted pixels that brightened by more than 70 on a 0–255 scale between the frame before ignition and the flash. The slope, nearby lights and finish affect the visible glow.

The column rises to the same height. [The pressure front](../../preview/battle/plasma.js) moves fastest just after ignition, then slows as dust rolls in its wake. It follows the surface and disappears behind high ground. These distances use model units. The references give no reliable conversion to miles.

| Event | Time from impact | What to look for |
|---|---:|---|
| Orange blast | 24 s | An incandescent vent beneath a drifting plume |
| Green blast | 27 s | A green front crossing the rock beyond the smoke |
| Firebird | 30 s | The light climbs with the wings and the front stays on the ground |
| Lightning strike, pressure cone or low beam | 18 s | The wave keeps moving long after the projectile disappears |

## Matched-view review

Run `node compare.cjs INPUT OUTPUT` from `preview/battle` after building with Node 24 or later and making Playwright Core available. INPUT holds the six original photographs. Keep OUTPUT private. The tool renders the four individual views and two crops from each composite. Set `DETAIL=1` for 19 fixed close-ups and `BENCH=1` for orbit, pan and subdivision tests. `HARDWARE=1` selects the machine’s graphics driver.

### Measuring the differences

Average the RGB values in cells about one sixteenth of the projected radius across. Compare cells inside 94% of the fitted radius. The table reports mean absolute channel error on a 0–255 scale. Smaller values indicate a closer match in overall color and lighting. The camera fit affects the score. The photographs give us little information about the far side.

| Photo | View | Earlier fit `f537dd9` | First shared shell | First lighting pass | Current |
|---|---|---:|---:|---:|---:|
| 1 | White and gold | 14.55 | 24.43 | 23.47 | 19.35 |
| 5 | Full color | 13.08 | 19.57 | 18.49 | 17.21 |
| 6 | Metal tabletop | 15.45 | 36.95 | 33.97 | 27.29 |
| 2 | Metal inset | 33.12 | 42.71 | 42.28 | 32.82 |
| 2 | Orbital inset | 21.63 | 27.54 | 26.02 | 24.43 |
| 3 | Metal crop | 33.71 | 38.71 | 37.84 | 32.67 |
| 3 | Orbital crop | 18.76 | 27.58 | 25.85 | 23.93 |
| 4 | Wide orbital crop | 17.88 | 22.05 | 21.78 | 20.79 |

All eight crops improved over the first shared shell. The earlier model matched several photographs more closely in isolation. It highlighted two different fracture maps and placed the tabletop hook on the opposite side. We chose a continuous surface so the viewer can use the scars to navigate. The white upper bend is still wider and more upright than in photo 1. The lower end of the metal opening and the orientation of the copper shoulder are the least certain features.

The 19 close-ups include the lit shelf and the lower gold seam. Moving the camera by one or two pixels gave a worst mean channel difference of 0.219 after compensating for the shift. The two mesh transitions measured 0.0075 and 0.0036. In 31 views, drawing only visible terrain matched all 392 patches pixel for pixel.

We sampled 520 ordinary impacts and 520 firebird launches in each of eight views. All 8,320 sites touched visible rock. On the night side, 390 ordinary impacts and 400 firebird launches fell outside the central quarter of the screen. Looking through the main opening, 269 ordinary impacts and 217 firebirds started on the far side of the center.

For a reproducible look at each effect, `node reel.cjs OUTPUT` renders 192 frames with a fixed camera. The browser test follows both linked blasts through a change of finish, checks that the waves slow down and confirms that each expires on time. The viewer prepares the effects while the high-resolution map loads. The two replays show the terrain for about 0.7 seconds if it is ready. With a slow connection they can launch on the base map after 1.6 seconds. A blend already in progress finishes first. Very late texture uploads can still interrupt a few frames. The phone checks use Chromium emulation and a [WebKit finish test](#when-gold-or-blue-covers-the-globe). Pinch, rotation and frame pacing on physical iPhone Safari still need a device check.

## What belongs where

[Reed’s dialogue](https://thedirect.com/article/avengers-doomsday-ending-explained-secret-wars-battleworld-savage-land-reed-richards) supplies Avalon, the Savage Land and the fighting pits of Helios. We chose a northern shelf, a sheltered notch and a basin with a curved rim. Higher Avalon and Greenland remain separate comics entries.

[Joe Russo’s explanation](https://www.gamesradar.com/entertainment/marvel-movies/avengers-doomsday-post-credits-scene-is-meant-to-tease-the-concept-of-battleworld-in-secret-wars-the-russos-say/) ties the credits sequence to the rule of strength and Jonathan Hickman’s work. The same article identifies Greenland based on the Hulks. [Space](https://www.space.com/entertainment/space-movies-shows/avengers-doomsday-mid-credits-and-post-credits-scenes-explained) interprets the dinosaur setting as the Savage Land. We leave that identification open. [Kevin Feige](https://www.gamesradar.com/entertainment/marvel-movies/kevin-feige-confirms-what-marvel-diehards-already-suspected-avengers-secret-wars-is-set-on-battleworld-if-you-want-spoilers-look-at-the-comics/) discusses the single planet as a setting for different stories.

[Fans compared the gold seams to kintsugi](https://www.reddit.com/r/AvengersDoomsdayFilm/comments/1yqw0ds/battleworld_pfps/). Another [discussion of the credits](https://www.reddit.com/r/AvengersDoomsdayFilm/comments/1ys5tmr/end_credits/) reads the fractured marble as a callback to the Avengers statue in Age of Ultron. These interpretations guided the finish. They do not prove intent. [Murphy’s Multiverse](https://www.murphysmultiverse.com/doomsday-battleworld-secret-wars/) proposes Technopolis for the skyline and explores possible links between Helios and Egyptian mythology. Those connections remain tentative.

The [published comic map index](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) and [Secret Wars wiki table](https://en.wikipedia.org/wiki/Secret_Wars) inform the 41 numbered points. The list distinguishes sublocations and three [older Battleworld references](battleworld-1984.md). Deadpool is an editorial joke in the index, not another geographic domain.

## Pin register

All positions are fan estimates. Positive values run east and north from the center of the starting view.

| Name and reference | Group | Longitude | Latitude | Visual or story cue |
|---|---|---:|---:|---|
| [Avalon](https://thedirect.com/article/avengers-doomsday-ending-explained-secret-wars-battleworld-savage-land-reed-richards) | Doomsday | -43 | 39 | Reed mentions witches in Avalon. We placed them on the misty northern shelf near Higher Avalon, its possible comics counterpart. |
| [Savage Land](https://thedirect.com/article/avengers-doomsday-ending-explained-secret-wars-battleworld-savage-land-reed-richards) | Doomsday | -5 | 21 | Reed describes red inhabitants. We chose the sheltered dark notch between two ledges. The dinosaur in the credits is a clue, but the region remains disputed. |
| [Fighting pits of Helios](https://thedirect.com/article/avengers-doomsday-ending-explained-secret-wars-battleworld-savage-land-reed-richards) | Doomsday | -13 | -9 | Reed names the pits. The curved rim of the basin looks like an arena. The dialogue gives no coordinates. |
| [Greenland](https://youtu.be/4xv8Z0LrlPc?t=777) | Secret Wars · 01 | -65 | 18 | A domain of Hulks on the 2015 map. The comics give it the number 1. |
| [Dystopia](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) | Secret Wars · 02 | 85 | 28 | Broken towers surround the Maestro’s citadel. |
| [Domain of Apocalypse](https://youtu.be/4xv8Z0LrlPc?t=723) | Secret Wars · 03 | 118 | 12 | Broken spires frame a ribbed archway. |
| [Egyptia](https://youtu.be/4xv8Z0LrlPc?t=681) | Secret Wars · 04 | 39 | -18 | A narrow passage winds between mudbrick walls and broken columns. |
| [Technopolis](https://youtu.be/4xv8Z0LrlPc?t=1387) | Secret Wars · 05 | -44 | 13 | Residents depend on armored suits to survive. A futuristic city in the closing montage has prompted comparisons with this domain. |
| [Valley of Doom](https://youtu.be/4xv8Z0LrlPc?t=833) | Secret Wars · 06 | -97 | -17 | A dry channel cuts between sandstone mesas. |
| [Spider-Island](https://youtu.be/4xv8Z0LrlPc?t=845) | Secret Wars · 07 | 146 | 29 | Look up between the office towers toward the orange sky. |
| [The Regency](https://youtu.be/4xv8Z0LrlPc?t=865) | Secret Wars · 08 | 94 | 0 | Billboards line a city avenue. |
| [King James’ England · 1602](https://youtu.be/4xv8Z0LrlPc?t=871) | Secret Wars · 09 | -153 | 36 | Rain falls over the battlements of Windsor Castle. |
| [Weirdworld](https://youtu.be/4xv8Z0LrlPc?t=884) | Secret Wars · 10 | 171 | 8 | Vines trail from the edges of floating islands. |
| [K’un-Lun](https://youtu.be/4xv8Z0LrlPc?t=896) | Secret Wars · 11 | 63 | 49 | Look down into a courtyard framed by terracotta roofs. |
| [Utopolis](https://youtu.be/4xv8Z0LrlPc?t=641) | Secret Wars · 12 | -118 | 30 | Rubble and wrecked cars fill the street. |
| [New Mars](https://youtu.be/4xv8Z0LrlPc?t=907) | Secret Wars · 13 | 131 | -21 | Dust drifts across an open ochre plain. |
| [Doomgard](https://youtu.be/4xv8Z0LrlPc?t=619) | Secret Wars · 14 | -90 | 68 | Red spires rise above the castle walls. |
| [Higher Avalon](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) | Secret Wars · 15 | -23 | 52 | A castle rises from a lake in the green hills. |
| [Arachnia](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) | Secret Wars · 16 | 74 | -19 | A web spans the treetops of a violet forest. |
| [Marville](https://youtu.be/4xv8Z0LrlPc?t=956) | Secret Wars · 17 | -82 | 39 | A brick gateway welcomes visitors to town. |
| [The Eye of Agamotto](https://youtu.be/4xv8Z0LrlPc?t=1393) | Secret Wars · 18 | -54 | -22 | Sheriff Strange watches the domains from this island. |
| [Doomstadt](https://youtu.be/4xv8Z0LrlPc?t=648) | Secret Wars · 19 | 6 | 26 | [Castle Doom and the capital](doomstadt-2026-12-31/) sit above the rift, on the shelf east of Manhattan and southeast of Doomgard. |
| [Manhattan](https://youtu.be/4xv8Z0LrlPc?t=441) | Secret Wars · 20 | -35 | -4 | Two versions of Manhattan share a kingdom after the final incursion. New Attilan floats above them. |
| [The City](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) | Secret Wars · 21 | 107 | 52 | The divided metropolis includes the walled communities of Yinsen City and Mondo City. |
| [The Warzone](https://youtu.be/4xv8Z0LrlPc?t=1065) | Secret Wars · 22 | 148 | -4 | A broken road ends at the Divide. |
| [New Quack City](https://youtu.be/4xv8Z0LrlPc?t=1072) | Secret Wars · 23 | -129 | -12 | Crooked yellow buildings lean over a magenta street. |
| [The Far East](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) | Secret Wars · 24 | 170 | 55 | Red gates trace a path through flowering trees. |
| [Valley of Flame](https://youtu.be/4xv8Z0LrlPc?t=1090) | Secret Wars · 25 | -21 | -35 | Look for the wrecked plane along the jungle river. |
| [The Hydra Empire](https://youtu.be/4xv8Z0LrlPc?t=1100) | Secret Wars · 26 | 42 | 11 | Giant screens overlook the plaza. |
| [2099](https://youtu.be/4xv8Z0LrlPc?t=1115) | Secret Wars · 27 | -62 | -5 | A corporate version of the Avengers operates in a future ruled by Alchemax. |
| [Hala Field](https://youtu.be/4xv8Z0LrlPc?t=1134) | Secret Wars · 28 | 102 | -33 | Aircraft line the field near the palms. |
| [The Monarchy of M](https://youtu.be/4xv8Z0LrlPc?t=1158) | Secret Wars · 29 | -156 | 0 | A dense grid of towers stretches below the aircraft. |
| [Sentinel Territories](https://youtu.be/4xv8Z0LrlPc?t=1174) | Secret Wars · 30 | 12 | -22 | Rows of barracks line the compound roads. |
| [The Wastelands](https://youtu.be/4xv8Z0LrlPc?t=1193) | Secret Wars · 31 | -143 | -34 | A settlement shelters in the wreckage of a giant carrier. |
| [Mutopia](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) | Secret Wars · 32 | 153 | -36 | A garden city curves around a silver spire. |
| [Westchester](https://youtu.be/4xv8Z0LrlPc?t=1229) | Secret Wars · 33 | 23 | 4 | Across the parking lot, look for a cupola above the red roof. |
| [Killville](https://youtu.be/4xv8Z0LrlPc?t=1245) | Secret Wars · 34 | -110 | 6 | A plume rises above the distant skyline. |
| [Arcadia](https://youtu.be/4xv8Z0LrlPc?t=1249) | Secret Wars · 35 | 5 | 63 | A river bends past domes and terracotta rooftops. |
| [Bar Sinister](https://youtu.be/4xv8Z0LrlPc?t=670) | Secret Wars · 36 | -9 | 12 | A colony of Mister Sinister’s clones inhabits this crystalline domain. |
| [Limbo](https://youtu.be/4xv8Z0LrlPc?t=695) | Secret Wars · 37 | 64 | 4 | Red smoke hangs over a broken skyline. |
| [The Deadlands](https://youtu.be/4xv8Z0LrlPc?t=751) | Secret Wars · 38 | -71 | -62 | Pink rock tips emerge from the mist. |
| [Perfection](https://youtu.be/4xv8Z0LrlPc?t=1259) | Secret Wars · 39 | 21 | -68 | Red panels trace the ribs of a curved metal structure. |
| [New Xandar](https://youtu.be/4xv8Z0LrlPc?t=1277) | Secret Wars · 40 | 139 | -64 | Fallen buildings cover the streets. |
| [The Shield](https://youtu.be/4xv8Z0LrlPc?t=1264) | Secret Wars · 41 | 5 | -47 | A wall guards the populated domains against the Deadlands, Perfection and New Xandar. |
| [New Attilan](https://youtu.be/4xv8Z0LrlPc?t=995) | Comics · detail | -34 | 3 | Long banners frame the Inhumans’ fortress as it floats above Manhattan. |
| [Monster Metropolis](https://en.wikipedia.org/wiki/Secret_Wars) | Comics · detail | -30 | -9 | Look beneath Manhattan for a hidden settlement lit by lanterns in the rock. |
| [Earth-1610](https://en.wikipedia.org/wiki/Secret_Wars) | Comics · detail | -42 | -7 | The Ultimate Universe’s Manhattan waterfront and the Triskelion. |
| [Earth-311](https://en.wikipedia.org/wiki/Secret_Wars) | Comics · detail | -145 | 41 | A harbor in the world of Marvel 1602. Compare its timber houses with King James’ England. |
| [Denver](https://youtu.be/4xv8Z0LrlPc?t=358) | 1984 · parallel | -99 | 11 | A neighborhood taken from Colorado. |
| [Magneto’s fortress](https://youtu.be/4xv8Z0LrlPc?t=337) | 1984 · parallel | -163 | -19 | A stronghold on the Plain of Worms. |
| [The Swamp](https://youtu.be/4xv8Z0LrlPc?t=351) | 1984 · parallel | 128 | 34 | Wetlands from the Beyonder’s earlier Battleworld. |
