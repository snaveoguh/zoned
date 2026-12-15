# West cut shuttles

Six small commuter craft travel a closed circuit at 11 m/s on the straights. The lower leg crosses the west windows at x = −48, y = 62, from z = −68 to 74. The return passes over the roof at x = 4, y = 80. The 26 m radius turns use a cosine climb and descent. Each shuttle pitches along the path and banks into turns. One passes the same window about every 6.8 seconds.

The hull, split windscreen, passenger silhouettes, four lift ducts, guide vanes and service bays are original procedural geometry in `public/zoneone/js/features/transit/air.js`. The roof beacon pulses below 1 Hz. The body paint varies per vehicle and navigation lights, cabin light and belly rings share the same shader. No downloaded vehicle assets or textures. Uses the project's Three.js r183 primitives and instancing.

The whole fleet uses one instanced draw per visible pass, 2,564 triangles per craft. A Node check with the vendored Three.js module sampled each craft every 0.1 s for 42 s against `city/layout.js` estate boxes and a conservative home block spanning (−1, 0, −1) to (16, 67, 11). The smallest centre clearance was 13 m, compared with a 3.97 m vehicle radius. This checks the building envelopes, not every attachment or moving drone. Browser visuals and frame cost require the integrated transit build.
