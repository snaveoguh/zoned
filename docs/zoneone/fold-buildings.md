# Architecture in the Fold

Each district favours five of the 25 hand-authored building plans. The catalogue combines each plan with five ground-floor trades and four rooftop uses, yielding **500 distinct exterior configurations**. The façades are scenery. The building footprints still block the player and the shops have no interiors.

The street renderer batches geometry per parcel. Terraces, awnings, gilded shop signs, hanging lanterns, fabric, planters and other fittings appear within the surrounding nine parcels. More distant buildings retain their stepped wings, roof installations and window patterns. A single shared texture holds the names of all 25 architectural families in Reed script. Lit windows and reflections use shader approximations.

Each forest parcel surrounding the tree village contains six branching trees. The trunk positions also determine the collision rectangles. The centre and four metres around the perimeter remain clear. The forest replaces plaza relics within this band.

All geometry and layout code is original. The kit uses the game's existing Reed glyph paths from `features/billboards/script.js` and the existing CC0 `peeling_painted_wall` and `rusty_metal_02` material maps from `js/materials.js`. No additional external assets were imported.

Run `node --test scripts/zoneone/tests/{buildings,wilds}.mjs` to check geometry uniqueness without colour, finite dimensions, world reachability and forest clearance.
