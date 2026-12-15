# Zone Five runner

Press **V** for third person. The existing 15-joint skeleton now carries a close-cropped head, shaped hands, a loose petrol work shirt over pale knit sleeves, reinforced black trousers and laced boots. The rust and stone stitches over the left shoulder blade identify the runner from behind. The overshirt stops at the hips so the legs stay visible through a stride or pedal stroke.

The Meshopt GLB is 852,188 bytes and contains 59,916 triangles across the existing Canvas, Face and Hands surfaces. The head and wrists move as rigid units. The fingertips have a fixed curl and cannot close around different objects. Hair texture comes from small geometric curls on the scalp. The face is static and its vertex-painted shading looks stylized in close-up. The cloth has modeled folds and seams with no cloth simulation.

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
