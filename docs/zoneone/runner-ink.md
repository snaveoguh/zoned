# Kilima runner

[Model and game captures](shots/runner-ink/index.html) · [Editable Blender rig](shots/runner-ink/runner.blend)

Start the village with `/zoneone/?tour=village&save=0&wake=0&gi=fast`. V changes camera and Shift sprints while moving. The close-ups use a repositioned game camera. The third-person image shows the usual field framing with HUD hidden.

## Rebuild

Use Blender 4.3 and Node 22 at the repository root.

```sh
blender -b -t 4 --python-exit-code 1 -P scripts/zoneone/runner/build.py -- /tmp/kilima
cp /tmp/kilima/runner.bin public/zoneone/assets/player/
cp /tmp/kilima/{runner.blend,front.png,back.png} docs/zoneone/shots/runner-ink/
node --test scripts/zoneone/tests/runner-ink.mjs
```

Edit the Python mesh builders to regenerate both outputs. Manual changes saved inside the .blend alone do not propagate back to the generator. The file contains six vertex-painted objects on a 15-bone rig, with Open, Relax and Fist keys on the hands. The face has one fixed expression. Blender shows the base colours. The game adds the ink shading, moving folds and procedural poses.

The two batches in runner.bin each begin with little-endian uint32 vertex and index counts. Each vertex contains signed 16-bit XYZ in tenths of millimetres, three sRGB bytes, two bone IDs and one byte for the first weight. Indices are uint16. Keep the bone order in build.py aligned with player/print.js. The worker GLB supplies the live skeleton and fallback geometry. Hands use the same JS builder in Blender and at runtime.

## Source and cost

The character study came from this project's earlier art session. The meshes, colour patches and shader strokes were built in code for this runner. No third-party character geometry was imported. The runtime adds a 348,148-byte download for the two batches and reuses the hand mesh builder. The player system averaged 7.2 ms per update during a 320 × 180 software Chromium boot sample with concurrent rendering. That includes pose and garment updates and excludes GPU drawing. It is not a hardware performance benchmark.
