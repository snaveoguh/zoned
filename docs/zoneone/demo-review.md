# Zone One demo review

This branch combines [the estate](view.md), [Maya](maya.md), [the player](player.md), [the roof patrol](robodog.md) and [wall paintings](graffiti.md). Each link includes the asset sources.

## Play the scene

Serve public with `python3 -m http.server 8080 --directory public`. Open [the rainy flat](http://localhost:8080/zoneone/?gi=fast&wake=0). Remove `wake=0` to see the opening. Add `&city=golden` for clear golden hour or `&city=night` for night.

Look down at Maya and press E to pet her. K switches between sitting and following. V toggles third person. Shift runs and C crouches. Use E at the sink to drink. Look through the roof opening for the sentry.

## Capture notes

[View through the window](shots/combined/storm.png) · [At the window](shots/combined/watch.png) · [Inside the flat](shots/combined/company.png) · [Maya](shots/combined/maya.png)

The [feature folders](shots/) preserve earlier iterations, including the old lettering and clear sky. Combined shots use the final scene with the HUD hidden. They use fixed camera positions, stepped animation and the game's post pass at 1920×1080 with fast GI and low quality. The portraits use camera angles chosen for review.

The rain and backlighting help the skyline. Towers repeat, the zone walls are hard to see, and the water can stretch at reflection edges. Maya still has some paw sliding and floor contact issues. The player's hands have grouped fingers and the cup can slip during movement. The guard patrols and senses without a pursuit routine. The kitchen lettering is faint. These are working drafts.

## Frame time

Run `node scripts/zoneone/window-perf.cjs` against each revision served on port 8080, using the same script from the view branch for the baseline. It launches Chromium with SwiftShader at 320×180, fast GI, low quality, DPR 1 and `perf=1`. At the same window position it hides the HUD, waits 11 animation frames and times 13 frame intervals. Measurements are sequential single runs. Each row includes all previous changes. Small differences can reflect scheduling noise. The window view does not isolate character costs in close-up.

| Build | Revision | Mean ms/frame |
| --- | --- | ---: |
| main | `018adaa` | 207.4 |
| feature/view | `acbdecc` | 115.4 |
| feature/maya | `6fd607c` | 346.7 |
| feature/player | `eb0d64a` | 406.9 |
| feature/robodog | `0483ce9` | 233.7 |
| feature/graffiti | `b5a5205` | 228.6 |

This environment cannot establish a smooth hardware frame rate. The city update includes reflection rendering. Maximum city update times varied sharply across runs. For example, on the Maya branch a city update reached 4.26 s while Maya's update averaged 1.12 ms. That makes the difference between branch means unreliable as an estimate of the cost of animation.

## Verification

Ran `npm install`, `npx playwright install chromium` and `W=224 H=126 QS=q=low node scripts/zoneone/smoke.cjs` on the combined code. The suite printed **ALL PASS** with 43 Node tests, two lint warnings, and successful city, core, graffiti, Maya, player, robodog, run and thirst checks. Boot took 33.9 s and the largest city update reached 11.01 s during this software-rendered smoke run. Test on a target GPU before presenting the demo. The test checkout matched the combined public and scripts trees. Later changes only added screenshots and documentation.
