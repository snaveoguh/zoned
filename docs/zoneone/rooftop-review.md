# Floor 21 release review

[Play the preview locally](http://localhost:8080/zoneone/?gi=fast&wake=0). The new route leads through the broken living-room ceiling. Stand under the opening between the mattress and the windows. Press E to pull up, then E at the window-side edge to come back. The street is still closed.

[Skyline](skyline.md) · [Movement](motion.md) · [Tags](graffiti.md) · [Parkour](parkour.md) · [Outfit](outfit.md)

[On the roof](shots/parkour/rooftop.png) · [Nora wall](shots/wall-art/after.png) · [Rain coat](shots/outfit/portrait.png) · [Canal](shots/skyline/after.png)

The roof and pull-up frames show the combined scene. The other folders include intermediate branches for comparison. The tags use cropped ambientCG Graffiti Set 001 masks and small hand-drawn story marks. The coat is skinned, without cloth simulation. The pull-up aligns to a single opening, with approximate grip placement. Towers still look modular and the water reflection is stale between camera movements.

## Measurements

Ran npm install, npx playwright install chromium and `W=224 H=126 QS=q=low node scripts/zoneone/smoke.cjs` on the combined code. **ALL PASS**, 49 Node tests, two lint warnings and all ten browser checks. Boot was 35.1 seconds, including a city update that reached 7.42 seconds. Inspect the result on a hardware GPU before a pitch.

The window test used `node scripts/zoneone/window-perf.cjs` on sequential archives of public/zoneone. Settings were ?perf=1, 320×180, low, fast GI, DPR 1 and Chromium SwiftShader. Each sample averages 13 intervals after 11 warm-up frames. Other CPU-intensive work was running on this machine. The variation is too large to attribute differences to individual changes or claim smooth playback. The merge snapshots for wall art and outfit had identical public and scripts trees to the listed PR branches.

| Cumulative change | Equivalent branch revision | ms/frame |
| --- | --- | ---: |
| Previous demo | 6252aad | 448.3 |
| Skyline | 0892ac7 | 422.0 |
| Movement | df5fa42 | 667.1 |
| Wall art | 45830ed | 835.8 |
| Parkour | 4a49b75 | 601.9 |
| Outfit | 849dced | 365.1 |
