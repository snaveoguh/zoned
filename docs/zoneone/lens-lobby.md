# The Lens transfer archive

After paying all four tolls, follow the Zone 1 crossing to the gold lift. Press **B** to fold a bicycle, then **E** to enter. Follow the paired amber lights to the reader beneath the five rotating rings and press **E** to search the archive. The rings align, the room changes colour and the record confirms Nora's transfer to Zone 1. To leave, turn around and press **E** at the WEST EXIT sign. The standard interact button on a controller also works.

The lift connects the last walkable bridge plate to a bounded room inside the central podium at world elevation 76 m. The decorative facade farther down the colonnade remains in place. Travel between the two stops is instant. This is a playable clue about Nora. The rescue and the rest of the tower remain unfinished.

## Integration

The system ID is `lens-lobby`. Its state lives at `ctx.state.lobby`. The `inside` and `complete` flags participate in the run's single resume. A new run clears both flags. The first successful search per run emits `lens:record`. Searching again rereads the same record. No credits or additional saves are created. The exterior route stops constraining the player inside. Use `?off=lens-lobby` for comparison.

The feature adds about 14 KB of JavaScript and no downloaded assets. The room uses one instanced architectural mesh, three generated signs including the one outside, five torus meshes and a central sphere. The room and exterior signage are mutually exclusive. Lighting and the reflection of the optic are approximations in the local material, using the regular engine post chain. The room is outside the apartment's GI volume.

## Sources and review

The fluted piers, brass archive banks, orbital indicator, signs, terminal, effect and sound cues are original procedural work. The shader reuses the existing CC0 [worn concrete texture by Poly Haven](https://polyhaven.com/a/concrete_floor_worn_001). Nora's name, occupation and transfer are from the project story bible.

[Approach](shots/lens-lobby/door.png) · [Chamber](shots/lens-lobby/lobby.png) · [Transfer record](shots/lens-lobby/record.png)

The captures use HUD-free, fixed review cameras in Chromium at 1920 × 1080 with fast GI and low quality. The browser check in `scripts/zoneone/checks/lens-lobby.cjs` pays each toll using salvage and tests entry, the reader and return. The Node tests in `scripts/zoneone/tests/lens-lobby.mjs` cover the lift boundaries and reader range.

The apartment smoke profile rounded the idle lobby update to 0.000 ms. With the player inside, 8,000 calls to the animation update in headless Chromium averaged 0.00185 ms each. This only measures the feature's CPU work and excludes rendering.
