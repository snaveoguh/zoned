# Acrobatics

Use V to see the full body. On foot, press Z for a directional dash. Hold a direction and Shift before tapping Z to choose a move.

| Direction | Shift + Z |
| --- | --- |
| W, clear ground | Front handspring |
| W, facing a high wall within about a metre | Run up and spring back off the wall |
| W, parallel to a long wall within about a metre | Run along it and peel away |
| A or D | Side flip |
| S or stationary | Backflip |

Try the first market. Face the Lens and run along a shopfront just past the first crossroads. Use W + Shift + Z there, then try again in the middle of the crossing. Space still jumps or vaults and C still slides.

The parkour system checks a 64-segment path against the existing player collision boxes, the projected street limits and the next closed gate. It requires supported ground below the arc. While moving, it checks the current swept column again to stop at newly added colliders. No stunt crosses an unsupported gap. Movement is scripted, with no ledge grab or persistent wall attachment. First person keeps a level horizon. Third person rotates the skeleton around the pelvis and blends into the landing. Hand and foot contacts on the wall and during the handspring are approximate, without limb collision or hand IK.

The engine frame delta eases to 77% of normal around the apex and 91% during a dash. Reduced motion disables that effect. Reset and landing clear the scale. The source consists of original procedural arcs and joint poses on the existing player rig. No additional assets or dependencies.

Node checks exercise all six moves at 20, 60 and 144 Hz, test high walls, insufficient ceiling clearance, missing landing support and thin obstacles, and verify the actual first market layout. The browser check runs a market handspring.
