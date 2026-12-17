# Worker locomotion

Press V for third person. Walk with W, reverse with S, sidestep with A and D, run with Shift, crouch with C and jump with Space. Walk into a wall and stop, then turn on the spot to see the weight transfer. The controls and speed remain unchanged.

## Stride and balance

The rig uses the distance travelled after collision resolution. Running at 4.4 m/s keeps the existing 1.36 m step and cadence of about 194 steps per minute. The hips rise over a planted leg during a walk. At a run they dip as that leg takes the load and rise during flight. The ribcage counters pelvic rotation, then the elbow and wrist follow the upper arm at different points in the stride. At rest the feet settle slightly apart fore and aft while breathing and a slower shift of weight move the torso and arms. Braking lowers the hips. A sideways cut leans the upper body into the change of direction. Pivoting in place transfers weight between feet.

Holding Shift and W starts a burst, then settles to 6.6 m/s with a step near 1.86 m. The right leg drives a high bound and the left makes a shorter catch. The free heel folds back, the loose left arm opens and the head counters the tilt of the shoulders. The vertical motion comes from the skeleton and leaves the camera, jump, collision and ground state unchanged. A running turn no longer adds pivot steps to the forward cadence.

The stance ankle holds a world position and heading. Each frame the solver transforms that target back into the moving hip's frame, limits corrections to 8.5 cm and 0.21 radians and releases the target before the foot swings. Both hips can lower together when a step would pull a boot off the ground. The leg solve accounts for the knee sitting 10 mm forward of the hip and 15 mm forward of the ankle in the original bind pose.

The floor is assumed level under each step. Sharp reversals, steps and fast pivots can exceed the correction limits and show some slip. The rig has no separate toe joints, so each boot rolls as a single piece. The current pass changes the pose of the existing worker from [player.md](player.md). No new assets or animation clips were added.

## Checks

The Node motion tests cover cadence at 20, 60 and 144 Hz, stationary pivots, world-space contact, reversal, resets, the leg solve, arm timing and phase wrap. Run `node --test scripts/zoneone/tests/{motion,bound,player-pose,bicycle}.mjs` for the movement cases.

An earlier comparison, before the alternating bounds, used the shipped GLB joint hierarchy in third person and six seconds of straight level travel sampled at 120 Hz. The first second was excluded. The figures below are mean horizontal speed of the right ankle in the middle of stance, where absolute wrapped stride phase is below 0.68 radians.

| Travel | Earlier rig | Revised rig |
| --- | ---: | ---: |
| Walk at 1.6 m/s | 0.0676 m/s | <0.001 m/s |
| Sprint at 4.4 m/s | 0.1792 m/s | <0.001 m/s |

This measures ankle motion under steady travel. It does not measure toe contact during roll or visual quality in turns. The earlier images in `shots/motion` show the original sidestep comparison. They predate this revision.
