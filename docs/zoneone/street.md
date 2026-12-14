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
