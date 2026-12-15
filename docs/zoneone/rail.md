# Line 5 repairs and weathering

The transit system supplies the time and exterior group. The three-car shuttle keeps its 32-second trip with a two-second dwell at each end. The passenger routes, counts and signal colours are unchanged.

The platform has failing light strips, uneven repairs to the paving, missing rails, corrugated infill, hanging cables and strapped support columns. Two windows per side of the train have been boarded up. Other windows have lost power. The carriages carry replacement panels over the lower stripe. Procedural noise in the vehicle's local coordinates keeps the rain streaks and rust fixed on the moving body.

The 41 commuters wear muted coats with replacement sleeves and shoulder fabric. Some carry shopping sacks. Umbrellas use a shared vertex colour pattern and bent ribs. The silhouettes assume a view from the flat, so close views reveal repeated canopy repairs and simplified board and cable shapes.

All additions are original procedural geometry, shader code and colours in `js/features/transit/rail.js` and `crowd.js`, using the bundled Three.js. No external textures, models or references. There are no new controls or requests.

The rail geometry still occupies two instanced batches (1,097 viaduct components and 433 train components). The crowd retains three batches with 701 body and bag components, 12 umbrellas and 123 contact shadows. ESLint and a Node check of finite instance transforms and colours over 128 half-second steps passed. Rendering cost and appearance need checking in the integrated scene.
