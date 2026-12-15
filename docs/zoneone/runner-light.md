# Runner lighting

The runner's black leather receives the room probe, but a single room reflection capture misses a broad reflection of the sky around the broken ceiling. The player materials approximate that contribution with a small grazing highlight and a minimum diffuse irradiance. Both use the city preset's existing spherical harmonic sky coefficient and the world-space normal, so the upper edges of the shoulders catch more light than the underside of a sleeve. The rest-space leather wear signal varies the reflection. Skin gets a weaker reflection.

The effect is specific to the worker. No world material, light, post pass, camera, rig or movement changed. The patch runs after the engine's probe lookup, before ambient occlusion. It adds no uniforms, texture reads or draws. Source is original GLSL in `js/features/player/skylight.js`. No new assets.

## Reproducing the comparison

Use `?gi=fast&wake=0&perf=1&dpr=1&save=0&q=low&city=rain`. After the worker loads, hide the HUD, use third person, call `setView(3.5, 0, 5.45, 4.8, -0.17)` and settle for 35 steps of 1/60 second. Set the camera to (1.74, 61.11, 4.85) looking at (player.x, 60.925, player.z). Capture at 1920 × 1080. The paired shots swap only the worker materials from 450b3a1 and this patch, at identical game time, exposure and fog frame. Both shader pairs were warmed before measuring the full render with a one-pixel GPU readback.

| Fixed interior frame, rain | Before | After |
| --- | ---: | ---: |
| Mean Rec.709 luma, upper back | 14.28 | 17.03 |
| Median luma, upper back | 9.30 | 13.40 |
| 90th percentile luma, upper back | 29.27 | 34.20 |
| Scene draw calls | 69 | 69 |
| Cached programs in shared comparison session | 77 | 77 |
| SwiftShader render + GPU sync, ms | 14,958 | 12,606 |

Luma is on the 0–255 scale in the fixed torso rectangle from (864,315) to (1050,551) exclusive. Bloom spilled outside a white silhouette render, so this uses the same interior rectangle in each PNG. The sleeve seams and shoulder highlights read more clearly. The back still runs dark. Timing is one warmed sample each on a shared, CPU-contended software renderer. The difference does not establish a speedup. The roof uses the same material and brighter outdoor sky GI, but roof, other weather presets and physical devices remain visually unverified.

[Before](shots/runner-light/before.png) · [After](shots/runner-light/after.png)
