# ZONE ONE · floor 21C

Use feature/throughline for the integrated game. Press M for the [live route guide](docs/zoneone/journey.md). Main is separate. Serve with `python3 -m http.server 8080 --directory public` and open [/zoneone/?gi=fast&wake=0](http://localhost:8080/zoneone/?gi=fast&wake=0). Rain is the current default. Try &city=golden or &city=night. V changes perspective, K cues Maya, E interacts. Run with Shift, slide with C, vault with W + Space. Use E below the ceiling opening by the mattress and at its window-side lip to return. The roof bridge now reaches Zone 1. Use E for amber salvage, conversations, patrol demands and the winch below the west wall. Q shoves. A street at water level is still pending.

## Halo expressway

Use Y from a coupe, then E to select the posted exit. Y cancels the drive and returns to the original street. For testing, [launch the unsaved test drive](http://localhost:8080/zoneone/?gi=fast&wake=0&save=0&tour=halo). See [controls and limitations](docs/zoneone/skyway.md) and [street elevations](docs/zoneone/street-levels.md).

## Market streets and cameras

Start in the apartment. Use E below the opening for Maya and the climb. Take the first left on the crossing to find a [driveable coupe](docs/zoneone/driving.md). Press T on foot beside it. Stop on the main road and press O to see the skyline. At the Lens, park and use E at the gold lift, then read the archive.

## The runner and Rain Gardens

[Start the unsaved Zone 3 tour](http://localhost:8080/zoneone/?gi=fast&wake=0&save=0&tour=park). Press V to see the [new runner](docs/zoneone/runner2.md). Use B on the central path to mount or dismount the [courier bike](docs/zoneone/bicycle.md). W pedals, Shift accelerates, A and D steer and S or Space brakes. On foot the crossing now respects the normal sprint speed. Try vaulting a seat in the [park](docs/zoneone/greenway.md).

## The route to Zone 1

[Five courier jobs](docs/zoneone/errands.md) now fund every toll. E at a shop requests work or hands in the parcel. Follow the distance readout to the matching stockroom.

[Crossing and controls](docs/zoneone/route.md) · [Voice sources](docs/zoneone/voices.md) · [Window](docs/zoneone/shots/causeway/flat.png) · [Approach](docs/zoneone/shots/causeway/front.png) · [Swim](docs/zoneone/shots/swim/swimmer.png)

The Line 5 train, fliers and background commuters are scenery. The roof now connects a single walkable corridor across four toll gates. The rest of the city is mostly inaccessible. The next world pass needs connected streets, more working interiors and better handoffs between swimming, interiors and transit. Keep the original roof review below for context.

## Architecture and decisions

Keep Three r183 ES modules, registerSystem and additive ctx. Use engine probes, dynamic shadows and the existing post pass. Lazy GLBs and procedural materials keep the first bake independent of the cast. See [original integration](docs/zoneone/demo-review.md) and [roof review](docs/zoneone/rooftop-review.md) for asset provenance, controls, per-branch timings and pictures. The flat contains the hybrid fox/shepherd companion, a skinned player in a split black coat and scanned CC0 tags. The roof patrol uses a procedural quadruped. The skyline combines instancing, facade shaders, distant silhouettes, rain and a cached planar flood reflection.

## Review and changes since the roof pass

* [Exterior visibility](docs/zoneone/portals.md) skips work behind partitions. Keep the exterior when in doubt. The exposed view still has repeated floor plans, hard water edges and a reflection that freezes at rest.
* Slide and vault now sweep the route in steps of at most 1/60 s. The landing needs support. A blocked action consumes its tick so ordinary movement cannot replay it. Unsupported window escapes fell from 20/20 to 0/20 in the motor sweep. Five of six targeted tests failed on the previous code. The roof pull-up still uses approximate hand placement.
* [Runner in rain](docs/zoneone/shots/runner-light/after.png) uses probe lighting for leather highlights. Upper-back median luminance rose from 9.30 to 13.40/255 at 69 scene draws. Single synced 1080p frames took 14,958 and 12,606 ms on a busy software renderer. No reliable speed difference. The coat center still disappears into shadow.
* [Maya's stride](docs/zoneone/shots/paws/stride.jpg) advances with travel distance. Skinned pad slip at 60 Hz fell from 0.430 to 0.042 m/s walking and 1.311 to 0.036 trotting. See [sampling and limits](docs/zoneone/maya.md). Bright sun overwhelms facial markings. Turns and transitions need separate measurements.

## Methods

SFKB Brain MCP was unavailable. The accessible SFKB skills directory lacked the requested game guides. Used the matching markdown from snaveoguh/noun-wtf at 702c3e7, branch claude/skill-harvest. Applied same-frame-ab-cost, stepped-perf-harness and benchmark-noise-discipline with paired renders and draw counts. Used character-readability-lighting for fixed-camera luminance, locomotion-foot-slip for pad motion, swept-collision-never-tunnel and exact-rate-sims-any-fps for long frames, and tests-must-fail-on-old-code for regressions.

## Ranked next work

| Priority | Work | Visual | Gameplay | Cost | Prerequisite and acceptance |
| --- | --- | --- | --- | --- | --- |
| 1 | Profile first sight and frame pacing | High | High | Medium | Record hardware p50/p95, shader stalls and allocation bytes on a fixed flat-to-roof route before adding effects. Target 16.7 ms at 60 Hz. |
| 2 | Break up repetitive estates and repair reflection edges | High | Medium | High | Budget with exposed-view GPU timings. Compare moving window and rooftop shots for shimmer and stale water. |
| 3 | Recover coat and fur detail in direct sun | High | Medium | Medium | Match rain, clear and night exposure. Keep black leather dark and preserve eye highlights. |
| 4 | Hand contacts, Maya cornering and roof continuity | Medium | High | High | Add turn and grab fixtures, swept clearance and a supported companion path before extending the route. |
| 5 | Add an accessible service deck and spatial ambience | High | High | High | Resolve descent, collision, sound occlusion and navigation. Reserve y=3 above flood y=1.4. |

## Earlier verification through feature/paws

Installed npm dependencies and Playwright Chromium, then ran `W=224 H=126 QS=q=low node scripts/zoneone/smoke.cjs`. Lint passed with two warnings and 63 Node tests passed. The session stopped after nine browser checks passed. Reran the remaining check with ONLY=thirst and received ALL PASS. All ten passed across the two runs. A single uninterrupted full run on this revision is still outstanding. The earlier roof review documents the last uninterrupted pass.

On the busy software renderer the first boot took 54.3 s, with a 7974.7 ms peak city update. Maya, player and patrol averaged 0.276, 0.079 and 0.103 ms per system update, respectively. These exclude drawing. [Paired render samples](docs/zoneone/portals.md) show a hidden partition falling from 943 to 454 ms with readback, and an exposed window rising from 813 to 1121 ms. Verify on dedicated hardware.
