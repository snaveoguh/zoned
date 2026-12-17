# Undertow skateboard

Press N on foot on the crossing or the market streets. N steps off on the ground. Switch to third person with V to watch the deck.

- W pushes in strokes. Shift increases push effort. Release W to coast, A/D to carve, S to brake. Hills affect rolling speed.
- Hold Space to compress, release to pop. Release with A or D for a kickflip or heelflip. S adds a shove-it rotation. Combine S and a side direction for a varial. Tap Space again in a plain ollie for a late flip.
- Land with the rotation complete and the deck facing along the direction of travel. A miss sheds speed. Clean tricks within 2.25 seconds chain up to 8×. These points never pay patrols. A new run clears the total.

The simulation uses the existing player capsule and gate constraints. The wood deck, trucks, wheels and underside paint are original geometry merged into one mesh on first use. The existing player skeleton takes a sideways stance with a procedural push, bank and tuck. Short steep transitions can leave wheels above the street. There is no rail grind, damage, ragdoll, vert ramp model or independent suspension.

Mechanics references from the user's project were [World2 player](https://github.com/snaveoguh/noun-wtf/blob/acceedb0f0e2eb4b0e6ba5360042ddb6bd605736/packages/nouns-webapp/src/miniapps/world2/skate/Player.ts) and [World2 tricks](https://github.com/snaveoguh/noun-wtf/blob/acceedb0f0e2eb4b0e6ba5360042ddb6bd605736/packages/nouns-webapp/src/miniapps/world2/skate/Tricks.ts). The board controller and art are new for ZONE ONE. No external assets were brought over.

Node checks cover pushes, rolling resistance, grades, carving, braking, trick timing and late landings at 20, 60 and 144 Hz. The browser check exercises the real collision and player pose hooks on the crossing.
