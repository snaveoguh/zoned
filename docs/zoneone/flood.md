# Flood rescue

Entering the water sends one `water:entry` event from parkour. Flood plays a low impact and two noise bursts, scatters droplets along ballistic paths, sends out three delayed rings and leaves a fading wake at each stroke. The splash toast points to two green lights on the west wall.

Swim to within three metres of the maintenance cradle at flat-local x −1, z 2.7. Press E or controller A to board. Flood calls parkour's `exitWater()`, takes over traversal for five seconds and restores the existing controller on landing, run end or disposal. The cradle rises just above the parapet before the player steps onto the roof at x 1, z 2.7 facing east. The rig is decorative outside the ride. It lowers itself automatically.

The console exposes `__z1.ctx.state.flood.lifting` and the current run's `splashes` count. To repeat the trip, jump from the roof into open water.

All geometry and effects are original procedural work using the existing Three.js dependency and the game's synthesised audio. No model, sound or texture downloads.
