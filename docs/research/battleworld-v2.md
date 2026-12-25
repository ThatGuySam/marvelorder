# Battleworld · reconstruction notes

25 December 2026 · [Open the globe](https://marvelorder.com/battleworld/)

This is a fan reconstruction. Every longitude and latitude below describes our model. No film coordinate is known. A film mention establishes a name, a comics panel establishes a visual precedent, and neither establishes a pin position. Selecting a point rotates the globe at the current scale. Use the crosshair to hide the pins.

[Inside the fracture](battleworld-v2/core.png) · [Phone close-up](battleworld-v2/phone-core.png) · [White and gold](battleworld-v2/ivory.png) · [Full color](battleworld-v2/living.png) · [Night side](battleworld-v2/night.png) · [Phone layout](battleworld-v2/mobile.png)

## Resume the lighting review

Open [the hollow core at 2.72×](https://marvelorder.com/battleworld/?view=core) and drag slowly from side to side. Watch the ribbed edge on the left pass in front of the amber light. Reverse direction to see under the broken plate opposite it. Toggle white and gold to see the same cut beneath the pale crust.

For [the night lights at 4×](https://marvelorder.com/battleworld/?view=lights), pinch or scroll over an amber group to bring its smaller lights into view. The [unmarked orbital view](https://marvelorder.com/battleworld/?color=1&pins=0) and [metal panels from the tabletop photo](https://marvelorder.com/battleworld/?view=tabletop) open at the two main color angles. Drag to turn the globe. Slide two fingers together to pan without changing the angle. Reset centers the front of the globe at 1×. The plain URL still opens in white and gold with the location markers on.

The [release log](../../preview/PROGRESS.md) records the source revision and production checks. The [matched views](../../preview/battle/compare.cjs) use all six supplied photos, including two composite screenshots. Keep the originals and the comparison boards private. The images linked here contain only the rendered globe.

- For the upper shelf and the cut panels, compare the [undercut walls](../../preview/battle/cavity.js) and the [outlines and bevels](../../preview/battle/shards.js) with the [cloud deck, interior and reflected light](../../preview/battle/surface.js). Preserve the [Helios depth check](../../preview/battle/verify.cjs) across finishes.
- For night-side detail, inspect [settlements and embers](../../preview/battle/night.js), then [the material at different scales](../../preview/battle/detail.js). The bright chains follow the reference. Individual points and their connections are estimates.
- For motion, compare the [fixed sequence](../../preview/battle/reel.cjs) with [live events](../../preview/battle/events.js) and [the light and particle shaders](../../preview/battle/plasma.js). Zoom past 4× with reduced motion off. The seven effects and the interaction at high pixel density still need a physical iPhone Safari check.

The earlier still review of `bf92983` scored the white, orbital and tabletop views 8.5, 7.5 and 6.5 out of 10. It retained the broken pressure fronts. The gold discharge and optic beam still looked geometric. The grid measurements below use different units.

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

### How deep is the opening?

The curved rows on the western wall and the rock projecting over the light in photo 5 suggest space under the shell. Photo 6 shows steps underneath a similar lip. Neither view shows a clear path through the globe. We chose a partial hollow and kept the visible mouth close to its outline in the orbital view.

[The cut](../../preview/battle/cavity.js) pushes the floor back along the axis of that view. The walls turn under the rim, breaking into fluted supports and ledges. A thin layer of illuminated mist hangs above the floor. As the globe turns, the rim hides the glow and the mist shifts against the rock behind it. The depth test samples the floor near the light at 0.634 globe radii from the center, the ledge beside it at 0.911 and the night side at 1.003. These distances describe the reconstruction. The photographs leave the depth open.

### How the layers work

1. [The terrain generator](../../preview/battle/plates.mjs) works on the unit sphere. A fixed seed keeps every fault in place across reloads. Two distances, broad terrain and fine relief occupy the four channels of one map. The two finishes share vertices, projection and rotation. The far side borrows the assembly pattern of the tabletop object. The photographs leave its orientation open.
2. The first frame uses a 1024 × 512 field. The initial texture is 1.09 MB. Each channel is the mean of a 4 × 4 block in the 4096 × 2048 original, including the alpha channel. [The loader](../../preview/battle/refinement.js) requests the 12.18 MB original once the projected radius exceeds 460 device pixels on a capable GPU. A 320 ms blend reveals surface detail while the geometry keeps its original elevation. Reduced motion skips the fade. A failed download leaves the globe usable.
3. [The mesh](../../preview/battle/tiles.js) divides the globe into 28 × 14 patches. It skips patches outside the camera and hidden behind the globe. As the radius grows from 282 to 442 device pixels, the mesh goes from 448 × 224 cells to 896 × 448. Between 1,140 and 1,630 pixels, when the surface fills the frame, the visible patches split again for a grid equivalent to 1792 × 896 cells. New vertices start on the parent triangles and blend into their final heights and slopes. The overhanging plates have separate bevels, lower ledges and contact shadows.
4. [The material](../../preview/battle/detail.js) measures how much of the surface falls under a pixel. As that area shrinks, up to nine bands of three-dimensional noise contribute to the relief, fractures and color. A 1 MiB lattice holds the heights and their slopes. A vein stays on the same rock across a pan, the longitude seam and either pole. The ice follows the curved channel west of the opening. Winds pull the clouds above it into a spiral. The clouds and their underlying ridges sit at different heights, so the clouds shift against the ice as you turn the globe.
5. [Night lighting](../../preview/battle/night.js) resolves in three tiers. A fixed seed places 242 main lights, 3,255 satellites and 10,983 fainter points around the globe. Small branches appear around the brighter groups as you zoom in. The light field spreads a warm reflection across the nearby ridges. Rotation changes which points are in shadow. The back has separate turquoise lamps along the cut metal channel.
6. Beyond 4×, blue strikes, violet branches and gold braids appear along random paths. Green and orange blasts eject particles. Pressure fronts travel toward a detonation. Low red beams light up the point of impact. Reduced motion suppresses these events. No character or canonical battle site is assigned.
7. During a gesture on a large display, the drawing buffer can shrink to 75% on each axis. The light clusters, streaming and mesh still follow the full resolution. After 135 ms without movement, the globe returns to native drawing resolution up to 2.5× pixel density. While close-up effects run at a fixed pose, the [renderer](../../preview/battle/backdrop.js) reuses the color and depth of the stationary surface so the moving effects can still pass behind a ridge. This cache is limited to four million pixels.

## Matched-view review

The local comparison tool takes an attachment directory and a private output directory. Run `node compare.cjs INPUT OUTPUT` from preview/battle after building with Node 24 or later and making Playwright Core available. It renders four individual photographs and two crops each from photographs 2 and 3. Each pair uses a fitted center and radius from the input, with camera rotation estimated from the visible landmarks. It does not solve for the original lens. Keep the supplied photographs and comparison boards outside the public build.

Set `DETAIL=1` to save fourteen fixed close-ups, including the polar front, the western ice pack, both sides of the hollow, the seam, the pole and the dark-side lights. `BENCH=1` adds a 720 × 540 orbit and close-view test. It rotates the model, reads a pixel after each draw and checks that returning to the starting pose restores the exact frame. The same benchmark measures one- and two-pixel pans after compensating for camera movement. It holds the camera still at both subdivision thresholds to compare each grid with the next. `HARDWARE=1` selects the machine’s graphics driver in place of software rendering.

### Measuring the differences

For each photo, compare the old and new globe through exactly the same camera. Average RGB values within square cells about one sixteenth of the projected radius across. The score below is the mean absolute channel difference inside 94% of the radius, on a 0–255 scale. Smaller numbers indicate a closer match in broad color and lighting. They do not establish the precise terrain, brightness of an individual light or orientation of the far side. The small insets and the two larger photos repeat the same features.

We varied the lighting and materials over 1,051 renders. A further 1,036 tested small translations, rotations and changes in scale on 26 raised plates. The fit included a penalty for losing local contrast. We checked the chosen fit on the rotating globe as well as at the fitted angles. Another 2,743 trial renders explored the depth, lighting and materials in the central opening.

A final 3,084 renders tested the color and contrast of the ice and the clouds across the four orbital views. Early trials used one large drawing buffer. The small lamps came out too large in the narrower crops, so the final trials used each view’s own dimensions. All the scores in the table use the full, correctly sized views with the same camera settings for each version.

| Photo | View | Handoff `6ac7b56` | Lighting `a66b301` | Interior `e0bf29a` | Ice and clouds `f537dd9` |
|---|---|---:|---:|---:|---:|
| 1 | White and gold | 25.84 | 14.76 | 14.55 | 14.55 |
| 5 | Full color | 24.77 | 14.58 | 13.99 | 13.08 |
| 6 | Tabletop | 35.84 | 15.45 | 15.45 | 15.45 |
| 2 | Metal inset | 47.05 | 33.11 | 33.12 | 33.12 |
| 2 | Orbital inset | 30.94 | 23.30 | 22.96 | 21.63 |
| 3 | Metal crop | 48.48 | 33.71 | 33.71 | 33.71 |
| 3 | Orbital crop | 29.01 | 20.76 | 19.99 | 18.76 |
| 4 | Wide orbital crop | 25.94 | 19.09 | 18.47 | 17.88 |

In 26 pan tests, returning to the starting pose restored the original pixels. The mean channel difference at the two mesh transitions was 0.0093 and 0.012 on the same 0–255 scale. In 23 more views, including the oblique walls and the pole at high magnification, drawing only the visible patches gave the same pixels as drawing the entire mesh.

### Visual checks

| Review | Observed gap | Change and remaining uncertainty |
|---|---|---|
| White artwork | The original opening measured roughly 24–35 px across against 8–18 px in the first render. The grey recess read as gold. | A wider trough, shadowed left plate and chipped outer edge replace the thin seam. The left plate still has more visible fragments than the artwork. |
| Color screen grabs | The old shelf hugged the sphere. The interior was a radial fan. | Raised wedges expose vertical faces. The central pool is smaller, with ribs confined to sections of the wall. Fracture depth and the underside shapes remain estimates. |
| Polar front and western ice | The ice looked flat against the dark channel. Several plates shared the same diagonal grain. | The ice now curves along the channel. Thin bright fractures appear as the camera moves closer. The cloud pattern is an interpretation of the visible bands. |
| Tabletop object | The earlier globe had no overlapping silver panels or hooked channel. | The far side now has a narrow outer rim, teal bed, stepped armor and a double reflection under the silver lip. Placing this view opposite the orbital view is an artistic decision. |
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
