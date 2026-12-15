# Service causeway

A continuous elevated deck connects the western roof opening at (−0.3, 62.75, 7) to a landing 160 metres from the Lens. Follow the narrow walkway west from the roof. The first 15 metres are 2.38 metres wide. It then flares to eight metres. Four shutters cross the route at radii of 2580, 2060, 1540 and 1020 metres from the centre. The five shops have three-metre openings on the negative lateral side. Return to the flat along the same route.

The path module exports point and coords for track coordinates in metres. The owning system controls the shutters with setGate, then runs update after movement. Overlapping floor boxes use the existing capsule motor. Projecting the player onto the track bounds keeps the player inside the sloped rail line without stair-stepping along axis-aligned boxes. The route owns physical support for each recessed shop. Shop interiors are shallow alcoves. Passing a toll, opening its shutter, and tracking paid state belong to the parent feature.

All geometry and paint masks are original code. Three instanced groups carry the deck, structural steel and lights, with one additional batch per closed shutter. The deck and steel use engine-patched standard materials. Directional supports and lamps are decorative, and the piers have no underwater collision. Lane paint fades with distance. Gates open immediately. The third-person camera can cross a shop wall or shutter because their trim is visual.

Run `node --test scripts/zoneone/tests/route-path.mjs` to check the projections, diagonal supports, gate limits, shop entrances, exit and cleanup. The test samples three lanes every 31 cm against the real ground query. Integration screenshots and timing belong with the combined causeway pass.
