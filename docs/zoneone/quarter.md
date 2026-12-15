# Market quarters

The roof approach now widens between metres 1 and 11. The first junction is 24 m along the route. At each of 21 markets in the five zones, three cross streets lead to alleys on both sides. From the roof, turn at 24 m, walk 14 m sideways, then follow the alley to 35 or 58 m for an open storefront. The outer alleys are 28 m from the main street. Return via any junction. Pedestrians and bicycles share the same limits.

These neighborhoods repeat a common street grid. They include 84 small walk-in rooms, with additional shop windows, shutters and upper floors as scenery. Only the four open doorways per market admit the player. Decorative stock is static. Third-person cameras can cut through trim. Store lighting uses luminous materials and simulated spill. It does not cast dynamic shadows. Weathering, varied massing, hanging wires, machinery, stock, canopy patterns and lamp colours change across the route. The outer markets have stronger decay, shuttered shops and tags.

The shared structural shell uses a single instanced batch. Each detailed block is built within 94 m of its centre along the route and removed past 128 m. One isolated Chromium SwiftShader trial of the first block took 15.8 ms to construct and submitted 35,028 triangles. This excludes the other shells, actors, post and reflection pass. No hardware frame-rate claim. Distant detail changes may be visible.

Geometry, shader and props are procedural. Existing Poly Haven CC0 concrete_floor_worn_001, peeling_painted_wall and rusty_metal_02 diffuse maps come from the engine. Tags reuse the two existing rain and lies artwork maps made from [ambientCG Graffiti Set 001](https://ambientcg.com/view?id=GraffitiSet001) under CC0. See [graffiti](graffiti.md) for the original asset notes.

Run `node --test scripts/zoneone/tests/route-path.mjs scripts/zoneone/tests/bicycle.mjs`. The route sweep tests all 21 sets of crossings, both outer alleys and returns from all 84 rooms against the engine ground query. The side-street bicycle check uses the same projected road limits. Integrated captures and timings belong with the combined route review.
