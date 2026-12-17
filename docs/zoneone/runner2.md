# Zone Five runner

The playable character now wears a black long-sleeve shirt with a short front and two pointed back tails, loose charcoal trousers, sneakers and a backwards five-panel cap. Press **V** to change cameras and **Shift** while running to see the tails lift. [Rear](shots/fit/view0.jpg), [front](shots/fit/view1.jpg) and [sprint](shots/fit/view2.jpg) were captured in Kilima with the HUD hidden and a close camera.

The original player-only geometry in `js/features/player/mantle.js` replaces the shared GLB clothing at load time. The existing eye surface remains. A narrower face covering conceals the missing lower face in the source rig. The cap follows the head, including the first-person visibility switch. Other characters retain their own outfits.

The shirt, legs and shoes share one 7,632-triangle surface. The cap adds one 1,724-triangle draw. `player/drape.js` integrates two damped springs, ripples the sleeves and legs, then updates mesh normals once per active frame. Frame cost hasn't been isolated. Cloth can intersect the body on deep bends. No extra downloads or outfit controls are required.

## Comic hands

Press **U** while grounded for an open guard, **Q** for a strike and **V** to swap cameras. The runner uses original geometry built at load time in `player/hands.js`. The [Small Jutsu cover](https://patch.gg/games/andrew-shwetzer/small-jutsu) informed the contrast between fingertips and cuffs. The meshes and colours are made in code. No reference assets ship with the game.

Both hands share the original skinned draw and use three sculpted forms, an open palm, a loose curl and a fist. Normal and position morphs blend before wrist rotation. Fingers move together along a single curl control. They do not solve individual contacts with props. No hardware frame cost was measured. The HUD-free captures in shots/hands use the game renderer with the combat phases held for inspection and a close camera for the external views.

## Earlier mesh and source history

Press **V** for third person. The existing 15-joint skeleton now carries a close-cropped head, shaped hands, a loose petrol work shirt over pale knit sleeves, reinforced black trousers and laced boots. The rust and stone stitches over the left shoulder blade identify the runner from behind. The overshirt stops at the hips so the legs stay visible through a stride or pedal stroke.

The Meshopt GLB is 875,176 bytes and contains 57,112 triangles across the existing Canvas, Face and Hands surfaces. Each vertex keeps its original body region in the first joint slot for the bodycam shader. Up to three more weights smooth the transitions at the shoulders, elbows, neck, wrists, hips and knees. The shirt hem shares weights with the thighs so each pedal stroke lifts the fabric. The collar, pocket stitching and seams move with the cloth.

The fingers curl toward the palm in a fixed pose. They cannot adapt to the width of a grip. Short tapered tufts follow the scalp normals. The face has a static gaze and vertex-painted stubble. It remains stylized in close-up. The shirt folds are modeled into the mesh and there is no cloth simulation. Deep leg bends can still look angular or clip the shirt.

## Sources

The MakeHuman community explicitly released the following data files under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) in September 2020, as recorded in each file's header. Credits go to Data Collection AB, Joel Palmius and Jonas Hauquier, with original target work by Manuel Bastioni.

* [hm08 basemesh](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj)
* [African male young target](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails/african-male-young.target)
* [Caucasian male young target](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails/caucasian-male-young.target)

The generator blends both shapes, keeps only the head, neck and hand regions and refits them in the worker's bind pose. Eyes, hair, clothing, shoes, rig and all surface colours are original procedural work. The supplied reference pictures guided proportions and layering. No image data is embedded in the model.

## Rebuild

From the repository root with Python 3, NumPy and curl available, run the following commands. The npm packages are offline asset tools and do not ship to browsers.

```sh
npm install --no-save --package-lock=false @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 meshoptimizer@1.3.0
python3 scripts/zoneone/build-player.py
node scripts/zoneone/pack-player.mjs
node --test scripts/zoneone/tests/player*.mjs scripts/zoneone/tests/runner-light.mjs
```

The generator checks SHA-256 hashes on the pinned data files. To rebuild offline, set `MAKEHUMAN_DATA` to a directory containing the three files above by basename. The playable build loads only the checked-in GLB. The browser check in `scripts/zoneone/checks/player.cjs` verifies both halves of the hem, both sleeves, camera switching and the sink interaction.

## Reviewing the changes

[Before](shots/runner2/before.png) and [after](shots/runner2/after.png) show the silhouette in motion. The [front view](shots/runner2/front.png), [face](shots/runner2/portrait.png), [garden vault](shots/runner2/vault.png) and [courier](shots/bicycle/after.png) are HUD-free 1920 by 1080 renders from the demo. The portrait exposes the fixed expression. The open fingers are especially visible on the handlebars. Contact shadows on the crossing are approximations. The full moving shadow map covers the flat.

The bodycam now limits zoom by the shorter screen axis and adds mostly monochrome grain after conversion to display space. This avoids amplifying noise in shadows and drawing a black strip at each wide edge. The player browser check reads the top and bottom rows. It cannot rule out every possible motion artifact.

## Frame measurements

Headless Chromium with software WebGL, 320 by 180, low quality, DPR 1, fast GI, perf enabled, no wake sequence or saved game. The flat view used 11 warmup frames and 13 measured intervals. The garden used six and ten respectively. Times are wall time per frame, including GPU emulation.

| Build | Flat window | Garden |
| --- | ---: | ---: |
| Before park and bike | 392.8 ms | — |
| Initial park and bike | 427.3 ms | — |
| First runner revision | — | 1,020.4 ms |
| Optimized runner and camera | 581.9 ms | 1,473.1 ms |

Concurrent browser checks and captures varied across samples. These runs establish that software rendering was very slow. They cannot isolate how much time each change costs on hardware. The final garden sample also recorded a 206.9 ms peak in the garden system during initialization. A hardware GPU run is still needed. The cadence test uses simulated time at 20, 60 and 144 Hz and is independent of render speed.

The [motion clip](shots/runner2/motion.mp4) cuts between a sprint in the gardens and a ride on the approach. It steps the motor twice per frame at 1/48 s per step and encodes 24 frames per second. The orbiting camera is scripted. The clip shows motion, not a performance benchmark. Nearby pedestrians still use the older low-detail bodies.
