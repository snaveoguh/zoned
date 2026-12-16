# The Fold

Look for a turquoise ring at the far end of the first right turn off the crossing. There is another at the 32 m mark in Salt Quay. Use E on foot. L returns to the entrance on foot, even if you lost the ring. B unfolds the bike, N switches to the board. The preview shortcut is `?gi=fast&wake=0&tour=wilds&save=0`.

The north-south line at x = 0 connects the side streets. The port is at block zero. Every third block north connects to the next market quarter. Existing patrol progress determines which return rings open. A save during a visit resumes in Salt Quay. Finding the centre of a floating landmark adds an echo for this visit to the game. Echoes award no money.

## Generation and limits

Each 36 m parcel hashes integer coordinates into a regional palette and a choice of plaza, slab or split site. Nearest jittered seeds group neighbouring sites. The 9 by 9 working set moves in both directions. After ten blocks the scene shifts beneath the camera to keep rendering near the origin. Evicted instance buffers are released. The landmark discovery set lives for the run.

The street grade is level. Collision covers tower footprints. Doors, rooftop gardens and skyways are visual. There is no street population or car traffic in these generated blocks. The five sculpture families recur. The dense port and the offices have separate authored layouts.

## Sources

New code, shaders, geometric primitives and layouts in js/features/wilds.js and js/features/wilds/. No downloaded art, map geometry or fonts. Reference images informed the direction only. The three wilds shots were captured in the game with a staged camera.

## The Soundings

The village occupies block (0, −4) and repeats at eight-block intervals. The first right-hand ring off Holloway now brings you to its southern edge. You can start there directly with `?gi=fast&wake=0&save=0&tour=tree`. Press E by the ladder and hold W to climb. The deck is 24 metres up. Speak to the three residents with E. Move out of conversational range and use E followed by S to come down. The tree is one reused mesh with moving foliage. Residents share the character rig described in runner2.md.

The same controls start a climb at a building in the Fold. The route follows the podium and the top wing. The climb is guided and you cannot fall. E while climbing returns to the base. Roof equipment is cosmetic and the collision footprint approximates the roof. Houses and most building interiors remain scenery.

The catalog generates 500 exterior combinations from 25 floor plans, five street trades and four roof treatments. Tests hash generated shapes and dimensions with colour excluded. The 500 character records combine named identities, clothing, professions, headwear and short biographies. Characters reuse meshes, motions and lines. Buildings, village, vegetation, residents and shader art are original code. Wall and corroded metal maps are reused from the existing engine.
