# From Holloway Heights to the Lens

Open [the apartment](http://localhost:8080/zoneone/?gi=fast). The normal run contains the markets, bike, cars, Halo, gardens, patrols and archive. No tour switch is required. Press M to see all five districts, current courier tasks, credits, patrol costs and any favour. The panel reads live state and leaves the simulation running. H hides the whole HUD.

1. Drink at the kitchen sink. Press E under the ceiling opening by the mattress to help Maya out and climb. Follow the west crossing.
2. Walk or press B to cycle. For a car, take the first left 24 metres along the crossing. Fold the bike with B, stand beside the coupe and press T. Maya travels with you.
3. Stay in town or use Y for the Halo. W accelerates, Shift boosts, A/D steer, Space brakes, V changes view. The first sign leads to the next patrol. E selects or cancels an open exit. Keep driving through the overhead sign. Y returns to the original street instead.
4. An uncleared exit places the stationary car 22 metres before the patrol. Stop with Space and park with T. The two amber crates before each patrol cover the demand if still available. Sell with E, or do courier work or earn a favour from a neighbour. Use E at the patrol. Return to the car and press T and Y for the next leg, or keep exploring on foot.
5. Once all four crossings are clear, select the Lens exit. Park, walk to the gold lift and read Nora's transfer record in the archive. This is the current story endpoint.

## Design and sources

- [The Level Design Book, Wayfinding](https://book.leveldesignbook.com/process/blockout/wayfinding) distinguishes directional signs from arrival markers. The cyan board gives 300 m notice, amber marks the exit and the arrival message repeats the destination. The dashboard updates distance separately so the objective can finish fading in.
- [Robert Nystrom, Update Method](https://gameprogrammingpatterns.com/update-method.html) describes update order. The driver resolves crossing the selected sign before publishing a new position. The other systems use the same route, wallet, gates and one-shot lifecycle.
- [Glenn Fiedler, Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) explains bounded simulation steps. The existing driving integrator subdivides at 120 Hz. The new approach test checks reaching the same exit across 20, 30, 60 and 120 Hz updates.

The road signs are drawn in code, including the arrows. Traffic reuses this game's procedural coupe and paint shader. The 1024 × 192 signs and moving vehicle pool are allocated on the first Halo trip. No external art, code packages or runtime dependencies were added.

## Limits and checks

The road uses location transfers at overhead signs. There are no physical slip roads. Six destinations repeat four times on the orbit. Traffic travels in fixed streams with simple following limits and a passing lane. There is no damage simulation or general side collision solver. City access still follows the existing streets and interiors. Reaching the archive does not rescue Nora.

The browser journey check starts at the first market, selects and cancels an exit, drives each leg with simulated input, parks, collects salvage, clears all four patrols and enters the lift. The test positions the player at the foot interactions. It does not test walking every metre of the trip. The older test links still work for art review.

[Before](shots/journey/before.png) · [After](shots/journey/after.png) · [First sign](shots/journey/approach.png) · HUD-free 1920 × 1080, low quality.

The apartment sample at 320 × 180 with gi=fast, q=low, perf=1 and dpr=1 measured 485.6 ms/frame before and 200.9 after on Chromium SwiftShader. Each run used 11 warm-up frames and 13 timed frames. The highway was inactive. Host variance is high enough that these numbers cannot establish a speedup or predict GPU performance.

[Route panel in the apartment](shots/journey/guide.png) at 1280 × 720 with the HUD visible.

## Night Swim and Salt Quay maps

M opens a live north-up street map in the Fold. Use − and + to zoom. From the default street view press − twice to see the full Fold with its district gates, Night Swim and all three train stops. The overview plots real coordinates and shows sealed gates in rust. On Salt Quay the local chart follows the waterfront, with Holloway, rail, Night Swim and ferry markers. The route column on larger displays follows the current jobs and gate clearances. The village retains its trail map and the west crossing retains its district guide. Connections between regions still use travel interactions.

The canvas draws at up to 15 updates per game second when open. It reads parcel footprints and shop entrances directly from the generated scene plan, projects local car positions onto the market street, and tracks origin shifts. The amber loop is a suggested drive. The map is schematic around trees and complex facades. All symbols are original canvas primitives. Tests in scripts/zoneone/tests/atlas.mjs check origin shifts, entrance labels, train and gate markers, and switching to the port.
