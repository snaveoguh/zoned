# Salt courier

Use **B** on the central strip of the crossing, at least five metres beyond the roof. Press **W** to pedal, add **Shift** for a sprint, steer with the mouse or **A/D**, coast by releasing W and brake with **S** or **Space**. **V** retains the two camera views. Press **B** again to dismount before entering a shop or practising parkour. Use **E** to pay at a shutter. Cycling stops at the first unpaid gate and cannot enter the shop interiors, the flat or the flood. Turn off the bicycle with `?off=bicycle`.

The rider uses the same skinned worker as on foot. The legs and arms solve two-link chains against opposed pedals and the moving grips. Both wheels turn according to actual movement. The crank freewheels on the coast. Steering eases the rider into a lean. First person moves the eye above the bars and suspends the walking bob. The rider switches back to the normal motor on dismount or a new run. Returning after a one-time resume starts on foot.

The bicycle uses original procedural geometry, including the shaped tubes, carrier, bag, straps, brake levers, saddle, spokes, rims, hubs, pedals, chain and lamps. No external sources or textures were added. Rigid pieces share buffers to keep the assembled bicycle to eight scene draws, including its contact shadow, with 8,468 triangles. The bike builds on first use. The drive and assembly transforms took about 0.002 ms per step in a Node microbenchmark at 60 Hz over 10,000 steps after 1,000 warm-up steps. That excludes drawing, scene updates and the rider. The bicycle uses the engine's patched material, existing lights and post chain. A soft footprint is approximated by an oval outside the flat's shadow map.

## Checks and limits

`node --test scripts/zoneone/tests/bicycle.mjs` covers acceleration, coasting, braking, gate boundaries, dismount, geometry disposal and the actual GLB joint hierarchy across 96 crank samples. The target tolerances are 26 mm at the ankles and 25 mm at the wrists, not fingertip or shoe surface tests. The browser check rides in third person with the skinned player and verifies the brake and dismount.

This is a summonable bicycle. Mount and dismount are immediate, without a parked object, animation transition or physical kickstand. Its movement follows the level deck within 2.88 m either side of centre. It has no collision response against pedestrians or loose objects, wheel suspension, ramps or trick riding. The tires and chain use simplified geometry. The contact shadow is an approximation and the fingers have no grip animation.
