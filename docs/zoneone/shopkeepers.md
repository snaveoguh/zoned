# Crossing shopkeepers

The five walk-in job counters now have named workers. The local character catalogue supplies Saida Bahari at Silt Kitchen, Hawa Zaki at Sump Works, Salim Baya at Relay Nine, Imani Bahari at Orchid House and Juma Kalu at Aureate Salon. Their proportions, colours and headwear follow their catalogue entries. The original job interactions, payouts and recorded dialogue stay intact.

The nearest worker loads when the player gets within 38 m along the crossing. The shared GLB is read once for these shops, and each counter gets a single skinned mesh on approach. The workers breathe, glance towards visitors and gesture when a job changes state. Distant decorative stalls retain their simple silhouettes. The workers share facial geometry and have no speech animation.

Use `?tour=shop&save=0&gi=fast&wake=0` to start at the first counter. Press E for work. The smoke check verifies that the kitchen worker has the matching name, bones and shadow settings and that the work prompt is available.

## Sources

The worker rig and CC0 MakeHuman face and hand subsets come from the existing [player GLB](../../public/zoneone/assets/player/worker.glb). The code reuses the Lens commuter tailoring functions. The wrapped cloth courses, collar, apron, embroidery, work gestures, till, bowls, lamps and condiment shelves are original procedural work. The cloth shader adds a filtered weave and warm interior light to the existing GI and post chain.
