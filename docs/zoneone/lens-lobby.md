# The Lens

Pay the four crossing patrols, step off your ride at the west reception and press **E**. The office has two routes.

- Walk to the centre turnstile and press **E** to spend 2 CR on a pass. It lasts for the run.
- Take the open aisle on the left for free. The white ushers chase unpaid visitors. Hold **C** close to either side of a desk to hide. If caught, you return to reception with your credits intact.

Press **E** at the far window. Hold **W** and the indicated **A** or **D** to follow the facade grips. The top-right indicator shows metres climbed out of 144. At three points an Eye pauses progress. Tap **X** to phase it out for four seconds, then continue climbing. **E** cancels the climb.

On the roof, walk to the central terminal and press **E** to read Nora’s transfer record. Return to the edge where you arrived and press **E** to descend. The office door behind reception returns to the crossing.

## Scope and integration

The west reception and the descent use instant scene transitions. The exterior climb follows a scripted path with directional input. It has no free climbing, falls or simulated grip physics. The roof at 220 m is a playable archive terrace. The interior floors above reception are scenery. The transfer clue leaves the rescue unresolved.

The system creates the office and ascent geometry on first entry. It shares the scene, controls, post chain and collision list. The office uses local lighting outside the apartment probes. The climb owns a named movement lock and consumes the existing X pulse input only during ascent. The route restores the paid fee after rebuilding the balance. The lobby remembers the current stage, height, pass and record during the single resume. The first successful search emits `lens:record`.

Inspect the office with `?gi=fast&wake=0&tour=lens&save=0`. Append `&deck=climb` or `&deck=roof` for the facade or archive. The tour opens the crossing gates and supplies two credits. Ordinary runs still begin at home. The Lens browser check covers reception, hiding, pursuit, payment, the climb and the return. Node tests cover the station boundaries, direction changes and three Eye encounters at 20, 60 and 144 Hz.

## Sources

Reception signs, gates, offices, screens, ushers, skyline, terrace, Eyes, animation and sound cues are original procedural work. Office staff use the project’s original worker rig and generated wardrobe. The signage reuses the fictional script from the billboard system. The office shader uses the existing CC0 [worn concrete by Poly Haven](https://polyhaven.com/a/concrete_floor_worn_001). Nora’s name, occupation and transfer come from the project story bible.
