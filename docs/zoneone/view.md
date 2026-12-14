# From floor 21

The default is a rainy 17:42 UTC, with the bright version at &city=golden and 22:42 at &city=night.
Call `__z1.ctx.systems.get('city').setTime('night')` with night, rain or golden to change it in place.
The preset changes the directional light, sky SH, backdrop, fog, occupancy, exposure, rain and reflections. It requests a fresh GI bake. Storm and night have extra startup cost. The exterior specular source stays the day sky at reduced strength.

The estate uses instanced shells and a shared facade shader that intersects shallow virtual rooms. The gallery geometry ends at 165 m, roof plant at 325 m and the room shader yields to a simple silhouette and light field at 570 m. The water projects a cached 512×288 exterior reflection through two moving normal fields. Fast turns cost another exterior pass. Reflections can stretch along screen edges. Foam is masked geometry and debris is static. There is room for the y=3 street around the flat. Service crossings start higher on the canal. The five taller wall shells are often occluded by the estate.

The new estate, service crossings, cables, rain, rooftop details, light halos and signs are procedural. Existing Poly Haven concrete_panels and qwantani_late_afternoon_puresky (CC0) supply concrete and sky. Core changes expose exterior batches, clip dead plume particles, cap the display sky after measuring its sun to prevent half-float overflow, layer the fog and keep the clock in UTC. No ctx fields removed.

See shots/view for HUD-free fast-probe low-quality 1920×1080 captures. Before, golden, night and roof document the first iteration. Rain and wide document the second pass before final tweaks to lamp halos, grain and fog. Repeated tower silhouettes and simple machinery still show through. Use scripts/zoneone/window-perf.cjs with a server on 8080 to compare the window at 320×180 with software WebGL.

See the [combined demo review](demo-review.md) for measured frame times and test conditions.
