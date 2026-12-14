# ZONE ONE · `street` (leaving the flat) · handover

Brief: `docs/zoneone/briefs/street.md` (+ `briefs/ONE-SHOT.md`). Branch: `claude/z1-street`.

## Where it stands (paused 2026-12-14, owner's call)

**No code written yet.** This session read the engine and planned the work, then was told to stop. Nothing in
`public/zoneone/` has changed on this branch; the only file added is this note.

Done:
- Read `CONTRACT.md`, `docs/engine.md`, every core file (`main.js build.js materials.js gi.js exterior.js
  player.js post.js props.js ctx.js systems.js audio.js`), `features/thirst.js`, `smoke.cjs` + its checks, all 10 briefs.
- Baseline smoke test on this machine: **ALL PASS**, 3 min wall-clock, boot 9.1 s with `?gi=fast`,
  `thirst` update 0.008 ms. (4 cores, 15 GB, SwiftShader; eslint 10.1 on PATH, playwright works.)
- `claude/z1-core` did not exist on the remote yet, so there is no `ctx.run`. Plan: reset on `'run:started'`,
  and use `ctx.run.persist('street', ...)` only if `ctx.run` exists (ONE-SHOT.md).

Not started: everything below.

## Engine facts that shape this feature (so the next session needn't re-read it all)

- Flat-local coords, world = local + `O` (0, 60, 0). Flat interior x 0..13, z 0..9, ceiling 2.45. North is -z.
- **The front door** is the north wall's opening at local x 4.6..5.55, y 0..2.05 (wall spans z -0.3..0).
  `build.js stairwell()` builds a dead-end landing behind it: floor x 3.6..6.5, z -3.2..-0.3 (`floorConc`),
  side walls x 3.4..3.6 / 6.5..6.7 and back wall z -3.6..-3.4 (key `wallPlaster`), ceiling (key `ceiling`).
  The door leaf is a static ajar `obox` (key `cupboard`, collides) on the landing side; three planks (key
  `cupboard`, the lowest collides) are nailed across the frame on the flat side at z 0.05.
- The level builder is **sealed** and merges by material. `wallPlaster` is used ONLY by that landing, so its
  merged mesh (`ctx.level.meshes`, name `wallPlaster`) can be hidden/replaced outright. The door leaf and
  planks live in the shared `cupboard` mesh: remove them by zeroing the triangles whose centroid falls in their
  boxes (the merged geometry is non-indexed), and take their colliders out with `ctx.builder.removeCollider`
  (find them in `ctx.builder.colliders` by bounds). Then add an interactive door of our own on layer 1.
- Above the landing on the roof there's a `facade` box (x 3.4..6.7, y CEIL+0.3..CEIL+3.4, z -3.6..0.6): the
  stair core poking out of the roof. The exterior tower box (`exterior.js`) only covers x -0.3..13.3,
  z -0.3..9.3, y 0..59.7, so a core built north of the flat sticks out of it: build the core's own shell.
- **The world is flooded:** `exterior.js` lays a 40 km water plane at world y 1.4 (`WATER_Y`). Floor 0 of the
  tower is under it. So "the street at ground level" can't be at y 0 without fighting the city session's
  water. **Decided by the owner (2026-12-14): the Zone 5 street is a raised deck** on piles at about world y 3
  (the tower's first floor, ~2.86), with the flood visible in canals and gaps under the deck (real reflections
  for free). The stair core ends at that floor; the floors below it are flooded. This matches the seeded
  `state.npc.alert` keys `market` / `causeway`.
- **GI is one global probe grid** (`GI.giMin/giStep/giDims/giTex`, active only inside `GI.giBoxMin/Max`;
  outside it materials get sky SH, i.e. far too bright indoors). One box-projected reflection probe
  (`GI.envBoxMin/Max`, `envPos`) captured after each bake. `ctx.gi` may be replaced: `new ProbeGI(...)` writes
  the uniforms, and `ctx.rebake()` bakes whatever `ctx.gi` is. A bake blanks bounce light for its first pass,
  so mid-game it must be behind a fade, or avoided.

## Plan (what I'd build next)

Files (all ours): `js/features/street.js` (entry; one line under `// s` in `features.js`),
`js/features/street/{door,core,street,areas,gi,signs,rain}.js`, `assets/street/` (CC0 Poly Haven / ambientCG
asphalt, wet concrete, metal, brick; neon sign art drawn in canvas, our own words), `scripts/zoneone/checks/street.cjs`,
`scripts/zoneone/tests/street.mjs`, `docs/zoneone/shots/street/`.

1. **The door.** Strip the static leaf + planks + landing walls (above). Planks come off with a held E (pry,
   1.5 s, sound), then E opens a hinged door (layer 1, collider that swings). Hook for missions: if a
   `missions`/`media` system is live and wants a key, listen for `'street:unlock'`; otherwise the pry works.
2. **Corridor + stair core** north of the flat: a deck-access corridor along the tower's north face to a
   hollow cylindrical/square atrium (reference 2: looking up/down a shaft ringed by lit flats), a switchback
   stair round it, a lift shaft with doors (broken lift: the shaft you can see down). Floors 21 and 20 and the
   bottom two detailed; the 17 between are the same floor repeated (instanced stair flights, rails, doors,
   graffiti variants), so descending is real walking, not a teleport. Optional skip: the lift as a fade.
3. **Streaming + GI with no hitch.** Per area (flat, corridor/core floor, street block), a probe grid baked
   once (at load for the flat + core floor-21, lazily behind the door/lift for the street) and its atlas kept.
   Swapping area = swapping uniforms (giTex/giMin/giStep/giDims/giBoxMin/Max, env box + a per-area reflection
   cube), done where the previous area can't be seen (a door that closes behind you, a stair landing turn).
   Trick for the 21 floors: the core floors are identical, so bake ONE typical floor and slide `giMin` /
   `giBoxMin/Max` down by the floor height as the player descends: seamless, zero bakes. Geometry of far areas
   is hidden (visible=false) and colliders removed/added per area.
4. **The street** (~150 m + side alleys) on the raised deck: wet asphalt (`patchMaterial` wet:1, puddles,
   ripples from rain), our own fictional neon signs (canvas-drawn, emissive, bloom; pink/cyan; text like
   noodle bars, repair shops, "AGENDA 33" posters), stalls with tarps, pipes along facades, rubbish bags,
   steam vents (sprite particles), rain (GPU streaks, layer 1), puddle reflections of the neon, side alleys.
   Facades: instanced storefront modules + upper floors with lit windows. Optional: ambient citizens in grey
   utility clothing (reference 10) as simple walkers.
5. **Checks:** door opens, walk corridor -> stairs -> street, colliders hold, no console errors, area swap
   time, update < 0.3 ms, draw calls/tris in budget; 3-6 HUD-free 1920x1080 shots (door, atrium looking up,
   stair flight, wet neon street, alley).

## Controls / switches (planned, none exist yet)
E use (pry planks, open door, call lift). `?street=` for testing: `door` (start at the open door),
`core` (start on the floor-21 landing), `street` (start on the street).

## Notes from the first street session (also paused before any code)

A first session with this brief (started 18:46) got as far as measuring the engine and fixing a layout when
the owner paused the work. Nothing below is built; it's here so Friday starts further on. The layout already
matches the owner's raised-deck decision.

### Measured in the running game (headless SwiftShader, `?gi=fast&wake=0`)
- Sun: direction toward it (-0.888, 0.327, 0.323), WSW and 19° up; `ctx.sun.intensity` 9.38, colour
  (1, 0.81, 0.57); sky SH band 0 about (1.61, 1.66, 1.74). `CITY_CENTRE` (-3100, 0, 1150) is under the sun's
  azimuth, so a street running east-west has the low sun and the megacity at its west end.
- The stock sun shadow is an ortho box ±12 m round the flat (near 1, far 110, 4096²). A core north of the flat
  and the street are outside it: no sun shadows there, and the volumetric fog counts them as fully sunlit
  (`sunInfo.depthTex/vp`, visibility 1 outside the box). Each outside area needs its own sun depth map
  (render its static geometry from the sun once, swap `sunInfo.depthTex/vp` while the player is there), or
  core moves the frustum.
- `post.fog.u.boxMin/boxMax` (the dusty interior box) are never set by main: free for the atrium. Haze is 0.00028.
- The PMREM's size is part of a material's program key (`ctx.env.sky` is 2048 px tall, `ctx.env.flat` 1024).
  Per-area reflection cubes should be 256-px cubes like `ctx.env.flat` (1024 tall), and shaders can be warmed up
  with `ctx.env.flat` as a stand-in, so nothing compiles mid-game.
- 122 colliders at boot. Level meshes (triangles): `wallPlaster` 36 (only the landing's three walls: hide it
  outright), `floorConc` 48 (four boxes, the landing floor is one), `ceiling` 1524 (the flat's ceiling too),
  `cupboard` 96 (eight boxes: the door leaf, the three planks and four more). Merged meshes are non-indexed with
  36 vertices per box, so one box can be removed by finding its 36-vertex run and collapsing it.
- SwiftShader draws about 1 frame a second at 1280x720 and bakes a probe in about 36 ms. Set
  `post.adapt.u.init.value = 1` before a screenshot to snap the exposure.

### Player facts that shape the stairs
- `grounded` drops as soon as the feet are more than 0.05 m above the ground below (it steps up 0.34, looks
  4 m down); air acceleration is 2 against 10 on the ground and footsteps need `grounded`. If a stair's collider
  is its drawn treads, the player falls down every tread on the way down. Give stairs their own colliders:
  micro-steps of at most 0.045 m (64 a storey) or thin sloped boxes, with the treads drawn on top.
- A storey is 60 m / 21 = 2.857 m: 16 risers of 0.1786 m, two flights of 8, treads 0.27 m.

### The layout (flat-local metres; x and z are world x and z, y is world)
- Corridor x 3.6..6.5 from the door (z -0.3) north to z -9.8. Dog-leg stair shaft west of it (inside
  x 0.85..3.35, z -6.9..-2.4, its door in the corridor's west wall), lift shaft east (inside x 6.75..9.05,
  z -5.6..-3.0, doors on the corridor's east wall, out of service so you can look down it). The link block's
  outside is x 0.5..9.4, z -4.5..-0.3 and covers the facade skin north of the door.
- The atrium (reference 2) is a hollow drum north of it: centre (5.05, -19.3), void radius 7.5, gallery ring
  out to 9.5, outer wall at 15.5 (the corridor, stair and lift cut through its south side), about 16 flat
  doors and windows a ring, floors 1 to 26, so its roof is above our block: a steel lattice over an open oculus,
  the shaft of white sky. The bottom of the void is the flood, drawn as a dark mirror pool at y 1.41 that hides
  the stock water inside the drum. Floors 21, about 17, 12, 7 and 1 open and dressed; the rest have shut,
  boarded or bricked stair doors.
- The way out is floor 1, the raised deck (y 2.857, 1.46 m above the flood): round the floor-1 gallery to the
  north side, through a 6 m entrance hall in the ring (x 5.05, z -28.8..-34.8), out onto the street.
- The street runs east-west just north of the drum: south pavement z -34.8..-38.3, roadway -38.3..-45.3, north
  pavement -45.3..-48.8, north facades from -48.8; x -85..85 (170 m), with north-south side alleys. West half:
  low market sheds and stalls on the south side, so the raking golden sun reaches the north facades and the wet
  road, and the west end opens onto the flood toward the sun and the megacity. East half: a tall neon canyon
  (the drum and tall blocks on the south), closed at the east end by a barrier signed for the Zone 4 checkpoint.
  Gaps and canals in the deck show the flood underneath.
- Clear the site at init: `exterior.js` puts a tower (18 x 24 x 66 m) at (-70, -30), right in that street, and
  scatters 70 drowned low-rise boxes, 60 poles and 25 cars at random within ±260 m. Hide any instance whose box
  meets the street or the drum.

### The lighting it planned (not built)
- Its own material patch per area instead of the stock `patchMaterial`: per-area uniform objects (probe atlas,
  grid, GI box, env box and position), so areas never fight over the global `GI` uniforms; three's
  `lights_fragment_begin` chunk inlined with the directional `getShadow` swapped for the area's sun map;
  clustered emitters (neon signs, bulkheads, lit windows) read from a float data texture and a cell grid
  (at most 8 a cell), since the contract forbids new three.js lights; and the wet road mirrors the sign
  rectangles exactly (a ray against each sign's plane, sampling its canvas) on top of the box-projected env.
- Each area's probes baked in time slices inside `update`, into the area's own atlas (save and restore
  `renderer.shadowMap.autoUpdate`, the render target and `scene.background` around each slice), so changing
  area is a uniform swap: no `ctx.rebake()` and no frame with the bounce light blanked. Re-bake an area when
  the sun or sky changes (city's time of day).
- In the core, `post.fog.u.boxMin/Max` set to the atrium (dust in the shafts); in the street a heavier
  `post.fog.u.haze` (about 0.004 to 0.006); put the found values back on the way out.

### ONE SHOT
On `'run:started'` put it all back: planks on the door, door shut, core and street hidden with their colliders
out, `state.world` back to the flat. `ctx.run.persist('street', ...)` would only need `{ planksOff, doorOpen }`;
the player's position is the run module's.
