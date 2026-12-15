# West interchange

[Previous window](shots/transit/before.png) · [Same window with Line 5](shots/transit/after.png) · [Platform](shots/transit/station.png)

Look through the living room windows on the long west wall. Line 5 is 6 m below the apartment, above the older canal route. The three-car electric shuttle runs between lift houses at the ends of a 157 m platform. It travels for 14 seconds, dwells for two and reverses. The six [air shuttles](air.md) travel a separate circuit at window and rooftop height. [Passengers](crowd.md) walk the platform in both directions and gather under umbrellas. [Industrial additions](estates.md) change the outlines of the two estates across the canal.

The station is scenery. The doors stay shut. Pedestrians do not board or react to the player. The windows repeat at close range, and the platform does not have a collision surface. Jumping from the roof ends the run on [impact](falls.md). To return safely press E at the lip of the original opening.

## Rendering

All new rail geometry, passenger silhouettes, paint and light patterns are original code. No third-party train assets or new textures. The train and viaduct each use one instanced batch. The whole interchange adds eight batches including the aircraft, crowds and architecture, before reflections and shadows. Exterior visibility follows the city layer. The city mirror caches a previous view between camera movements so reflected traffic can lag. Animated transforms use elapsed game time. Pedestrian matrices update at most 30 times per second. Hidden views skip updates and return to the current point on each route.

The HUD-free 1920×1080 comparisons use fast GI, low quality and the existing post chain. The window camera is at local x 0.47, z 5.16 with yaw 1.85 and pitch −0.09. The transit clock is set to 1.1 seconds for the crossing. Weather and drone timing are independent. The platform view is a detached camera at the opening.
