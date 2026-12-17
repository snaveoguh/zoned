# Crossing combo

On foot, tap Q once for the existing shove, again during the motion to queue the next beat, then once during that beat for the finishing kick. Press V to see the full pose. Holding the key does not repeat it. A timed Q during an active theft can interrupt it. An earlier move briefly staggers the pursuer. The final beat stuns an active pursuer, and the existing recovery logic returns stolen credits.

The first shove keeps the immediate contact and wanted response. Additional contacts check range and facing again and cannot transfer to another character. Attacking bystanders or sentries still raises the wanted level. Switching to traversal, riding or swimming cancels the chain. A new run starts with no queued motion.

The poses and timing are original code on the existing [runner rig](runner2.md). There are no new render passes or models. The motion overlays the walk pose and uses the existing route proximity test. It does not simulate limb collisions. The first contact resolves before the arm reaches full extension, and the procedural crowd retains simplified reactions.

The Node checks cover the input buffer, frame boundaries and pose release. The browser check inspects the skinned hip during the third beat and tests a counter against the first patrol.

## Direction and timing

Hold A or D during a Q tap to sweep from either side. W + Q lifts the knee during the first two beats. A queued move remembers its direction even if you release the movement key. Third person shows the full twist. First person keeps the arms higher and reduces upper-body rotation.

Tap U to guard for a moment or time a Z dash with a pulse or attempted theft. A successful read opens a 0.68 second window to tap Q for a reversal. The guard has a short startup and recovery and takes 0.98 seconds to recharge. It cannot interrupt an attack. A reversal stuns a nearby active pursuer. Crowd recoil tilts or hops according to the move.

Inside the port, the market handles Q contacts and calls the same wanted system. Route prompts, attacks and pulse targets are suppressed there. The wanted timer continues to run.
