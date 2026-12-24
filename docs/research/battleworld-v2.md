# Battleworld · reconstruction notes

24 December 2026 · [Open the globe](https://marvelorder.com/battleworld/)

This is a fan reconstruction. Every longitude and latitude below describes our model. No film coordinate is known. A film mention establishes a name, a comics panel establishes a visual precedent, and neither establishes a pin position. Selecting a point rotates the globe at the current scale. Use the crosshair to hide the pins.

[White and gold](battleworld-v2/ivory.png) · [Full color](battleworld-v2/living.png) · [Phone layout](battleworld-v2/mobile.png)

## Resume the lighting review

On 24 December 2026, the [live globe](https://marvelorder.com/battleworld/) shipped from `bf92983`. The [release log](../../preview/PROGRESS.md) records the production file checks and the phone and desktop browser tests. The screenshots above predate this lighting pass.

- Start with the [matched camera views](../../preview/battle/compare.cjs) and [review procedure](#matched-view-review). The six original photos and the comparison boards stay private.
- For the tabletop angle, inspect [plate outlines and bevels](../../preview/battle/shards.js) and [atmosphere and reflections](../../preview/battle/surface.js). Preserve the [Helios alignment test](../../preview/battle/verify.cjs) across finishes.
- For motion, compare the [fixed sequence](../../preview/battle/reel.cjs) with [live events](../../preview/battle/events.js) and the [fire, pressure and light shaders](../../preview/battle/plasma.js). Zoom past 4× with reduced motion off.

The 24 December still review scored the white, orbital and tabletop views 8.5, 7.5 and 6.5 out of 10. Overall resemblance rose from 7.2 to 7.5 between `915ab44` and `bf92983`. Effects fell from 7.5 to 7. The second pass kept the broken pressure fronts because the earlier cone looked like wire. The gold discharge and optic beam still looked geometric.

Next, check the seven effects in motion on iPhone Safari. For the tabletop comparison, try warmer reflected light and a softer cyan rim at the same camera angle before changing the geometry.

## Matching six references

- **1, white globe.** The sphere is roughly 288 pixels across, centered near (345, 195). Its main wound rises from the lower left toward the upper right. A second opening grazes the lower rim. The widest areas have a dark floor with broken reflective edges. The pale crust changes value across broad areas, with the strongest contrast at the faults.
- **2 and 3, paired views.** The object beside the person and the orbital view have similar openings. These composites repeat views, so they supply scale and orientation clues without establishing more sides of the planet.
- **4, wide film capture.** The bright upper left and dark lower right survive a change in crop. The near-black area reads as the night side. Its geography is uncertain.
- **5, color reference.** Approximate center (639, 655), radius 607. The hooked northern gap bends left into a basin. A green projection hangs from its upper lip. The amber pool is left of center. The ribbed band follows the western and lower edges. The east side has scattered points of orange light. The strongest atmospheric edge is cyan.
- **6, close object view.** A teal opening turns under overlapping silver slabs. Repeating steps appear along the inner left wall. This suggests structural ribs beneath the rocky surface. The object may represent a different state of the planet. We use it for interior detail only.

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

### How the layers work

1. The surface generator samples a unit sphere in three dimensions. A fixed seed fixes the geography across reloads. The paths for the two reference images combine into one displacement field. Both finishes use the same vertices, projection and rotation. The rear uses the tabletop object as an invented continuation. Its orientation is unknown.
2. A 4096 × 2048 texture carries two distance fields, broad terrain and fine fracture relief. The mesh displaces vertices radially. The recessed area has a connected floor with sloping sides. Eleven separate sections of crust extend over the floor, with bevels and visible undersides. The reverse includes an inferred teal channel and stepped overlapping metal panels.
3. The material uses the relief gradient for small-scale lighting. The white finish concentrates gold flecks on the lip, then falls toward bronze in deep areas. In color the same detail becomes ice, rock, water, cloud streaks and the band of ribs.
4. The rim, sun angle and dark-side specks depend on the viewing angle. Rotation moves the landscape under the light. The colors are interpretive because the reference captures have different exposure and compression.
5. Past 4× magnification, random paths animate thick blue strikes, violet branch networks and gold braids. Green or orange blasts throw particles radially. A sequence of sound rings travels into a detonation. Red beams choose a length and elevation, with low shots producing an impact. Reduced motion suppresses these events. The events have no assigned character or canonical battle site.

## Matched-view review

The local comparison tool takes an attachment directory and a private output directory. Run `node compare.cjs INPUT OUTPUT` from preview/battle after building with Node 24 or later and making Playwright Core available. It renders four individual photographs and two crops each from photographs 2 and 3. Each pair uses a fitted center and radius from the input, with camera rotation estimated from the visible landmarks. It does not solve for the original lens. Keep the supplied photographs and comparison boards outside the public build.

| Review | Observed gap | Change and remaining uncertainty |
|---|---|---|
| White artwork | The original opening measured roughly 24–35 px across against 8–18 px in the first render. The grey recess read as gold. | A wider trough, shadowed left plate and chipped outer edge replace the thin seam. The left plate still has more visible fragments than the artwork. |
| Color screen grabs | The old shelf hugged the sphere. The interior was a radial fan. | Raised wedges expose vertical faces. The central pool is smaller, with ribs confined to sections of the wall. Fracture depth and the underside shapes remain estimates. |
| Tabletop object | The earlier globe had no overlapping silver panels or hooked channel. | The far side now has a narrow outer rim, teal bed and stepped armor. Placing this view opposite the orbital view is an artistic decision. |
| Helios toggle | Two different distances displaced the vertices. | The test writes fragment depth into RGB and compares opaque passes, camera matrices and viewport in both finishes at initial scale and 5.96×. The transparent atmosphere is excluded. |

For a closer look at effects, `node reel.cjs OUTPUT` renders 168 review frames at a fixed perspective with each event selected in turn. The live view chooses events and directions randomly.

## What belongs where

[Reed’s dialogue](https://www.cinemablend.com/movies/avengers-doomsday-made-reference-credits-scene-you-might-have-missed-savage-land) supplies Avalon, the Savage Land and the fighting pits of Helios. Our placement uses cloud cover, a green projection and a copper-colored hollow. Higher Avalon and Greenland remain separate comics entries.

[Joe Russo’s explanation](https://www.gamesradar.com/entertainment/marvel-movies/avengers-doomsday-post-credits-scene-is-meant-to-tease-the-concept-of-battleworld-in-secret-wars-the-russos-say/) ties the credits sequence to the rule of strength and Jonathan Hickman’s work. The same article identifies Greenland based on the Hulks. [Space](https://www.space.com/entertainment/space-movies-shows/avengers-doomsday-mid-credits-and-post-credits-scenes-explained) interprets the dinosaur setting as the Savage Land. We leave that identification open. [Kevin Feige](https://www.gamesradar.com/entertainment/marvel-movies/kevin-feige-confirms-what-marvel-diehards-already-suspected-avengers-secret-wars-is-set-on-battleworld-if-you-want-spoilers-look-at-the-comics/) discusses the single planet as a setting for different stories.

[Fans compared the gold seams to kintsugi](https://www.reddit.com/r/AvengersDoomsdayFilm/comments/1yqw0ds/battleworld_pfps/). Another [discussion of the credits](https://www.reddit.com/r/AvengersDoomsdayFilm/comments/1ys5tmr/end_credits/) reads the fractured marble as a callback to the Avengers statue in Age of Ultron. These interpretations guided the finish. They do not prove intent. [Murphy’s Multiverse](https://www.murphysmultiverse.com/doomsday-battleworld-secret-wars/) proposes Technopolis for the skyline and explores possible links between Helios and Egyptian mythology. Those connections remain tentative.

The [published comic map index](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/) and [Secret Wars wiki table](https://en.wikipedia.org/wiki/Secret_Wars) inform the 41 numbered points. The list distinguishes sublocations and three [older Battleworld references](battleworld-1984.md). Deadpool is an editorial joke in the index, not another geographic domain.

## Pin register

All positions are fan estimates. Positive values run east and north from the center of the starting view.

| Name and reference | Group | Longitude | Latitude | Visual or story cue |
|---|---|---:|---:|---|
| [Avalon](https://www.cinemablend.com/movies/avengers-doomsday-made-reference-credits-scene-you-might-have-missed-savage-land) | Doomsday | -43 | 39 | Reed mentions witches in Avalon. We placed them on the misty northern shelf near Higher Avalon, its possible comics counterpart. |
| [Savage Land](https://www.cinemablend.com/movies/avengers-doomsday-made-reference-credits-scene-you-might-have-missed-savage-land) | Doomsday | -5 | 21 | Reed describes red inhabitants. We chose the green spur between snowy plates. The dinosaur in the credits is a clue, but the region remains disputed. |
| [Fighting pits of Helios](https://www.cinemablend.com/movies/avengers-doomsday-made-reference-credits-scene-you-might-have-missed-savage-land) | Doomsday | -13 | -9 | Reed names the pits. The amber basin looks like a natural arena. Its association with Egyptia is speculative. |
| [Greenland](https://youtu.be/4xv8Z0LrlPc?t=777) | Secret Wars · 01 | -65 | 18 | A population of Hulks makes this a candidate for the credits scene. Reed’s mention of the Savage Land suggests another possibility. |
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
| [Doomstadt](https://youtu.be/4xv8Z0LrlPc?t=648) | Secret Wars · 19 | 6 | 32 | Doom’s seat of power in the comics. The pale crown above the central rift suggests a setting for the film’s marble court. |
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
