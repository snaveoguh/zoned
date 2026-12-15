# Halo orbital expressway

The [integrated game](journey.md) adds moving traffic and signed district exits. The description below covers the earlier test track.

To start in the car, open [the unsaved highway tour](http://localhost:8080/zoneone/?gi=fast&wake=0&tour=halo&save=0). The ordinary URL still starts in the flat.

On a normal run, follow the crossing 24 metres to the first junction and walk left to the far bay. Press T next to the coupe. Y transfers the car to the road and Y returns it to its original street, stationary. A resume on the expressway returns the player to the original street on foot. Gate progress stays unchanged.

| Input | Driving |
| --- | --- |
| W and Shift | Accelerate up to 72 m/s, about 259 km/h |
| A and D | Steer across six lanes. The car straightens relative to the lane when released |
| S or Space | Brake. Holding S continues into reverse |
| V | Chase or bonnet view |
| Y | Enter the circuit or return to town |
| T | Park at low speed in town |

The loop has 14.39 km of nominal route distance, with 27 metres of width, sweeping radial bends and a rolling elevation profile. The speedometer and lap distance use the centre circle as their reference. World distance varies slightly in bends. The lap counter tracks total forward progress. The road is clear for a time trial. There are no traffic collisions, physically connected slip roads, timed leaderboards or opponents.

## Visuals and sources

The road ribbon, lights, gantries, driver controls, deck profile and skyline are original procedural code. The billboards reuse ZONE ONE's original 2K screen-print atlas. No outside art or vehicle models were imported. Five estate towers and the expressway towers use an opaque interior core, a separate translucent glass facade, four profiles and a mixture of lit and dark floors. The facade shader approximates sky and building reflections. The car samples a 64-pixel cube map captured along its route every 100 m. Pop-in and repeating silhouettes remain visible, and the tower interiors are scenery.

The main street branch also changes the core player ground query in player.js and the low mist term in post.js. Both changes are needed for the shared collision and volumetric passes.

## In-game captures

[Earlier street driving](shots/skyway/before.png) shows the available road before this circuit existed. [Starting straight](shots/skyway/halo.png), [first bend](shots/skyway/bend.png) and [estate skyline](shots/skyway/estate.png) show the new build. These are HUD-free 1920 × 1080 renders at low quality.

## Checks

The full smoke run with all 27 browser checks printed ALL PASS at 224 × 126, q=low. All 137 Node tests passed including the complete simulated lap. The browser covered a shorter drive, the parking lockout at speed and returning to the same street.

### Apartment frame samples

With perf=1, gi=fast, q=low, dpr=1 and a 320 × 180 SwiftShader viewport, the same apartment view averaged 732.5 ms per frame on the driving build, 444.4 ms with graded streets and 503.9 ms with Halo and the glass towers. These short samples used 11 warm-up frames and 13 measured frames. Software rendering and variable host load make the differences noisy. No highway GPU timing was measured.
