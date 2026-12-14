# From floor 21

Default 17:42 UTC. Add &city=night for 22:42 or call
`__z1.ctx.systems.get('city').setTime('night')` / `setTime('golden')`.
Night changes the directional source, sky SH, backdrop, fog and metering and requests a fresh bake. Specular still uses the daytime sky at reduced strength outdoors.

The estate uses two box batches for near and middle massing and hardware. The shared facade shader intersects a shallow virtual room per pane. Balcony geometry ends at 225 m, roof plant at 410 m and facade detail fades toward silhouettes. Existing Lens, drones and five wall shells remain. The walls are taller but only a few arcs show between buildings from the flat. Deck space remains open around the block at y=3. Reflections are a cached 512×288 exterior pass projected into two moving normal fields. Fast turns cost another exterior draw and reflections can stretch at screen edges. Foam is masked geometry. The debris is static. No fluid simulation.

All new content procedural. Existing Poly Haven concrete_panels and qwantani_late_afternoon_puresky (CC0) supply concrete and sky. Core changes expose exterior batches, clip dead plume particles, cap the display sky after measuring its sun to prevent black half-float overflow, layer the fog and keep the clock in UTC. No ctx fields removed.

The HUD-free shots use fast probes, low quality, 1920×1080. The building profiles and balcony patterns are still repetitive. The Lens reads better against the clouds than the walls do. These are in-engine development frames.
