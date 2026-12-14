# ZONE ONE · guards (robot dogs + drones): hand-over notes

Branch `claude/z1-guards` (base `claude/nice-heisenberg-kfzsju`). Brief: `docs/zoneone/briefs/guards.md`, overridden where it clashes by `docs/zoneone/briefs/ONE-SHOT.md` (being caught ends the run).

## Status at the pause (2026-12-14, owner's call): the threat model is done, nothing else

A second guards session (this file's top section) got as far as the shared model before the pause. **The game is unchanged**: nothing imports it yet (no line in `js/features.js`).

- **Done:** `public/zoneone/js/features/guards/threat.js`, the pure model that is to become `ctx.threat` (no three.js, no DOM, no clock; ~21 KB). `scripts/zoneone/tests/guards.mjs`: 16 node tests, all pass (the whole `tests/*.mjs` set: 35 pass). ZONE ONE lint: clean. Commit `c5fbae03`.
- **What it does:** `createThreat({ emit, los, zone })`. Guards plug in "perceivers" (`addPerceiver({ id, kind, pos, dir, sight, fov, hearing })`, the body keeps `pos` / `dir` current and reads back `state`, `awareness`, `sees`, `interest`). Per perceiver: a sight cone (the zone's `fov` half-angle and `sight` range, two line-of-sight rays: chest and head) or 1.7 m proximity, awareness that rises faster up close and decays out of sight, states `idle → suspicious → hunting → alert (searching) → suspicious → idle`, hearing (`noise(pos, radius, 'step'|'noise'|'loud')`: noise alone never spots you), `distract`, `report`, `stun` (EMP), the radio (one guard's sighting reaches the rest `relay` s later), `setModifier(id, { sight, hearing, react })` (disguises, Maya), `nearest()`, `reset()`. Global heat 0 … 5 (float; `level` = heat rounded up): noticed → 1, spotted → 2, every later incident in the run +0.5 (they remember your face), +1 per 30 s of being seen in a hunt, cools one level per `cool` s once everyone is idle. Tables: `ZONES[5..1]` (sight 11 → 26 m, react 2.6 → 0.7 s, dog hunt speed 3.6 → 5.9 m/s: in zone 5 you can outrun a dog, from zone 2 you can't), `HEAT[0..5]` (UNSEEN … PURGE: sight / react / speed multipliers, units, drone mode, sprayer). Events: `threat:near` (kind, dist, perceiver), `threat:clear`, `alert:raised` (perceiver, lastKnown, level), `alert:cleared`, `heat:changed` (level, prev, why), `threat:state` (status, prev), `threat:stunned`. Same results at 20 and 60 fps; nothing happens while dt is 0 (paused).
- **Reconcile on Friday** with the plan below (written before this code): this API names things differently (`addPerceiver` instead of agents, `level` 0–5 + float `heat` 0–5, with `state.heat = heat / 5`); the plan's `spawnDog` / `spawnDrone` / `emp` are body-side and belong in the entry system, on top of this model.
- **Next, in order:** `js/features/guards.js` (entry: build the model in `init`, `ctx.threat`, an allocation-free line-of-sight loop over `builder.colliders` that skips the robots' own boxes and adds private blockers for the non-colliding parapets / motor room / tank; feed `target` from the player each frame with `visibility()`; `player:step` → `noise(stepNoise())`; `combat:noise`, `combat:emp`, `maya:distract`; `run:started` → `reset()`; `ctx.run.persist('guards', …)` for level + detector held; `ctx.run.hold('guards')` during a capture warning, `ctx.run.ending('arrest')` when the stun fires, then `ctx.run.end('arrest')`), then lazy-load the bodies on `game:start`.
- **Findings worth keeping** (checked in code this time): glass panes are not colliders (sight through windows works on `builder.colliders`); `builder.rayDist` allocates per box, so write a loop for line of sight; `patchMaterial` sets `onBeforeCompile`, so chain it and extend `customProgramCacheKey` for armour shaders; outside the GI box `giIrradiance` returns sky SH (robots on the roof get sky light, their paws sample the ceiling probes); with three r183 `PCFShadowMap` a spot light's `shadow.map.depthTexture` must be read with `sampler2DShadow` + `shadow.matrix` (for volumetric beams through the roof holes), and `shadow.autoUpdate = false` skips the light's shadow pass entirely when idle.
- **Intro beat worked out:** at wake-up the camera (feet at 4.8, 6.65, eye 1.08, pitch 1.15) looks west and up through the living-room hole; a dog standing on the roof at the hole's west edge (x ≈ 2.3) with its head at y ≈ 3.5 is in frame through the hole, its lamp pouring into the room. Second dog: a sentry on the stair landing, seen through the gaps between the door and its planks. The Haze sprayer crosses the west sky, backlit by the low sun.

## The earlier session's notes (paused before any code)

The previous session was stopped while still reading the engine and planning, and pushed no code. Everything below is its research and plan.

- Read: `CONTRACT.md`, `docs/engine.md`, every brief, `main.js`, `systems.js`, `ctx.js`, `build.js`, `player.js`, `props.js`, `exterior.js`, `materials.js`, `audio.js`, the post uniforms, `smoke.cjs`, `checks/core.cjs` + `checks/thirst.cjs`, `lint.config.cjs`.
- Base branch smoke test on this machine: `lint ok (13 files, 2 warnings)`, `tests ok (11 passed)`, booted in 11.4 s headless, `core` and `thirst` checks ok: `ALL PASS` in 3 min 20 s. ESLint 10 is installed globally here, so the lint stage really runs.
- `claude/z1-core` did not exist on the remote yet (checked with `git ls-remote`), so there is no `js/features/run.js` / `ctx.run` to build against: code must use `ctx.run` only if present.

## Engine facts that matter for robots (checked in the code)

- Flat-local coords, `O = (0, 60, 0)`. Flat floor `y 0`, ceiling slab `y 2.45 … 2.75` **with colliders**, so the roof surface (`y 2.75`) is walkable for anything using the collider list, except the three `ROOF_HOLES` (kitchen `x 1.3–2.3, z 1.1–2.1`; living `x 2.4–3.9, z 5.9–7.3`; bedroom `x 9.8–11.6, z 6.1–7.7`). Rubble piles (no colliders) sit under each hole.
- The roof parapets, the lift motor room (`x 3.4–6.7, z −3.6–0.6, y 2.75–5.85`) and the water tank (`x 7.5–10, z 1–2.6, y 4.05–5.65`, floating box, no legs) are built `collide: false`. Robots need their **own** occluder / no-go list for them (for nav and line of sight). Don't add them to the shared collider list: it changes everyone's physics.
- The player **cannot reach the roof** (jump 3.4 m/s ≈ 0.59 m, step 0.34 m; nothing climbable gets near 2.75). The front door is boarded; the landing (`x 3.6–6.5, z −3.2 … −0.3`) is a closed box until the `street` session opens it.
- `builder.rayDist(o, dir, max)` is the line-of-sight test (colliders only). `ctx.inReach(point, reach, cone)` for E-to-use.
- Existing far Haze drones: `ctx.drones.list[i].b` (9 of them, 110–230 m up, exterior.js). The detector should also count these as drones.
- `post.final.u.hit` is unclaimed but `combat` (damage) will likely own it: use our own DOM veil for the stun / arrest fade. `fade` is main's.
- `state.heat` (0 … 1, "how hard the Programme is looking for you") is unclaimed: plan is to **own it** as `level / 5` (keep its meaning), with the integer level 0–5 in `state.guards.level` / `ctx.threat.level`. `state.stealth.*` and `state.npc.*` are seeded but belong to nobody here: read them at most, don't write.
- Lights: add only in `init`, never remove (recompiles every shader); turn off with `intensity = 0`; no new shadow-casting lights. Plan: one non-shadow `SpotLight` per dog head and per drone searchlight (4 total), plus mesh light cones (additive) for the visible beams.
- Budgets: ≤ 15 draw calls / 60k tris in view, `update` ≤ 0.3 ms avg, 60 KB script + 1 MB assets before WAKE UP. No new full-screen passes.

## Plan (files)

| file | what |
|---|---|
| `js/features/guards.js` | entry: `registerSystem({ id: 'guards', keys: ['KeyT', 'Pad14'] … })`, builds `ctx.threat` in `init` |
| `js/features/guards/perception.js` | **pure** (no three, no DOM): sight cone test (LOS injected), hearing, suspicion accumulation, states `idle / suspicious / alert / hunting / searching / returning / stunned / disabled`, heat 0–5 with decay, the per-zone table. Node-tested in `scripts/zoneone/tests/guards.mjs` (same result at 20 and 60 fps) |
| `js/features/guards/nav.js` | pure grid A* (0.25 m cells, `blocked(x, z)` callback built from colliders + the private no-go list) with string-pulling; one grid for the flat floor (`x 0–13, z −3.2–9`), one for the roof (`y 2.75`, holes + motor room excluded) |
| `js/features/guards/dog.js` | the robot dog: original design (armoured segmented torso, dog-like front/hind leg geometry, turret "lantern" sensor head on a neck actuator, antenna, hazard stencils), procedural trot with two-bone leg IK and foot planting, head scanning sweep, scan cone mesh + SpotLight |
| `js/features/guards/drone.js` | security quad (ducted fans, gimbal searchlight, nav lights) + the big Haze sprayer that crosses the sky every ~90 s leaving a sun-lit gas trail (instanced billboard puffs, recycled) |
| `js/features/guards/detector.js` | the easter egg (below) |
| `js/features/guards/fx.js`, `hud.js`, `sound.js` | sparks/stun flash, edge-of-screen threat markers + heat pips + capture veil, synthesised servo / footfall / rotor / alarm / detector-tick sounds |
| `scripts/zoneone/checks/guards.cjs` | headless check: robots live and patrolling, LOS spotting raises states + events, heat rises/decays, capture ends the run, `run:started` resets, detector prompt only at arm's reach |

Materials: no new downloads needed. Plan is painted-armour over the existing `rust` (rusty_metal_02) PBR set: wrap the material after `ctx.patchMaterial` (chain its `onBeforeCompile`, extend `customProgramCacheKey`) and mix a dark gunmetal paint layer over the rust using a wear mask from the rust texture's own luminance + edge noise. Scuffed edges, rust showing through, photoreal not flat.

## `ctx.threat` (planned API, additive)

Set in guards' `init`; other features ask for it at the moment of use (`ctx.threat?.…`), never in their own `init`.

- `level` (0–5), `heat` (0–1), `zone`, `table` (per-zone rows), `agents` (read-only list: `{ id, kind: 'dog'|'drone'|'sprayer', state, pos, awareness }`)
- `noise(pos, loudness 0–1, source)`: a hearing stimulus (gunshot, bottle). Also listened as the event `threat:noise`.
- `raise(levels, reason)` / `calm()`: other features bump heat (a failed gate check).
- `spawnDog({ id, route: [[x,y,z]…] world, zone, mode: 'patrol'|'sentry' })`, `spawnDrone({…})`, `remove(id)`: so `gate` (kennel line) and `street` (corridor patrols) can place real robots.
- `emp(pos, radius, seconds)`: disables robots in range (combat's EMP). Also listen to `combat:emp` in case they emit instead.
- `nearest(kind?)`: nearest agent + distance + bearing (the detector uses it).

Events emitted: `threat:near` (a robot coming within ~25 m, for Maya to growl/point; one object arg `{ id, kind, x, y, z, dist, state }`, once per approach), `alert:raised` (`{ id, kind, level, x, y, z }` when an agent turns suspicious/alert/hunting), `heat:changed` (`level, prev`), `guards:arrest` + `player:captured` (start of a capture), `run:ended` (see below).
Listened: `run:started` (reset everything), `maya:distract` (pos: robots in hearing range investigate it instead of you), `maya:bark`, `threat:noise`, `combat:emp`. Register each robot with `ctx.damageable.register(obj, { hp, onHit, onDeath })` if combat provides it (try in `init` and again on `systems:ready`). Read `ctx.player.disguise` / a suspicion multiplier if combat exposes one (name unknown yet: `ctx.player.suspicion ?? 1`).

## Per-zone table (draft, zones 5 → 1)

| zone | sight m | FOV° | react s | hearing × | heat decay (1 level per) | dog chase m/s | capture wind-up s | drone lock s |
|---|---|---|---|---|---|---|---|---|
| 5 | 18 | 110 | 1.2 | 0.8 | 40 s | 4.2 | 1.6 | 4.5 |
| 4 | 22 | 115 | 1.0 | 0.9 | 55 s | 4.6 | 1.4 | 4.0 |
| 3 | 26 | 120 | 0.8 | 1.0 | 70 s | 5.0 | 1.2 | 3.5 |
| 2 | 30 | 125 | 0.6 | 1.15 | 90 s | 5.4 | 1.0 | 3.0 |
| 1 | 36 | 130 | 0.45 | 1.3 | 120 s | 6.0 | 0.8 | 2.5 |

(Player runs 4.4 m/s: in zone 5 you can still outrun a dog on the flat.) Heat effects: faster/longer-sighted robots, at heat ≥ 3 an extra drone searches your last known position, at 5 everything hunts.

## Demo placement (in this branch, before the corridor exists)

- **Dog A** patrols the flat's roof perimeter; at each roof hole it stops and peers down, its scan light sweeping into the room below (you hear servos and footfalls through the slab). If it sees you through a hole it **drops in** (ballistic leap onto the rubble), hunts you on the flat-floor grid, searches your last known position, and if it loses you leaps back out through the nearest hole.
- **Dog B** is a sentry on top of the lift motor room (`y 5.85`), silhouetted against the sky, visible looking up through the living-room hole from near the south wall (`z ≈ 8`).
- **Security drone** orbits outside the west/south windows sweeping its searchlight into the flat through the glass. Hunting + you held in its beam for the zone's lock time (with a visible countdown) = tagged.
- **Haze sprayer** crosses the sky every ~90 s, visible from the windows and holes.
- When `street` merges, Dog B can move to their corridor with `ctx.threat.spawnDog(...)`.

## Capture = end of run (ONE-SHOT rules)

Clear warning first, never instant: the dog's head goes red with a rising charge whine and the HUD says so (break line of sight to cancel); the drone shows a lock countdown. Then the stun: DOM veil flash, `player:captured` + `guards:arrest`, a short fade, then end the run: `ctx.run.end({ cause: 'arrest', zone, time, by })` if `ctx.run.end` exists, else `ctx.events.emit('run:ended', { cause: 'arrest', zone, time, by })`. Only when **no** run module exists (`!ctx.run && !ctx.systems.get('run')`) show a minimal fallback end card and emit `run:started` ourselves. On `run:started`: robots back to their posts, heat 0, the detector back in its hiding place (it is per run, never in `ctx.save`). Resume-once: `ctx.run.persist('guards', { get, set })` with `{ v, level, detectorHeld, agents: [{ id, x, y, z, yaw, state, lkp }] }` so closing the tab mid-chase doesn't reset the robots; snapshot nothing while capturing. `ctx.save` holds nothing of ours (settings only, if any).

## The drone detector (easter egg)

Behaviour: no marker, no prompt until arm's reach (`inReach(p, 0.75, 0.8)`), prompt just "TAKE IT". Once held: T / D-pad left raises it (first-person viewmodel with a tiny canvas screen: bearing arrow + metres), and it ticks like a Geiger counter, faster and higher as the nearest drone (ours or `ctx.drones`) gets closer, stereo-panned by bearing. Diegetic clue: an occasional faint chirp from its hiding place as drones pass. Hidden again every run.
Hiding spot: not decided yet. Dev-only shortlist: jammed in the exposed rebar at the edge of a roof hole, reachable only by standing on furniture and looking straight up; or tucked under the living-room crate table. Never describe the spot in player-facing text; in code it will be one constant (`DETECTOR_SPOT` in `guards/detector.js`).

## What I'd do next, in order

1. `perception.js` + `nav.js` + node tests (pure logic first; 20 vs 60 fps equivalence).
2. `dog.js` model + gait + scan cone on the roof (patrol only), screenshot it at golden hour.
3. Spotting through holes → drop-in → floor-grid hunt → search → leap out; capture warning → run end; `run:started` reset.
4. Security drone + window searchlight + lock; Haze sprayer + trail.
5. `ctx.threat` API + events + integrations (damageable, EMP, Maya, gate spawn).
6. Detector easter egg.
7. `checks/guards.cjs`, `?perf=1` timings, 3–6 HUD-free 1920×1080 shots in `docs/zoneone/shots/guards/`, finish these notes (controls, URL switches: planned `?guards=calm|hunt`, `?heat=N`).

Commit and push to `claude/z1-guards` every 30–40 minutes.
