# Rook 21 · the roof patrol

One Zone 5 quadruped circles the skylight over the living room. It starts when the player wakes, swings the ember-coloured sensor across its path and looks into the room twice per circuit. As awareness rises the lens and visor strips pulse faster and switch to deep red. Look up along the living room opening or use the roof debug view below. No extra keys. Add `&off=robodog` to remove it.

```js
__z1.setView(2.6, 2.75, 8.32, 0.72, -0.5)
__z1.ctx.systems.get('robodog').threat
```

The revised Rook is 1.72 times the original chassis scale. Its optical head pivots about 1.6 m above the roof, with swept receivers rising above it. The overlapping shoulder plates, segmented dorsal radiator, coolant lines and vented front mask were built directly into the rigid GLB parts. The slower 0.82 s walking cycle transfers weight between diagonal pairs. Each foot lifts 18 cm. The patrol still makes one circuit every 14.6 seconds.

The guard2 comparison uses the same low camera at world (2.93, 63.54, 8.57) looking toward (1.19, 63.69, 6.77), at 0.185 s into the patrol. The view command above gives a standing player's perspective. The guard patrols continuously, so allow one circuit for the face to turn toward you.

The guard uses the existing Zone 5 threat model with the level collider ray test and a perceiver following the original sensor path. To preserve detection behaviour, its sample height and cadence stay unchanged. The visible cone starts at the enlarged lens, higher than the gameplay sample. The visual light pool is approximate, especially at close range. Alert events use the existing event bus. It remains on the patrol path even when alerted. There is no chase, capture, combat or detector in this slice. No save data is written. Each new run resets its phase and awareness.

The moving assembly uses 14 shadowed meshes sharing one GI material, plus five unlit optical effects including six instanced visor strips. A lazy GLB supplies the five rigid parts. Each diagonal pair takes turns transferring its feet between world anchors sampled along the ellipse. A two-link solver places the knees around the fixed-length upper and lower legs. The ground plane is specific to this roof. Feet can intersect small details. The scan cone is additive and the light pool is projected onto the roof at the first collider hit. The beam does not contribute bounce light.

## Sources

- All geometry and its vertex paint are original, generated in `scripts/zoneone/build-robodog.mjs` with three 0.183.1, RoundedBoxGeometry, BufferGeometryUtils and GLTFExporter. Run with Node 22 and that three revision in a scratch directory to regenerate sentinel.glb. Copy the result to public/zoneone/assets/robodog.
- The scuffed metal shader reuses the game's Poly Haven concrete_panels albedo (CC0). The scanner, beam and pool are generated in code.
- The shipped GLTFLoader and Zone One's existing threat model, GI and post chain are reused.

The earlier shots under shots/robodog were captured against the original feature/maya stack and show the earlier skyline. The hero camera shows a sliver of the player at frame left. Some geometry such as the decorative parapet lacks a level collider, so the scan effect can extend past its silhouette. The rigid panels and clean mechanical edges could use more localized weathering.
In the low profile shot the old player mannequin is visible directly behind the machine. This is a gait inspection frame.

See the [combined demo review](demo-review.md) for measured frame times and test conditions.

## Enlarged guard review

The [before](shots/guard2/before.png) and [after](shots/guard2/after.png) images use the live scene and normal post effects at 1920×1080, with HUD hidden. Frame timings use a separate 320×180 gameplay view of the roof. Each measurement covered 12 animation frames after six settling frames with `?gi=fast&wake=0&perf=1&q=low` in headless Chromium using SwiftShader. The original run measured 1,800.8 ms per frame and 0.266 ms CPU time for the guard update. The enlarged guard run measured 352.3 ms per frame and 0.203 ms for its update. Other rendering jobs ran on the same host at varying loads. These samples cannot establish a speedup or predict hardware GPU performance.

A 900-step comparison at 60 Hz verified the original sensor positions and directions to within 1e-9. The enlarged scanner pivot varied between 1.54 and 1.66 m above the roof. The gait test checks all four foot corners against the skylight and parapet over a complete circuit.
