# Night Swim

A single 108-metre market street in Zone 5 on the Fold boundary at blocks (11, −2) through (13, −2). On foot, use the turquoise ring 32 metres along Salt Quay. L returns to the quay. The test entrance is `/zoneone/?gi=fast&tour=night&wake=0&save=0`. This opens in first person. V switches cameras. The normal village start is unchanged.

Both pavements have working doors. Use E underneath the light strips, accept a job on the left and follow the directions to the machine and workbench. The 26 shops use the Fold workshop system and retain original ledger addresses where the old door coincides with a new bay. The two transverse alleys and both ends lead back into ordinary generated streets. Upper levels are scenery. Four coupes start parked, four in traffic. They belong to this district. The crossing and HALO retain their own separate cars.

## Driving the market circuit

Walk up to a coupe and press T. The nearest eligible car is selected from the edge of its body. W accelerates, S brakes and then reverses after a short pause, A and D steer, Space applies the handbrake, V swaps between chase and bonnet views. Stop and tap T to park. Maya rides with you. Stepping out restores your walking camera. The first parked coupe is about seven metres ahead on the right when using the test entrance.

Drive beyond either end and follow the amber bend markers to the parallel return street. The marked loop is roughly 402 metres. Only the original market section has Night Swim's detailed facades. The loop is optional. Continue straight past either end to drive on the connected Fold street grid. The shopfronts on the neon strip still block vehicles. The grid uses conservative rectangular building and tree collision. Cars stay in the Fold, so park and continue on foot at transfer gates. Traffic slows for the player and other cars, then recirculates beyond the market. Taking a car removes it from automatic traffic. The fleet resets when the area unloads.

The wet-road controller limits steering with speed, delays the rear wheels' response during slides and carries momentum into reverse braking. Four damped springs sample road camber, kerbs and crossing seams. Wheel travel, body pitch and roll, rim rotation and brake lights are visible. Vehicle contact uses oriented rectangles and damps normal velocity. There is no damage model or full rigid-body simulation. The camera follows steering with lag and uses less chassis motion under reduced motion settings.

## Map, drifting and street incidents

M opens a live map. Use minus twice from the default Fold view to see the gate network and rail towns, and plus to zoom back in. The arrow tracks the player through floating-origin shifts. The port, outback and crossing have their own views. Gate and train transfers still switch scenes.

Hold W and steer, tap Space once at speed to break rear traction, then countersteer. The chase camera follows momentum and the dashboard shows slip angle. Holding Space stops the car. Q uses the existing close-range combo on Fold pedestrians. Moving vehicle impacts and strikes cause knockdown, recovery and protests. E allows a nearby apology. Incidents cost respect, raise wanted stars and dispatch up to three Warden drones. A sustained close pursuit escalates to arrest at five stars. Leaving the area or entering an interior ends the visible chase. This response covers street pedestrians, not shop staff.

## Rendering

* A mirrored camera projects a 768 × 432 half-float buffer onto a cambered road with patchy wetness, animated rain rings, wear and gutters. Low quality uses 448 × 252. The extra render includes the architecture, cars, shops and signs. It excludes people, rain, steam and the wider world. Car paint uses a procedural lighting approximation.
* Street lighting is authored in local space. Exposure and bloom transition back to the prevailing weather off this block. The 16 tower shells, trusses, shop panels, marquees, utility lines, steam and rain use instancing and procedural shaders.
* Up to 32 nearby walkers (24 on low quality) use the existing tailored worker rig. Distant walkers keep their lightweight crowd meshes. Up to six nearby vendors use the worker rig with counter gestures and gaze tracking. The simpler pedestrian models may show during asset loading.
* The extra reflection pass runs near the street. It adds a second geometry submission for the static set. The renderer was checked on software WebGL. Hardware frame times remain unmeasured.

Night Swim and its parallel road share a jade and amber display transform with lower grain and chromatic aberration. The transform fades out beyond the driving loop. The marquee strobe and stoplight pulse have been removed. The blue coat uses a single continuous pleated train and shoulder-weighted wind motion. Far cloth patterns and sign scanlines fade at subpixel scale. This limits aliasing but does not provide temporal anti-aliasing.

## Art and materials

Original in-code flyposters, utility boxes, crates, drone geometry, signs and diver illustration, building geometry, shaders and street fixtures. Paint and pavement reuse the project's wall and metal maps, including Poly Haven concrete_floor_worn_001 and rusty_metal_02. Cars derive from the in-game coupe and use the existing suspension solver. All circuit markers are original instanced primitives. Animation uses the existing worker.glb, gait and commuter wardrobe. The reference images contributed no textures or geometry.

## Checks and captures

The Night Swim browser check enters from the Salt Quay ring, checks door names and identities for all 26 bays, then tests entering a car, accelerating alongside traffic, blocking an unsafe exit, braking and getting out before returning to the quay. The mirror test covers the horizontal flip, projection and renderer state recovery after an interrupted pass. Run the targeted gate with `ONLY=night node scripts/zoneone/smoke.cjs`.

The jade lighting comparison is in `shots/night/jade.html` and the short 640 × 360 follow-camera capture is `shots/night/cape.mp4`. The original comparison viewer is in `shots/night/index.html`. Serve the shots directory as `/shots/` alongside `/zoneone/`. The matched view uses street-local (1, 0, 1), yaw −1.56 and pitch 0.11. The comparison is rendered at 1920 × 1080 with the HUD hidden. The original icon in public/favicon.ico was drawn with a polygon and a circle. It avoids an implicit favicon request failing on a plain static server.
