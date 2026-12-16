# The Fold

### Coastal road

Following the eastern causeway drives directly into the Fold. Continue east
to Night Swim or follow the coast south to the Salt Quay bridge. The active
tile window uses a fixed world origin at (1180, 3, 182) and streams in
before either junction, without moving the player or camera. Only the
landward parcels are generated, with a separate seaward lane joining the
bridge mouths. Park to walk from the Fold to the port and back. The railway
is optional. The L return shortcut and transfer rings are disabled on this
route. The port tests check deck headroom and pavement across both mouths.

### Standalone visits and previews

Look for a turquoise ring at the far end of the first right turn off the crossing. The ring at the 32 m mark in Salt Quay leads to [Night Swim](night.md). Use E on foot. L returns to the entrance on foot, even if you lost the ring. B summons the hoverboard, N switches to the skateboard. The preview shortcut is `?gi=fast&wake=0&tour=wilds&save=0`.

The north-south line at x = 0 connects the side streets. The port is at block zero. Every third block north connects to the next market quarter. Existing patrol progress determines which return rings open. A save during a visit resumes in Salt Quay. Finding the centre of a floating landmark adds an echo for this visit to the game. Echoes award no money.

## Generation and limits

Each 36 m parcel hashes integer coordinates into a regional palette and a choice of plaza, slab or split site. Nearest jittered seeds group neighbouring sites. The 9 by 9 working set moves in both directions. After ten blocks the scene shifts beneath the camera to keep rendering near the origin. Evicted instance buffers are released. The landmark discovery set lives for the run.

The street grade is level. Collision covers tower footprints. Animated pedestrians walk the streets. Stop near a walker and press E to talk. Overhead cabs are scenery. The five sculpture families recur. The dense port and the offices have separate authored layouts.

## Sources

New code, shaders, geometric primitives and layouts in js/features/wilds.js and js/features/wilds/. No downloaded art, map geometry or fonts. Reference images informed the direction only. The three wilds shots were captured in the game with a staged camera.

## The Soundings

The village occupies block (0, −4) and repeats at eight-block intervals. The first right-hand ring off Holloway now brings you to its southern edge. You can start there directly with `?gi=fast&wake=0&save=0&tour=tree`. Press E by the ladder and hold W to climb. The deck is 24 metres up. Speak to the three residents with E. Move out of conversational range and use E followed by S to come down. The tree is one reused mesh with moving foliage. Residents share the character rig described in runner2.md.

The same controls start a climb at a building in the Fold. The route follows the podium and the top wing. The climb is guided and you cannot fall. E while climbing returns to the base. Roof equipment is cosmetic and the collision footprint approximates the roof. The tree houses are scenery.

The catalog generates 500 exterior combinations from 25 floor plans, five street trades and four roof treatments. Tests hash generated shapes and dimensions with colour excluded. The 500 character records combine named identities, clothing, professions, headwear and short biographies. Characters reuse meshes, motions and lines. Buildings, village, vegetation, residents and shader art are original code. Wall and corroded metal maps are reused from the existing engine.


## The night workshops

Use `?gi=fast&tour=building&id=0&save=0&wake=0` to start at a workshop. Change the ID from 0 through 499 to visit other catalog designs. On foot, press E at either lit door on the north and south faces of a Fold building. Use E farther along the wall to climb. Each plot has a single furnished shop floor with one of five trades. Upper floors, market props and distant skyline meshes have no interiors.

Take a commission at the counter on the left. Follow the order between the console on the right and the bench on the far wall. Collect payment at the counter. A completed job gives three respect points and a product you can sell to another trade. Stealing at the console before accepting a job closes that commission, costs ten respect and adds a wanted star. Both doors share job progress by parcel and plot. Resuming a run keeps commissions, earnings and stock. A new run clears them. The preview above disables saving.

Press E at the entrance or L anywhere in the shop to go back to the same doorway. The camera switches to first person inside and restores your street view when you leave.
