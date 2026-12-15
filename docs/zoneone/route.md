# The west crossing

Start a new run. Use E below the opening near the mattress. Follow the elevated bridge toward the gold ring. At the first amber crate, press E to sell its contents. Face the first resident a few steps farther on and use E again. Hold Shift to sprint. The crossing is about 3.14 km each way, just under six minutes of uninterrupted sprinting in game time. A short motor test can be run with `node --test scripts/zoneone/tests/route-run.mjs`.

| Leaving | Toll in credits | Value per crate |
| --- | ---: | ---: |
| Zone 5 | 8 | 4 |
| Zone 4 | 14 | 7 |
| Zone 3 | 20 | 10 |
| Zone 2 | 26 | 13 |

Use E at each shutter. There are 17 finds. The last two before each crossing cover its fare. Return travel is free. The existing one-resume rule applies. Your cleared gates and collected crates determine your balance. Starting again clears them.

E talks to a resident, a sentry or a vendor in one of five open shops. Q shoves a nearby pedestrian in front of you or a gate sentry. Each incident adds one star for a resident or two for a sentry. Nearby people react and sentries pursue locally. At five stars the run ends in arrest. A quiet period removes the first star after 14 seconds and one more every nine seconds.

The crossing is one traversable axis. The five shops are shallow walk-in spaces. The rest of the district blocks, distant station crowd and passing vehicles are scenery. Reaching the forecourt triggers arrival. The Lens has no playable interior or ending yet. The separate swim area is close to home. Use the wall winch to get back up.

## Sources and review

The geometry, movement, lighting details, script and sounds other than speech are original to this project. The deck and rails reuse the engine's existing Poly Haven CC0 [worn concrete](https://polyhaven.com/a/concrete_floor_worn_001) and [rusted metal](https://polyhaven.com/a/rusty_metal_02). See [speech sources and limits](voices.md) and [eight sample lines](shots/causeway/cast.mp3).

[Home](shots/causeway/flat.png) · [Bridge approach](shots/causeway/front.png) · [Market before surface pass](shots/causeway/before.png) · [After](shots/causeway/after.png) · [Open crossing](shots/causeway/gate.png) · [Crown](shots/causeway/crown.png) · [Arrival](shots/causeway/arrive.png)

These are HUD-free 1920×1080 renderer captures at low quality with fixed cameras. The deck still has strong glare and repeated fittings. The crowd uses instanced parts and simple gait cycles. It lacks facial animation. The arrival is visually sparse.
