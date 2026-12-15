# Split-tail storm coat

This page records an earlier model. See the [current runner](runner2.md) for the updated appearance, asset sources and rebuild instructions.

Press V to see the new outfit. The existing worker now wears a calf-length black rain coat cut higher on one side, a high storm collar, dark wraparound lenses, riveted shoulder caps, strapped high boots and a diagonal bag. Three broken silver slashes on the collar and a muted oxblood arm stripe pick out the silhouette. The numeral on the bag is built from geometry.

The original procedural generator in scripts/zoneone/build-player.py creates all new shapes and colours. No new third-party art or textures. Rebuild with the same NumPy and glTF Transform process described in player.md. The meshopt GLB is 471 KiB, 39,364 triangles on the original 15-joint rig with the same three skinned surfaces. The head and glasses disappear in bodycam. No runtime animation or controller changes.

The split coat panels follow the two hip joints separately. They are stiff and can intersect the legs in deep bends. The chain is sculpted into the kit. Neither the coat nor chain runs a cloth or physics simulation. The glasses and leather use the existing material response, so the finish is stylized. The existing browser player check verifies that the two different hemlines are bound below the knees to opposite hips. The outfit node test verifies the mesh and download budgets.

The before and after frames use the same stationary third-person inspection camera, a 1920×1080 render, fast GI and the low preset. Portrait uses a closer camera facing the player. The screenshots illustrate the outfit on the motion branch before the latest skyline changes.
