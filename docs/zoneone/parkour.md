# Through the roof

From the mattress, walk to the centre of the patch of daylight under the living-room opening. Press E on PULL UP TO ROOF, or tap Space there. The player turns to grip the window-side lip. E on DROP INTO FLAT returns through the same opening. Maya stays in the flat. The roof is walkable and the guard can pass close by. The front door and street are still closed.

- Sprint forward with Shift and W, then tap C to slide. The slide brakes on contact or when it runs out of supporting ground.
- Walk or run at the low crate next to the mattress and tap Space while moving forward. A clear low obstacle with a supported landing triggers a vault. Try facing the south windows from just north of the crate. A normal jump remains available elsewhere.
- Press V to watch the body. The roof interaction also works in first person. Use `?off=parkour` for the old motor.

## Design and limits

The player motor checks an optional traversal callback before ordinary integration. The parkour system adds collision to the existing parapet, tank and motor house. Three motion curves drive the capsule and blend joint poses on the existing rig. No extra models, textures, dependencies or external animations. Traversal is original code. The design references the owner's [noun-wtf parkour motor](https://github.com/snaveoguh/noun-wtf/tree/6a8b39bd6fc18d646001df2b4d69d90e28934afc/packages/nouns-webapp/src/miniapps/world2/parkour/sim) for the distinction between a supported vault, slide and pull-up. No project files were imported.

The pull-up follows one authored opening. Hand placement is approximate. The coat tails can intersect the legs. The slide checks collision at the current frame and the vault samples level collision boxes at 9 cm intervals. No general wall runs, hanging system or unrestricted climbing. The guard is a patrolling sensor and has no capture routine.

[Before](shots/parkour/before.png) · [Reach](shots/parkour/reach.png) · [On the roof](shots/parkour/rooftop.png)

The before frame uses the wall-art branch. Reach and roof show the combined build with the new coat. All three use a fixed inspection camera and 1920×1080 output through the game post pass. The interior pair uses the same camera. The roof frame follows the actual climb, with a second camera above the opening.

## Running along a wall

Hold Shift and W within a metre of a long wall. Both sides work. The motor checks the contact on each step, projects the run along the face, and eases gravity for up to 1.22 seconds. Space kicks outward while retaining forward momentum. Release forward or sprint, steer away, or reach the corner to break contact. Turn toward a climbable wall to run up and pull onto the next supported terrace. During the vertical section Space jumps off and C drops. Walking straight into the same face gives a slower climb. Z still triggers the explicit stunt.

The movement reference was [noun.wtf's wallRun.ts](https://github.com/snaveoguh/noun-wtf/blob/acceedb0f0e2eb4b0e6ba5360042ddb6bd605736/packages/nouns-webapp/src/miniapps/world/engine/wallRun.ts). This implementation uses the Zone One motor, adds a ground launch and uses the existing rig. No noun.wtf art was used.

Kilima registers upper rooms, wind towers and balcony slabs alongside the original buildings. The Fold streams collision boxes for the podium and wings of each nearby building. Night Swim adds shop and tower volumes, service rooms and gangways. Roof support uses the same boxes as lateral collision. The live run needs a solid vertical face. Projected boundaries in the older market route retain their timed move. Decorative trim, sloping roof contours and hand or shoe contact are approximate. An overhang without a clear path blocks ascent.

[Wall contact](shots/wall-run/wall0.jpg) · [Kick](shots/wall-run/wall1.jpg) · [Roof](shots/wall-run/wall2.jpg) are game captures using a fixed inspection camera in the village. Kick and ascent were tested separately.

## Crossing the drying lane

Try `/zoneone/?tour=village&save=0&wake=0&alley=1&gi=fast`. This starts at the northbound end of a 24 m lane between two 8.8 m drying houses. The buildings also exist in regular Kilima. Only the start and one hint change.

Hold Shift + W, look down the lane, and tap Space at each wall. Forward momentum carries across each jump. The transfer preserves the sideways impulse for up to 0.94 seconds, subject to gravity, steering and collision. A Space press within 150 ms before contact is buffered until the first foot plant. A held key never repeats kicks. The next wall must be opposite the departing face. No transfer target or fixed jump count is scripted.

Keep W held to swing over a clear lip. Release W as the hands catch to hang, use A/D to shimmy, then W or Space to swing up or S to drop. The catch checks for clear hand space and samples a supported vault path. Hands use a blended pose rather than per-finger inverse kinematics. This works on solid, tagged building faces with a clear approach. Very wide gaps and blocking overhangs can stop a chain.

The game captures in [the lane](shots/alley/) use a repositioned camera with HUD hidden. The movement tests exercise both wall directions and three different kick timings at 20, 30, 60 and 144 Hz.
