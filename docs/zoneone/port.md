# Salt Quay

Walk out of Holloway Heights and take the first left on the causeway. At the water taxi board, dismount and press E. The taxi is an instant transfer. Press E under the Holloway board to return. For review only, use `?gi=fast&wake=0&tour=port&save=0`.

The 2.26 km coastal walk circles the island. Face down the promenade on arrival. The market is on the right, with the first trader 8 metres ahead. Follow the seaward edge for 60 metres to board the ferry during its stop. Twelve staircases descend to the tide. Swim back to the wall and press E to climb out anywhere along it.

The quay loads on first arrival. Coordinates are metres of arc and inland offset, with an 80 m sea boundary from the path centre. A resumed swim or ferry trip starts on the adjacent dry deck. A district excursion resumes at the taxi if the district has no saved location.

## Sources and checks

The circular mesh, worn sandstone and plank shader, lights, stairways and taxi boards are original code in `features/port.js` and `features/port/path.js`. The water uses the existing exterior surface. No external assets were added for the quay. The player uses the normal motor with a local ground sampler. Shop fronts constrain movement. Smaller lights and bollards remain decorative.

Run `node --test scripts/zoneone/tests/port.mjs` to exercise coordinates, market bounds, stairs and water. The port smoke check covers the crossing, an obstructed stall, a swim, the climb and the trip back.

### Eastern span

The quay street continues east into the Fold along z=650. The wet road is part
of the quay shader, with the span stitched to the same vertex spacing and
the stays and lamp rails batched into one instanced mesh. Both are original
procedural geometry, adding two draw calls while visible. The optional water
taxi still works. The port node tests raycast both lanes and the junction.

### Bell divers

The seaward edge of Salt Quay has forty roaming mechanical observers. They swivel toward people within 12 m. A wanted player within 26 m draws the nearby observer into pursuit along the kerb. Its claws lift during pursuit. These patrols observe and follow only. Combat and damage are handled by other systems.

All geometry and materials are original code in `port/patrol.js`. Two instanced draws cover bodies and articulated claws. Only units within 108 m of the player along the quay are drawn. GPU frame cost has not been measured separately. The patrol uses the usual port entry and requires no extra controls.

## Faces, passengers and patrols

Use `?tour=person&id=283&gi=fast&save=0&wake=0` for Asha Omari. Nearby pedestrians and seated passengers share four original head meshes made in Blender 4.3 with scripts/zoneone/build-port-faces.py. The runtime imports the exported rings from port/faces.js and draws port/face-sheet.js once into a 1024 square atlas. Columns are open, blink, wary and speaking. The atlas drives animated expressions on the head UVs. Profile variations share four silhouettes. Low detail stand-ins remain at distance and during asset loading.

The editable file in shots/quay-faces/heads.blend has the atlas packed and switches columns on frames 1 through 4. It contains heads only. The game adds hair, garments and the animated skeleton. The lineup is a rig study on a plain background. The two Asha shots use the game renderer with a close camera and a selected expression.

The ferry has fourteen seated passengers. Boat translation no longer drives the player's gait. Forty articulated Bell divers patrol the quay, track nearby players and shadow wanted drivers. Their grapples are visual only. The crowd uses a bounded pool of nearby detailed characters. Hardware GPU cost has not been measured.
