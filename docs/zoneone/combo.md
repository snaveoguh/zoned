# Crossing combo

On foot, tap Q once for the existing shove, again during the motion to queue the next beat, then once during that beat for the finishing kick. Press V to see the full pose. Holding the key does not repeat it. A timed Q during an active theft can interrupt it. An earlier move briefly staggers the pursuer. The final beat stuns an active pursuer, and the existing recovery logic returns stolen credits.

The first shove keeps the immediate contact and wanted response. Additional contacts check range and facing again and cannot transfer to another character. Attacking bystanders or sentries still raises the wanted level. Switching to traversal, riding or swimming cancels the chain. A new run starts with no queued motion.

The poses and timing are original code on the existing [runner rig](runner2.md). There are no new render passes or models. The motion overlays the walk pose and uses the existing route proximity test. It does not simulate limb collisions. The first contact resolves before the arm reaches full extension, and the procedural crowd retains simplified reactions.

The Node checks cover the input buffer, frame boundaries and pose release. The browser check inspects the skinned hip during the third beat and tests a counter against the first patrol.
