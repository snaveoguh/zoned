# Work on the crossing

From the opening near the mattress press E for the roof. Follow the bridge toward the Lens for 115 m. Enter [Silt Kitchen](shots/errands/kitchen.png) on the right. Ask for work with E. Cross to the cyan sign on the opposite side, 13 m farther toward the Lens. Walk to the back of the room, press E at the parcel, take it back to the shop and press E for payment. The HUD switches from shop distance to parcel distance and back. The other four shops are just beyond their district gates.

| Zone | Vendor | Walk-in building | Item | Pay |
| --- | --- | --- | --- | ---: |
| 5 | Silt Kitchen | [Cold Store](shots/errands/cold.png) | Salt | 8 CR |
| 4 | Sump Works | [Pump Hall](shots/errands/pumps.png) | Pump seal | 14 CR |
| 3 | Relay Nine | [Archive](shots/errands/archive.png) | Tape | 20 CR |
| 2 | Orchid House | [Nursery](shots/errands/nursery.png) | Cuttings | 26 CR |
| 1 | Aureate Salon | [Vault](shots/errands/vault.png) | Ledger | 30 CR |

The first four jobs each cover the next toll. Entering the building first is fine. Each item and fee is available once per run. The fifth fee is spare cash, with no extra gate beyond Zone 1. The one-resume snapshot keeps requests, pickups and handovers. A fresh run clears the ledger. A failed delivery has no penalty. The original salvage path remains open.

## Art and sources

[Before](shots/errands/before.png) and [after](shots/errands/after.png) show the same former stretch of rail. All images are HUD-free 1920×1080 fixed-camera captures in Chromium at low quality. The new rooms, signage, foliage, shelves, fixtures and parcel are original procedural geometry and canvas lettering. The slab shader reuses the engine's CC0 [Poly Haven concrete](https://polyhaven.com/a/concrete_floor_worn_001). Ten original English lines use the five existing Kokoro vendor voices, the same profiles, processing and [speech sources](voices.md). Keys j5 through j1 give instructions and d5 through d1 confirm payment.

The rooms share a footprint, rear hatch and generic box. Plant shading is baked into the vertices and there is no moving foliage or simulated refrigeration. The HUD represents carrying the item. There is no hand animation or lip sync. Other storefronts along this road are still scenery.

## Verification

The browser check visits every counter and collection point and pays all four gates through the route interaction handlers. A separate motor test actually steers the player from the roof through the ten spaces to the Lens with no salvage. The economy test restores a snapshot mid-job and checks against double payouts. Chromium decoded the full 213-clip set including the 10 vendor additions.

Window benchmark with perf=1, GI fast, wake off, save off, DPR 1, low preset, 320×180. Mean of 13 frames after 11 warm-up frames at flat position (0.52, 0, 5.1), yaw 1.85, pitch −0.08. Before 402.9 ms per frame. Initial geometry 282.5 ms. With detailed rooms 515.8 ms during concurrent tests. These are short software-renderer samples under different loads. They do not establish the GPU cost of the rooms.
