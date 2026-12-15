# The maintenance worker

This page records an earlier model. See the [current runner](runner2.md) for the updated appearance, asset sources and rebuild instructions.

V toggles the engine's two views. WASD drives the gait, Shift runs and C crouches. Look at the sink and press E to scoop water and drink. Maya's pet event also triggers a reaching gesture. Disable this system with `?off=player` to use the original mannequin.

The worker is an original procedural adult, 1.83 m tall, with a 15-joint rig and 24,120 triangles. The model streams after the initial GI bake. It uses three skinned surfaces for workwear, hands, and the head with hood. Only the last one hides in bodycam. Vertex colours and a shader in bind coordinates add grime and short fabric threads. The engine's standard material patch supplies the SH grid and reflection probe. All meshes cast and receive shadows on the dynamic layer. The engine keeps camera placement, collision and input.

The feet use a two-segment leg solve to reach a flat ground plane. Arms follow authored shoulder, elbow and wrist poses for the reach, scoop and swallow in the 2.6 second sink event. No imported animation clips or motion capture. The drink assumes a normal approach to the sink. Moving or turning during the action can pull hands away from the tap. There is no adaptive grip or water simulation in the palms. The pet is a gesture with no adaptive target. Strafing can slide. The face, hair and clothing are visibly stylized at close range. The fingers are shaped but move together with each hand.

## Sources and reproduction

All geometry, skinning, surface colours and motion authored in code for this game. No third-party artwork or textures. Run `python3 scripts/zoneone/build-player.py` from the repo root with NumPy. To reproduce the smaller delivery asset run `node scripts/zoneone/pack-player.mjs` after generating the raw GLB, with offline tools `@gltf-transform/core`, `@gltf-transform/extensions` and `meshoptimizer` available. The browser uses the engine's Three r183.1 GLTFLoader and meshopt decoder added in the Maya branch. There is no build step to play.

Checks live in scripts/zoneone/tests/player.mjs and scripts/zoneone/checks/player.cjs. Shots in docs/zoneone/shots/player use fast GI, low preset and a 1920×1080 render with HUD hidden.

These comparisons were captured on the player branch before the rain front and new wall lettering were merged. The close third-person camera distance in detail.png is 1.65 m. The other frames use normal view distances. The first-person drink hides the vest triangles during the lean so that the chest cannot occlude the tap. The upper sleeves still fill the lower corners of the bodycam frame.

See the [combined demo review](demo-review.md) for measured frame times and test conditions.
