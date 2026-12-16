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
