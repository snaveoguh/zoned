# The west crossing

Start a new run. Use E below the opening near the mattress. Follow the elevated bridge toward the gold ring. At the first amber crate, press E to sell its contents. Face the first resident a few steps farther on and use E again. Hold Shift to sprint. The crossing is about 3.14 km each way, about twelve minutes of uninterrupted sprinting at 4.4 m/s in game time. Press B in the central lane to ride the courier bike or dismount. A short motor test can be run with `node --test scripts/zoneone/tests/route-run.mjs`.

| Leaving | Patrol bribe in credits | Value per crate |
| --- | ---: | ---: |
| Zone 5 | 8 | 4 |
| Zone 4 | 14 | 7 |
| Zone 3 | 20 | 10 |
| Zone 2 | 26 | 13 |

Use E at each shutter. Each completed neighbourhood job buys one favour. The patrol lets you through for free if you have a favour. Otherwise it demands a bribe. Try Edda on the first right or Ivo on the first left. There are 17 finds. The last two before each crossing cover its fare. Return travel is free. The existing one-resume rule applies. Your cleared gates and collected crates determine your balance. Starting again clears them.

E talks to a resident, a sentry or a vendor in one of five open shops. Q shoves a nearby pedestrian in front of you or a gate sentry. Each incident adds one star for a resident or two for a sentry. Nearby people react and sentries pursue locally. At five stars the run ends in arrest. A quiet period removes the first star after 14 seconds and one more every nine seconds.

The crossing is one traversable axis. The five shops are shallow walk-in spaces. The rest of the district blocks, distant station crowd and passing vehicles are scenery. Reaching the forecourt triggers arrival. The Lens has no playable interior or ending yet. The separate swim area is close to home. Use the wall winch to get back up.

## Sources and review

The geometry, movement, lighting details, script and sounds other than speech are original to this project. The deck and rails reuse the engine's existing Poly Haven CC0 [worn concrete](https://polyhaven.com/a/concrete_floor_worn_001) and [rusted metal](https://polyhaven.com/a/rusty_metal_02). See [speech sources and limits](voices.md) and [eight sample lines](shots/causeway/cast.mp3).

[Home](shots/causeway/flat.png) · [Bridge approach](shots/causeway/front.png) · [Market before surface pass](shots/causeway/before.png) · [After](shots/causeway/after.png) · [Open crossing](shots/causeway/gate.png) · [Crown](shots/causeway/crown.png) · [Arrival](shots/causeway/arrive.png)

These are HUD-free 1920×1080 renderer captures at low quality with fixed cameras. The deck still has strong glare and repeated fittings. The crowd uses instanced parts and simple gait cycles. It lacks facial animation. The arrival is visually sparse.

## Measured limits

Window position (0.52, 0, 5.1) relative to the flat, yaw 1.85, pitch −0.08. 320×180, fast GI, low preset, DPR 1, wake and save disabled, perf enabled. Chromium software GL, eleven warm-up frames followed by thirteen frame intervals. Wall time includes scheduling and was highly sensitive to other work on this machine.

| Build | Mean ms per frame |
| --- | ---: |
| Before transit | 504.4 |
| Transit | 378.3 |
| Swim | 425.9 |
| Causeway with spatial speech | 258.1 |

The same causeway view took 884.2 ms during a separate movement check under concurrent load. These runs cannot establish a speed improvement or predict desktop or mobile GPU performance. The movement sweep showed a wall occluding the camera beside the west windows. It did not isolate the reported transient black marks.

Chromium decoded 203 MP3s covering 381.1 seconds. Web Audio analyser checks measured nonzero output on the first resident and first sentry in normal and wanted states. The full game played the final vendor after the gate check. Decoding verifies the files, not acting or pronunciation. The ordinary voice and alert voice share the same profile for each speaker. Each character's four blend weights refer to that group's stock profiles sorted alphabetically in the Kokoro voice bank. See [profile settings](voices/profiles.json).

The full smoke run (`W=224 H=126 QS=q=low node scripts/zoneone/smoke.cjs`) printed ALL PASS for all 13 browser checks. It started with 83 Node tests. The surface, speech and resume changes landed during this run. The route browser check ran with spatial speech. Separate final validation passed 86 Node tests, the complete speaker decode check and a browser replay through all four gates. ESLint reported two pre-existing unused bindings in build.js and props.js.

## Market crossing

The location and objective use the player’s current position, activity, balance, paid gates and archive state. Return journeys update the location too. Across 21 market blocks, corrupt patrols pursue on the main road and thieves pursue on side streets. Turn off their street to evade them. Half a second of contact costs at most 3 CR for a patrol or 2 CR for a thief. A stun can recover stolen credits. This is separate from the existing four zone gates. The blocks share a layout and upper storeys are scenery. The market work, pursuit rules and objective logic use original code.
