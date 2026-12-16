# Night Swim

A single 108-metre market street in Zone 5 on the Fold boundary at blocks (11, −2) through (13, −2). On foot, use the turquoise ring 32 metres along Salt Quay. L returns to the quay. The test entrance is `/zoneone/?gi=fast&tour=night&wake=0&save=0`. This opens in first person. V switches cameras. The normal village start is unchanged.

Both pavements have working doors. Use E underneath the light strips, accept a job on the left and follow the directions to the machine and workbench. The 26 shops use the Fold workshop system and retain original ledger addresses where the old door coincides with a new bay. The two transverse alleys and both ends lead back into ordinary generated streets. Upper levels are scenery. The four kerbside coupes are parked.

## Rendering

* A mirrored camera projects a 768 × 432 half-float buffer onto a cambered road with patchy wetness, animated rain rings, wear and gutters. Low quality uses 448 × 252. The extra render includes the architecture, cars, shops and signs. It excludes people, rain, steam and the wider world. Car paint uses a procedural lighting approximation.
* Street lighting is authored in local space. Exposure and bloom transition back to the prevailing weather off this block. The 16 tower shells, trusses, animated shop panels, marquees, utility lines, steam and rain use instancing and procedural shaders.
* Up to 14 nearby walkers use the existing tailored worker rig. Distant walkers keep their lightweight crowd meshes. The faster models may show during asset loading.
* The extra reflection pass runs near the street. It adds a second geometry submission for the static set. The renderer was checked on software WebGL. Hardware frame times remain unmeasured.

## Art and materials

Original in-code signs and diver illustration, building geometry, shaders and street fixtures. Paint and pavement reuse the project's wall and metal maps, including Poly Haven concrete_floor_worn_001 and rusty_metal_02. Cars derive from the in-game coupe. Animation uses the existing worker.glb, gait and commuter wardrobe. The reference images contributed no textures or geometry.

## Checks and captures

The Night Swim browser check enters from the Salt Quay ring, checks door names and identities for all 26 bays, then returns to the quay. The mirror test covers the horizontal flip, projection and renderer state recovery after an interrupted pass. Run the targeted gate with `ONLY=night node scripts/zoneone/smoke.cjs`.

The comparison viewer is in `shots/night/index.html`. Serve the shots directory as `/shots/` alongside `/zoneone/`. The matched view uses street-local (1, 0, 1), yaw −1.56 and pitch 0.11. The comparison is rendered at 1920 × 1080 with the HUD hidden. The original icon in public/favicon.ico was drawn with a polygon and a circle. It avoids an implicit favicon request failing on a plain static server.
