# Market grapple

Stand on a cross street in a rooftop market and look at a turquoise diamond just above a shop awning. A pale ring appears on the selected diamond. Press **R** or **LB** (Pad4) to zip to that aisle. Aim again for the next aisle, or look back towards the main causeway for the return trip. Dismount before using it.

The first row is 24 metres along the causeway. Each market has three rows on both sides of the road. The markers are tied to the market layout in `route/quarter.js`. They appear as one instanced batch for the nearest market. The animated tether and pulse are drawn during a crossing. All meshes are original Three.js primitives. There are no downloaded assets or real equipment models.

`grapple` registers in `js/features.js` and owns `ctx.state.grapple`, with `ready`, `active` and `phase` fields. Disable with `?off=grapple`. It takes a named controls lock during the arc, releasing on landing, reset, run end or disposal. It uses the existing airborne worker pose.

A jump stays within a single transverse street. It starts on the deck within 1.45 m of that row's centre and lands at the centre, keeping below overhead wires. The path checks the first unpaid gate and projects every sampled position through the same quarter boundaries used by pedestrians. Shops, hall exits, water and closed districts do not offer grapple shortcuts.

Run `node --test scripts/zoneone/tests/grapple.mjs` to exercise both directions and all districts, release on restart, protected areas and the gamepad. The browser check in `scripts/zoneone/checks/grapple.cjs` follows the first two hops with the player motor and route constraints running.
