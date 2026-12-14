# Rook 21 · the roof patrol

One Zone 5 quadruped circles the skylight over the living room. It starts when the player wakes, swings the amber sensor across its path and looks into the room twice per circuit. The lens turns red when awareness rises. Look up along the living room opening or use the roof debug view below. No extra keys. Add `&off=robodog` to remove it.

```js
__z1.setView(2.6, 2.75, 8.32, 0.72, -0.5)
__z1.ctx.systems.get('robodog').threat
```

Both inspection views use the live patrol. The close cameras track the chassis. The broad before and after use the same player placement.

The guard uses the existing Zone 5 threat model with the level collider ray test and a perceiver mounted in the moving lens. Its sight direction is independent of the chassis heading. Alert events use the existing event bus. It remains on the patrol path even when alerted. There is no chase, capture, combat or detector in this slice. No save data is written. Each new run resets its phase and awareness.

The moving assembly uses 14 shadowed meshes sharing one GI material, plus three unlit optical effects. A lazy GLB supplies the five rigid parts. Each diagonal pair takes turns transferring its feet between world anchors sampled along the ellipse. A two-link solver places the knees around the fixed-length upper and lower legs. The ground plane is specific to this roof. Feet can intersect small details. The scan cone is additive and the light pool is projected onto the roof at the first collider hit. The beam does not contribute bounce light.

## Sources

- All geometry and its vertex paint are original, generated in `scripts/zoneone/build-robodog.mjs` with three 0.183.1, RoundedBoxGeometry, BufferGeometryUtils and GLTFExporter. Run with Node 22 and that three revision in a scratch directory to regenerate sentinel.glb. Copy the result to public/zoneone/assets/robodog.
- The scuffed metal shader reuses the game's Poly Haven concrete_panels albedo (CC0). The scanner, beam and pool are generated in code.
- The shipped GLTFLoader and Zone One's existing threat model, GI and post chain are reused.

The roof shots were captured against the original feature/maya stack and show the earlier skyline. The hero camera shows a sliver of the player at frame left. Some geometry such as the decorative parapet lacks a level collider, so the scan effect can extend past its silhouette. The rigid panels and clean mechanical edges could use more localized weathering.
In the low profile shot the old player mannequin is visible directly behind the machine. This is a gait inspection frame.

See the [combined demo review](demo-review.md) for measured frame times and test conditions.
