# Pulse tag

Press **X** or controller **LT** to send one cyan wave. Both views work. The bodycam shows a spinning segmented dial during an encounter and briefly after a press. The wave follows the middle of the picture, favouring an engaged character close to the centre. It takes a quarter second to arrive. The expanding ring marks the end of the wave. A confirmed tag shows a five-second stun message.

Only hostile characters in `ctx.state.route.hostiles` participate. Residents, Maya and the independent roof patrol are outside this system. A successful tag sets the route character's `stun` to 5. Route handles the countdown and any stolen funds. A wall collider blocks tags. This is an arcade effect with a generous centre region and a fixed travel time.

Only one hostile robot at a time can return a pulse. The red ring shrinks for 1.25 seconds while the HUD says INCOMING PULSE, then the red wave travels for 0.45 seconds to the announced spot. A hit costs 25 health. At zero health, capture ends the run. A fresh run restores 100 health. The existing one-use run snapshot preserves health, with any travelling waves cleared on resume.

The HUD reads `ctx.state.fight.health`. The counters and warning flag live in `ctx.state.pulse`. Use `?off=pulse` to disable. The feature adds no external assets. Geometry, motion and additive colours are original Three.js effects, with sound synthesised by the existing engine.
