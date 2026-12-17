# Courier coupes and camera movement

From Floor 21, use E at the opening near the mattress. Maya goes up first. Face the west crossing, follow it for 24 m and take the first left. Walk to the car at the end. Each market has three bays. Fold the bike with B before boarding.

| Input | Action |
| --- | --- |
| T | Take the nearest car or get out below 1.3 m/s |
| W / S | Accelerate or brake into reverse |
| A / D | Steer, with less lock at speed |
| Shift + W | Boost up to 126 km/h |
| Space | Handbrake. Tap during a turn under power to slide, then countersteer or lift to recover |
| E | Call in a favour or bribe the patrol |
| V | Blend between bodycam and shoulder, or bonnet and chase in a car |
| O | While stationary on the roof or central crossing, frame a seven-second skyline shot. Look around, move or press O to cancel |
| H | Hide or show the HUD |

The camera turns toward the crossing as the player clears the roof. The Lens lift opens on the upper rings, then settles toward the register. Walking or turning overrides the reveal. Reduced motion skips the automatic sweeps and changes the optional panorama to a stationary high view.

## Manual steering

Start beside the red coupe with `?tour=village&save=0&wake=0&gi=fast`. At the Sun Gate fork use the right part of the road to take the east descent. Straighten the wheels to hold your world heading. The valley uses free movement between static collision boxes. Guardrails, closed gates and city building bounds still constrain cars. The gate and bridge require actual steering. Use S to slow before tight bends.

The chassis runs up to 120 physics steps per second at 60 Hz, with four ground probes, compression stops, rebound damping and a separate chase camera. Body yaw can outpace momentum. Hold throttle with steering after a handbrake tap to sustain a power slide. The HUD shows slip in degrees. Straight braking stays available with Space. This is an arcade tyre model. Wall contacts use simplified bounds and curb and dirt heights are approximations. Hardware frame cost has not been measured.

## Sources and scope

The [coupe](motors.md), motion integrator, controls and camera code are original. I reviewed the Noun project on release/dec14-home-arcade for handling concepts in packages/nouns-webapp/src/miniapps/world2/van/physics.ts, systems/vehicles.ts and ring/drive.test.ts. The ideas carried across were bounded physics steps, speed-sensitive steering, temporary vehicle possession and testing at several frame rates. No Noun code or assets were imported.

The car uses 120 Hz or smaller steps, constrained to the road network and the last unlocked gate. The vehicle moves out of the bay when claimed. The opening camera arc smooths the change. The car and Maya have no visible occupants or boarding animation. The camera retracts at tight turns. Car boundaries approximate the chassis as a point with a margin. Corners can clip, and there is no vehicle collision simulation with pedestrians or traffic. One claimed car remains where you leave it until you take another or reset. Vehicle state is temporary.

Run the browser checks for driving and outlook and the Node driving tests at 20, 60 and 144 Hz. Screenshot comparisons are in shots/driving, with the earlier route in [causeway](shots/causeway/after.png). The [bike clip](shots/courier/motion.mp4) predates the last wrist and street lighting edits.

## Verification

The preview uses ordinary ES modules. All 25 browser checks passed across separate runs after an interrupted smoke test. The final batches printed ALL PASS. The camera clip is a 20 fps fixed-step capture of the live game switching from shoulder to bodycam and back. The bicycle becomes visible once the camera has cleared it. The panorama stills show the same point before the sweep and partway through.

The table uses the same apartment view in Chromium SwiftShader at 320 × 180 with gi=fast, wake=0, save=0, perf=1, dpr=1 and q=low. Each run warmed for 11 frames then averaged 13 frame intervals. Historical runs substituted the corresponding JS tree while leaving assets and the HTML shell fixed. These short samples are noisy and measure software rendering. They do not establish desktop or phone frame rates.

| JS version | ms/frame |
| --- | ---: |
| 44af0dd before the markets | 263.1 |
| eecb04f with the markets | 642.1 |
| 34390b5 with driving and camera pans | 732.5 |
| Experimental per-block draws | 491.5 |
| Experimental single batch with distance culling | 751.5 |

The preview retains 34390b5. Per-block draws broke the draw budget check. The single batch experiment passed the browser and unit checks but failed to improve the measured frame time and introduced a risk of distant housing appearing abruptly. Both experiments were discarded. The flat remains significantly slower than the earlier baseline. The apartment measurement excludes active driving and an actual GPU performance pass is still needed.
