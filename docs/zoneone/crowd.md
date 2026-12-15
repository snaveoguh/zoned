# Line 5 platform passengers

The transit system calls `crowd(ctx, group)` once, then passes elapsed seconds to its returned function. It owns the exterior layer and cleanup. No separate controls or network requests.

Twenty-two passengers wait alone or in clusters along the train side. Nineteen walk in opposing lanes. The seed fixes sizes, clothing, umbrellas, bags and timing across reloads. During stance each foot travels backwards in local space at the walker's speed. The swing uses a smooth return with toe clearance. Waiting figures shift their weight, turn and breathe.

All geometry, colours and motion are original code in `public/zoneone/js/features/transit/crowd.js`. The three instanced meshes use the engine's bundled Three.js primitives. Clothing and umbrellas use patched standard materials. Vertex alpha fades the contact shadows into the platform surface.

A Node check of 2,400 updates with vendored Three.js measured about 0.08 ms per call on the shared cloud CPU. All matrices stayed finite. There are 687 body parts, 12 canopies and 123 contact shadows, totalling 40,956 triangles per main pass before any additional shadow passes. This excludes rendering and upload time.

These figures are intended for views from the flat, about 25 m away. They have simplified faces and hands. Walkers loop at the ends of the deck. They do not board, react to the train or avoid obstacles. Umbrella rims can overlap when people pass close together.
