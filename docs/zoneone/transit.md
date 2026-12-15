# West interchange

[Previous window](shots/transit/before.png) · [Same window with Line 5](shots/transit/after.png) · [Platform](shots/transit/station.png)

Look through the living room windows on the long west wall. Line 5 is 6 m below the apartment, above the older canal route. The three-car electric shuttle runs between lift houses at the ends of a 157 m platform. It travels for 14 seconds, dwells for two and reverses. The six [air shuttles](air.md) travel a separate circuit at window and rooftop height. [Passengers](crowd.md) walk the platform in both directions and gather under umbrellas. [Industrial additions](estates.md) change the outlines of the two estates across the canal.

The station is scenery. The doors stay shut. Pedestrians do not board or react to the player. The windows repeat at close range, and the platform does not have a collision surface. Jumping from the roof ends the run on [impact](falls.md). To return safely press E at the lip of the original opening.

## Rendering

All new rail geometry, passenger silhouettes, paint and light patterns are original code. No third-party train assets or new textures. The train and viaduct each use one instanced batch. The whole interchange adds eight batches including the aircraft, crowds and architecture, before reflections and shadows. Exterior visibility follows the city layer. The city mirror caches a previous view between camera movements so reflected traffic can lag. Animated transforms use elapsed game time. Pedestrian matrices update at most 30 times per second. Hidden views skip updates and return to the current point on each route.

The HUD-free 1920×1080 comparisons use fast GI, low quality and the existing post chain. The window camera is at local x 0.47, z 5.16 with yaw 1.85 and pitch −0.09. The transit clock is set to 1.1 seconds for the crossing. Weather and drone timing are independent. The platform view is a detached camera at the opening.

[Transit close view](shots/transit/rush.png) uses a detached camera above the canal, with the shuttle and aircraft set to 1.43 s for visual inspection. The figures work better at a distance. The carriage has a square end, and the small aircraft can disappear against lit facades.

## Timing and playtest

Chromium SwiftShader, 320×180, low, perf=1, fast GI and DPR 1. Same west-window position, 11 warmup frames and 13 timed intervals. Previous public tree at 694dfb1 averaged 504.4 ms/frame. The integrated 496ed14 tree averaged 378.3 ms/frame. System stats for transit in the second run averaged 1.04 ms/update with a 6.8 ms peak. These were short, sequential observations with other rendering tasks on the same machine. The apparent improvement is within workload variation. A gaming GPU remains untested.

On the preview server, the browser checks detected independent motion in all three traffic groups. The west jump crossed the sampled free-fall interval, reached the flood plane at y=1.4, showed the end card, and returned to the flat on a fresh run.
