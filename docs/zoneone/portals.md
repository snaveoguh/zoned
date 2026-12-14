# Exterior visibility from 21C

The city system asks which windows or roof opening can reach the camera. Reject an aperture only when it lies outside one frustum plane or when one uninterrupted interior panel covers its entire projection. Keep the city for the skylight. Refresh the planar mirror only with a potential view through a window or when outside. The apartment layout defines these apertures. Recheck them when moving walls. Append &portals=0 to force the previous behavior.

## Matched frames

[Always on](shots/portals/before.png) · [Culled](shots/portals/after.png) · [Raw samples](shots/portals/samples.json)

The two HUD-free 1920×1080 partition captures differ in **zero pixels** by ImageMagick AE. This is a diagnostic view of a wall. It verifies one hidden sightline. It does not certify every camera position.

Run `SHOTS=docs/zoneone/shots/portals node scripts/zoneone/portal-perf.cjs` against localhost:8080. Chromium SwiftShader, low, fast GI, perf=1, DPR 1, 320×180 timings. Frozen game time and detached camera with worker hidden. Two warmup frames then six samples per condition in balanced order. Alternate yaw every frame so both conditions have the same opportunity to redraw the mirror. Each cell gives the median.

| View | Cull | City submission ms | CPU through post ms | GL timer ms | Wall ms with readback | Draws | Triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Partition | Off | 1.95 | 8.50 | 928.68 | 943.35 | 173 | 376979 |
| Partition | On | 0.15 | 4.90 | 438.57 | 454.40 | 117 | 176281 |
| Window | Off | 2.25 | 14.85 | 774.65 | 813.05 | 256 or 265 | 375705 |
| Window | On | 4.60 | 8.80 | 1096.82 | 1121.40 | 256 or 265 | 375705 |

The hidden view removed 56 draws and 200,698 triangles. The window kept identical work and was slower in this sample. Other rendering jobs shared this CPU. Submission includes possible stalls. The GL query measures a software rasterizer. Wall time includes a one-pixel readback. The timings do not establish a hardware frame rate or an exposed-view improvement.

Both modes held 73 programs and 83 textures. Chromium reported a coarse 97.4 MB JS heap at the end. The existing 512×288 mirror remains allocated (about 1.69 MiB assuming 8-byte color and 4-byte depth). No GPU memory byte counter was available. All visibility code and captures are original to this project.
