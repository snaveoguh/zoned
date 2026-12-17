# Courier suspension

Drive with W and S, steer with A and D, hold Shift for boost, Space to brake, and V to switch between bonnet and chase. T parks at low speed on the ground. Y transfers to the Halo from a street car. Controls are unchanged.

The driven coupe samples the road under each wheel. Spring preload balances 9.81 m/s² gravity on level pavement. Damper forces respond to relative velocity. The tyres extend at crests and compress on landing, with wheel travel limited to 105 mm either way. The body pitches under braking and acceleration, rolls against the turn and can lift clear of a crest at speed. Steering and drive lose authority in flight. The shader moves each axle end independently. The road shadow and lamp pool follow the surface. The chase camera filters vertical movement, trails acceleration and looks ahead into bends. Reduced motion disables added camera roll and throttle pull.

The suspension uses substeps of at most 1/120 second. Four height samples per tick are interpolated between substeps. The fine joint and cobble displacements are procedural approximations. Contact uses the road profile, without individual tyre collision meshes. This is arcade handling with lane assistance on the Halo. Traffic and parked cars do not simulate suspension. The route position still follows road coordinates in flight. Side impacts and underbody collisions are not simulated.

Original code and the existing Zone One procedural coupe are the only sources. Run `node --test scripts/zoneone/tests/suspension.mjs` to check drops, rebound, stable rest, load transfer and grade response.
