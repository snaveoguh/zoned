# Kilima and the Sun Gate

New runs start on the familiar mattress. The apartment now sits among salt cottages. Use E beneath the ceiling opening to lift Maya and pull up. Walk through the gap in the west wall or use a running jump over the parapet. Head north toward the brass sun. The HUD reports straight-line distance.

Press M for a live map of homes, footpaths and contacts. The playable valley spans about 148 by 298 metres. Walk across the fields between wind pumps, follow the tracks or skirt the settlement along the foothills. The terrain rises beyond the playable boundary. The 39 surrounding cottages are exterior shells. Six wind pumps turn, cloth and grass move in the breeze. The character motor collides with buildings and mills. Small plants and distant scenery have no collision.

Imani has a water filter for Sal. Oni demands payment on the central path. Isi approaches on the western one. Refuse with E or avoid them. Sal pays 8 credits, then offers letters for Nori worth 9. Rook can steal up to 4 after the first payout. Chase the red signal and press E within reach to recover the purse. The run snapshot keeps delivery state and chase progress.

Press E under the sun to transfer to the streaming Fold. The gate does not charge. The valley is on foot. Cycling and skating resume in the Fold. L there returns to Salt Quay and the Night Line. Crossing the gate is one way for this run. The old causeway remains available from the city.

- `?gi=fast` starts at home.
- `?gi=fast&tour=village&save=0&wake=0` starts outside near Imani.
- `?gi=fast&start=city` restores the original high-rise approach.
- `&city=rain` overrides the valley's default late sun.

Geometry, procedural surfaces and motion were made in code. Existing materials supply the apartment wall, rust, concrete and Greenway grass maps. The six residents reuse the project's worker rig and painted commuter outfits. No new external assets.

The valley uses the dynamic layer to avoid injecting the whole landscape into every indoor probe. Test paths with `node --test scripts/zoneone/tests/outback.mjs` and the default opening with `ONLY=outback node scripts/zoneone/smoke.cjs`.

On a shared software renderer at 224 × 126, the outback update averaged 0.228 ms with a 1.9 ms peak in the boot sample. This measures CPU update time only and excludes rendering, lighting and asset loading.

## Village landmarks

Look for Imani next to a striped filter stand under the hanging cloth. Sal waits at the well where the bucket rises with the crank. Nori collects letters by the sorting cubbies. The gate has two copper observatories and moving gears. The cottages use windcatchers, painted trim and lattice balconies. The stall goods are scenery. Speak to the residents for work. Village props use the existing instanced geometry batches, with the well mechanism appended last so its animated ranges stay contiguous.

## The Sunken Sun

The counter is east of Imani. Stand between Rafi and Deka and press E for a free cup. Press E again while its effect lasts to listen. Pili tends the bar. The three people use the existing worker skeleton. Cup attachment and drinking poses run in joint space. The player gets 15 seconds of sway and can lose their footing sprinting. Reduced motion disables the sway. The player stays standing at the bar and has no hand-to-mouth animation.

The two hounds reuse the original articulated Sentinel. Q at close range staggers one. A collision can knock the player down for 1.65 seconds, followed by a grace period. No credit penalty. The human fall uses the worker's knees, arms and spine in both views.

## Rendering notes

The golden sky has moving cloud bands, a ringed eclipse and drifting dust. The local shadow camera tracks the player beyond the apartment. The floor also uses cheap local shading at contact points. This is an application of the tradeoff discussed in the [Three.js shadow manual](https://github.com/mrdoob/three.js/blob/r183/manual/en/shadows.html). The sun-shaft depth map remains fixed to the apartment. Village materials, hound animations, sky and props are local code or reuse the project's existing maps. The earlier boot cost above predates the tavern, hounds and sky.

In the Fold, port and route shops, the irregular wall or concrete surface mixes two different orientations and frequencies of one scan. This costs one extra texture fetch on those surfaces. The blend reduces regular tiling. It does not guarantee uniqueness. [Heitz and Neyret, 2018](https://eheitzresearch.wordpress.com/722-2/) describe a higher quality histogram-preserving method for stochastic natural materials. That would be appropriate to test on rock and sand. Use authored designs for structured work like signs and weaving.

The most visible remaining issues are simplified tree silhouettes, reused shop and house layouts and sparse human activity between stops. For a future comparison, capture the walk from Imani to the well at eye height, including one detour behind the houses. Check for repeated marks, clipping, contact shadows, readable routes and whether the residents have a reason to cross paths.

## After rain

The default village now uses blue-hour lighting. Append `&city=golden` for dry fields and the earlier warm light. Follow the two illuminated pictograms from the roof. These are original drawings made with canvas paths. Instanced cables and lanterns connect them. The towers north of the ridge are distant scenery. Use the Sun Gate for the playable Fold.

Wet patches project the market and streetlight colours according to the camera angle, with gravel breaking the streaks. This approximation does not reflect moving actors. The skyline takes one instanced draw. The neon uses four more. Steam and contact shading add two batches. The local lights affect nearby physical materials. Actual GPU cost needs measuring on a player's machine.

Press / for controls and telemetry. The default HUD leaves the objective and interaction key in view. M opens the map. Press E at the bar for a drink and E again for Rafi's lead. Cross to the first wind pump on the west and press E at the glowing paper. The stub confirms a detail of Nora's transfer and survives a run resume. It does not count as a railway witness.

### Rooftop traversal

On foot, hold Shift and W and tap Z within a metre of the wall. Approach a Kilima cottage squarely to plant your hands and step onto a clear roof. Approach parallel to a long wall for a sideways run. A blocked crest can turn into a kick away from the wall. Roof tanks occupy space. Sloping roofs use a flat collision surface at ridge height.

Hold Shift and W for a burst into a banked sprint. Approach a low obstacle or short gap straight on with a clear landing to vault or jump automatically. Steer with the mouse. The runner can still go over a cliff. Tap Space for a manual jump, then tap again for a flip, holding S for a backflip. Holding Space does not slow a fall.
