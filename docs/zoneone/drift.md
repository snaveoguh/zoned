# Drift integration

The opening stays in the flat. The first walk pulls the camera back after the wake sequence. V toggles view. The exterior orbit yields to movement. The body uses the CC0 MakeHuman source files listed in runner2.md. The split coat, head wrap, cap, belt and carried props are original geometry in the player generator. The folded bike is reduced on the pack. The long rod and holster are cosmetic. The skirt can still clip in extreme poses.

The wake, public crossing, ferry, generated streets and tower share the same run. The new systems use the feature registry. The player controller exposes a temporary floor override for the quay and generated streets. Keyboard intent clears on window blur because key releases in a different tab may be lost.

## Checks

- Ride hard toward the taxi stop, brake with Space and fold with B. The held brake must not launch the player. Release Space before jumping. The GLB regression checks ankle, knee and hip heights, loss of focus and interrupted riding.
- The red coupe uses four scalar suspension offsets packed into a vector. All four must start at zero. The default constructor set its fourth component to one, lifting one wheel a metre off the axle.
- The wheel comparison uses the same Salt Quay parking bay and camera. The garden and tower shots use staged cameras. The kick is framed at the third beat. The handspring clip uses stepped simulation for recording and is not a frame-rate benchmark.

Additional controls, provenance and limitations are documented in skate.md, combo.md, port.md, market.md, port-crowd.md, sharks.md, ferry.md, wilds.md and lens-lobby.md.
