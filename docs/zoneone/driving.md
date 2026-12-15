# Courier coupes and camera movement

From Floor 21, use E at the opening near the mattress. Maya goes up first. Face the west crossing, follow it for 24 m and take the first left. Walk to the car at the end. Each market has three bays. Fold the bike with B before boarding.

| Input | Action |
| --- | --- |
| T | Take the nearest car or get out below 1.3 m/s |
| W / S | Accelerate or brake into reverse |
| A / D | Steer, with less lock at speed |
| Shift + W | Boost up to 126 km/h |
| Space | Brake |
| E | Call in a favour or bribe the patrol |
| V | Blend between bodycam and shoulder, or bonnet and chase in a car |
| O | While stationary on the roof or central crossing, frame a seven-second skyline shot. Look around, move or press O to cancel |
| H | Hide or show the HUD |

The camera turns toward the crossing as the player clears the roof. The Lens lift opens on the upper rings, then settles toward the register. Walking or turning overrides the reveal. Reduced motion skips the automatic sweeps and changes the optional panorama to a stationary high view.

## Sources and scope

The [coupe](motors.md), motion integrator, controls and camera code are original. I reviewed the Noun project on release/dec14-home-arcade for handling concepts in packages/nouns-webapp/src/miniapps/world2/van/physics.ts, systems/vehicles.ts and ring/drive.test.ts. The ideas carried across were bounded physics steps, speed-sensitive steering, temporary vehicle possession and testing at several frame rates. No Noun code or assets were imported.

The car uses 120 Hz or smaller steps, constrained to the road network and the last unlocked gate. The vehicle moves out of the bay when claimed. The opening camera arc smooths the change. The car and Maya have no visible occupants or boarding animation. The camera retracts at tight turns. Car boundaries approximate the chassis as a point with a margin. Corners can clip, and there is no vehicle collision simulation with pedestrians or traffic. One claimed car remains where you leave it until you take another or reset. Vehicle state is temporary.

Run the browser checks for driving and outlook and the Node driving tests at 20, 60 and 144 Hz. Screenshot comparisons are in shots/driving, with the earlier route in [causeway](shots/causeway/after.png). The [bike clip](shots/courier/motion.mp4) predates the last wrist and street lighting edits.
