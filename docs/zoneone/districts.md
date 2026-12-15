# Causeway districts

The route owns the scene and interaction hooks. Each district places its accessible shop on the negative lateral side, centred at the distance exported by `path.js` as `shopCentres`. The first opens 115 m along the causeway. The next four are 21 m beyond their gates. Each has a three-metre opening, lit jambs and a set-back counter. Other stalls are scenery.

| Zone | Shop | Street details |
| --- | --- | --- |
| 5 | Silt Kitchen | Torn moving awnings, produce crates, rain barrels and rust |
| 4 | Sump Works | Rooftop separators, copper pipework and yellow trim |
| 3 | Relay Nine | Repair kiosks, pink light bars and angled displays |
| 2 | Orchid House | Planted terraces and suspended lights |
| 1 | Aureate Salon | Gilded colonnades, larger trees, chandeliers and pale stone |

The original models, shader and fictional shop names live in `js/features/route/districts.js`. All forms use bundled Three.js primitives. No downloaded assets. Each frontage shares a box and lathe geometry and one material. The game only draws groups within 134 m along the route. A fixed seed preserves building and vendor locations. A vertex shader moves the figures and awnings without CPU skinning.

A Node check transformed all instance bounds into route coordinates and checked the entrance volumes up to 2.1 m tall. None intruded. The nearest frontage starts at 104.2 m and all scenery stays beyond 4 m lateral. The shopkeepers are stylised background figures with a small weight shift. They have no facial animation. The shader approximates daylight and dirt, and the luminous signs do not cast dynamic light. Browser appearance and GPU cost need integrated verification.
