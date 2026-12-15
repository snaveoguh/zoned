# Roof jumps and swimming

At an open stretch of the parapet, face outward and press forward plus jump (W or Up and Space, or gamepad). Walking alone stops at the parapet. A jump within 1.6 m gives enough lift to clear it. The normal motor integrates gravity and steering. A solid matching the tower footprint keeps the player outside its lower floors.

A long fall onto solid ground ends the run once. Entering flood water at y=1.4 instead keeps the run alive. The surface motor places the feet near y=0.34 and applies a small swell and stroke bob. Swim with WASD, arrows or the left stick. Hold Shift or the gamepad run control for a faster crawl. Release movement to coast into treading water. The shoulder camera checks the line from the swimmer to the camera. Both views stay above the water.

The playable water is a 26 m radius around the tower centre at (6.5, 4.5). This is a movement limit in open water. The flood extends beyond it visually. Swimmers collide with the tower, nearby submerged cars, posts and low buildings using their transformed bounds. Rotated bounds can stop the swimmer a little early. Small floating debris remains decorative. Surface swimming only.

`ctx.state.parkour.swimming` and `player.swimming` signal the movement state. Each entry emits `water:entry` once with the downward speed in m/s. A lift can call `ctx.systems.get('parkour').exitWater()` before placing the player above the flood and taking control. A new run also clears swim state.

## Checks

`node --test scripts/zoneone/tests/falls.mjs` drives the real Player and one-shot run in Node with a pinned clock. The 48 jump cases combine four edges, two speeds, 20/60/144 Hz and two surfaces. Water cases require a single splash, ongoing run and camera clearance. Solid impacts use a test deck at y=3 and require a single recorded death. Each case checks the next run can climb again. Other cases cover ordinary roof movement, skylight descent, steering back into the tower, gamepad and sprint strokes, floating, boundary, lift exit and collision cleanup. The scenery collision test uses a rotated instance.
