# Doomstadt on Battleworld

## Where to put it

The [map in Secret Wars #2](https://lowbrowcomics.wordpress.com/wp-content/uploads/2015/05/img_7283.png) puts domain 19 near the middle of the populated belt. Manhattan (20) is immediately west, Doomgard (14) is northwest and The City (21) is south. The coast curves down the east side. [Map legend and issue context](https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/).

The aerial view at the end of *Avengers: Doomsday* shows a walled city in a mountain basin. [The description in /Film](https://www.slashfilm.com/2354762/marvel-battleworld-regions-confirmed-avengers-secret-wars/) matches the supplied photograph and treats Castle Doom as an interpretation of the central tower. [Reed's speech](https://thedirect.com/article/avengers-doomsday-ending-explained-secret-wars-battleworld-savage-land-reed-richards) names three other places. It gives us no bearings or travel distances. Neither a cut between scenes nor a portal establishes a border. We use the comics name for the new capital. [The earlier castle in Latveria](https://www.radiotimes.com/movies/scifi/avengers-doomsday-ending-explained-spoilers/) predates this world.

**Fan estimate, 6° E, 26° N** relative to the opening globe. The screen projection is approximately (0.094, 0.438) in globe radii. This lies within the broad raised piece above the hollow in [shards.js](../../../preview/battle/shards.js), down from the precarious top edge at 32° N. The comic's central longitude, the rift, and the existing positions of Manhattan and Doomgard matter more here than trying to transfer a flat latitude grid to different terrain. Manhattan stays to the west and Doomgard to the northwest. The rest of the globe has its own geography, particularly The City over on the far side. We haven't moved other domains or claimed a route to Helios.

## Architecture and evidence

The supplied still is the reference for the skyline, a tower height about a fifth of the city diameter, the flared base, vertical gold ornament, ring wall and wooded backdrop. The original stays private. For the central terraces we drew on the [World Tree at Castle Doom](https://www.continuityguide.net/secret-wars), the [memorial in issue 5](https://uncannyxmen.net/comics/issue/secret-wars-5) and [the castle gardens in issue 6](https://www.mightyavengers.net/comics/issue/secret-wars-6). Root forms, memorial geometry, materials, paths and all unseen sides are artistic choices.

### Alternate views

Generated with the built-in image tool on December 31, 2026. Both use the same supplied image. These are planning illustrations. Neither is a second film still or a texture on the city.

[![An aerial study of the street plan](aerial.webp)](aerial.webp)
[![A view from the main gate](gate.webp)](gate.webp)

### Source materials

The [Tulsa skyline](https://github.com/ThatGuySam/presstoward/tree/37cdc8bffa4bfe16f37eb65570ac2ddb667782c7/apps/tulsa-3d) provides the light-field method, atmosphere, shadow and sky reference. The 2K panorama and two sharp bands in the city assets are the same processed [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky) by Greg Zaal and Jarod Guest, [CC0](https://polyhaven.com/license). The storm cloud bank, canopy color and four transparent tree profiles are original generated materials. WebP conversions keep the source dimensions.

<details><summary>Image prompts</summary>

For the two views the shared direction was

> Use case: stylized-concept. Asset type: high-fidelity photographic architectural reference for a 3D environment artist. Use the attached photo as the reference for the SAME white walled city and its unmistakable central tower. Reconstruct it as a sharp, plausible, detailed cinematic aerial photograph without the black side bars, noise or screen artifacts. The single enormous landmark is a tall broad unbroken ivory monolith with gently rounded vertical corners, just about flat at its top, its smooth sides splaying outward like the trunk of a tree at the very base. A single narrow recessed vertical gold and dark green rib on the main face passes through a sculpted gilded diamond-shaped ornament high near the top, as seen. Do not turn it into a spired church or add other high rises. Keep the film image's restrained ivory limestone and pale metal palette, low tightly packed stepped courtyard city blocks, colonnades and shadowed cut-ins, small bronze domes, deep green formal gardens, monumental geometric plazas and avenues. Warm low sunlight breaks through steel-blue clouds above wooded mountains. No writing, watermarks, arrows, labels, people, superheroes or logos. Wide landscape, one uninterrupted frame.

Aerial

> New camera viewpoint: very high above at a steep 68 degree downward angle, a three-quarter aerial plan seen from the rear left. Show the entire circular crenellated perimeter including its heavy rectangular projecting gatehouses surrounded by a belt of deep forest. Show how the roads and irregular blocks fit together within the ring, and where the podium, garden terraces and axial processional avenue are in plan. Closely preserve the tower's proportions, height about 22 percent of the total diameter of the vast walled city.

Gate

> New camera viewpoint: from right over the main gatehouse looking inward down the tree-lined ceremonial avenue toward the front of the tower. Low oblique drone at rooftop height, 30mm wide lens. Include the top of that tower silhouetted against bright clouds, the sweep of the flared base as it meets the monumental stepped terraces and the approach. Emphasize scale and useful construction detail: fluting, projecting eaves, punched windows, garden structure, flights of steps, a domed civic hall amid low interlocked courtyard roofs to either side.

Forest material

> Use case: photorealistic-natural. Asset: one seamless repeating game environment ground color map, square image. A highly detailed true ORTHOGRAPHIC vertical satellite photograph looking absolutely straight down at a vast uninterrupted wild temperate mixed woodland canopy in a wooded Central European mountain valley in summer. Hundreds and hundreds of distinct interlocking dense broadleaf tree crowns, little patches of darker conifers, fine tiny leaves and ragged gaps of deep shadow underneath. Rich natural variety of evergreen, moss, olive, sage, and a few paler yellow-green sunlit crowns, organic clumps at many scales. Lush and dense forest from edge to edge with small-scale detail. Flat soft diffuse sunlight, no prominent cast shadows, no vignette, no haze, no directional gradient. Cover entire frame with tree canopies. No roads, rivers, landmarks, clearings, rocks, labels, no sky or horizon, no perspective, no grid. Natural tileable forest material suitable for computer graphics.

Tree profiles

> Use case: photorealistic-natural. Asset: square transparent tree texture atlas for rendering a 3D environment. Isolate FOUR full living trees in a strict even 2 x 2 grid, each centered within its own square quadrant, clear gap between, no frames. All are seen entirely from base of trunk through top of crown, strictly perpendicular eye-level side view. Tight crop around each tree, leave just enough padding so absolutely nothing is cut off. Top left: lush rounded mature European deciduous oak with summer olive-green leaves, a few low branches, ragged dense broad crown. Top right: bushy tall woodland pine with a naturally irregular tapered dark green crown. Bottom left: one single upright very narrow tall Italian cypress, dark green foliage down to its base. Bottom right: a bright green linden tree with clustered leaves and a dense wide crown, natural summer growth. Extremely realistic high-resolution botanical photography, soft diffuse daylight, subtle highlights on upper leaves, natural shadows and transparency through foliage, realistic tiny twigs. Real alpha transparency around all four objects, no ground, no background, no shadow on ground, no words, no labels or markings.

Cloud layer

> Use case: photorealistic-natural. Asset: wide landscape sky texture for the cloud layer of a cinematic 3D environment. Photoreal full-frame 70mm DSLR photograph of ONLY the sky in the last 45 minutes of daylight after a storm. Landscape frame. Show just cloud banks and open air, extending through all four edges. Near the geometric center of the frame the low sun is obscured by a very thin brilliant pearly white cloud. Bright diffused sun glow, but no visible sun disk. To the right of the glow an immense, very textured, sharply detailed, billowing bank of dark blue-slate and grey cumulus clouds catches the golden sun from behind. Strong outlines of brilliant ivory and honey along the top rims and tufts of these shadowed clouds are important. A few delicate downward light shafts through textured humid air. Blue-grey sky through gaps in the top quarter. Softer warm apricot clouds to the left. The bottom quarter of the picture shows the cool deep shaded sides of these clouds fading into blue atmospheric haze. A moody, realistic sky, rich detail, natural exposure with both bright and dark values. The entire image is sky. No horizon, mountains, hills, sea, city, silhouettes, landmarks, airplanes, birds, shapes, fantasy effects, lens flare, vignette, film grain, text or watermark.

</details>

## Work log

- December 31. Checked the map against the plate geometry, inspected the Tulsa lighting and camera code and prepared the two concept views and five runtime texture sources. Next, build the city and compare rendered views from these angles, then check the transition and controls in the globe.
- December 31. Built the deterministic plan, terrain and ambient light field in `preview/battle/doomstadt/`. A first sightline test caught trees across a gate. Skipping those stands cleared all four avenues. Both model checks pass on the two geometry budgets. The renderer and globe entry still need wiring.
- December 31. Compared the skyline, main gate, roofscape, gardens, crest and terrace views in hardware Chromium. Lowered the mountains, reseated the roots, added a directional cloud layer and refined the gold ornament. Checked the updated geometry again. Next, connect the camera and spoiler-gated entrance, measure the handoff and verify the deployed build.
