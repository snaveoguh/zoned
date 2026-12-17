# Drift integration

The opening stays in the flat. The first walk pulls the camera back after the wake sequence. V toggles view. The exterior orbit yields to movement. The body uses the CC0 MakeHuman source files listed in runner2.md. The split coat, head wrap, cap, belt and carried props are original geometry in the player generator. The folded bike is reduced on the pack. The long rod and holster are cosmetic. The skirt can still clip in extreme poses.

The wake, public crossing, ferry, generated streets and tower share the same run. The new systems use the feature registry. The player controller exposes a temporary floor override for the quay and generated streets. Keyboard intent clears on window blur because key releases in a different tab may be lost.

## Checks

- Ride hard toward the taxi stop, brake with Space and fold with B. The held brake must not launch the player. Release Space before jumping. The GLB regression checks ankle, knee and hip heights, loss of focus and interrupted riding.
- The red coupe uses four scalar suspension offsets packed into a vector. All four must start at zero. The default constructor set its fourth component to one, lifting one wheel a metre off the axle.
- The wheel comparison uses the same Salt Quay parking bay and camera. The garden and tower shots use staged cameras. The kick is framed at the third beat. The handspring clip uses stepped simulation for recording and is not a frame-rate benchmark.

Additional controls, provenance and limitations are documented in skate.md, combo.md, port.md, market.md, port-crowd.md, sharks.md, ferry.md, wilds.md and lens-lobby.md.

## Review of playable revision 357ed1e

The game and district register are served from `/zoneone/` and `/zoneone/catalog.html`. The register reads the same source modules as gameplay. Both JSON downloads contained 500 entries. The [art register](register.md) now shows staged portraits and building renders. Profile visits select a quay instance of that profile, which can be a lower-detail pedestrian. Building visits use the nearest matching parcel found in an outward search. Preview visits use save=0.

All 195 Node checks passed. The 38 unique browser checks were split across three successful runs of scripts/zoneone/smoke.cjs with W=224 H=126 QS=q=low. The groups ran against successive revisions during integration. The original group covered the bike, combos, character, driving, tower, objectives, port, sharks, board and Fold. The second covered the other 26 checks then present. A screenshot timeout and a later interrupted session required retries. The updated bicycle check passed before the interruption. The final four checks covered port, shopkeepers, skykin and wilds, including ascending the ladder and talking to a resident. All three completed groups printed ALL PASS. There was no single uninterrupted run of the final tree.

In the apartment, the 320 × 180 Chromium SwiftShader sample with perf=1, gi=fast, q=low, wake=0, save=0 and dpr=1 measured 464.0 ms/frame before this branch, 497.6 midway and 348.8 after the register and vegetation changes. These are 13-frame wall-clock samples after 11 warmup frames. They vary with host load. They do not measure user GPU performance, and individual features were not benchmarked separately. No real-device test.

The shops are a mix of detailed job counters and decorative facades. The repair motor still obscures some of the mechanic. Long-distance residents share simplified geometry, faces repeat and the housing clusters reuse silhouettes. Tree residents use text and gestures. Climbing follows guided surfaces. The upper office stack has no playable middle floors. The Fold road surface is flat, its streets are sparse and its towers have no walk-in rooms. The catalog count measures procedural variations, not individually sculpted models.
