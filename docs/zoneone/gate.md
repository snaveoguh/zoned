# ZONE ONE · `gate`: the Hollow Gate checkpoint and money (status: PAUSED, nothing built yet)

Paused on the owner's decision (relayed 2026-12-14) before any code was written. This file is the hand-over:
what was learned about the engine, the decisions already made, and the build plan, so a session can start
straight away on Friday. Branch: `claude/z1-gate` (base `claude/nice-heisenberg-kfzsju`).

## Where it is

- **Done:** read the brief (`docs/zoneone/briefs/gate.md`), `ONE-SHOT.md`, `CONTRACT.md`, `docs/engine.md` and
  every engine file (`main.js`, `ctx.js`, `systems.js`, `build.js`, `player.js`, `materials.js`, `gi.js`,
  `post.js`, `exterior.js`, `audio.js`, `props.js`, `features/thirst.js`, `smoke.cjs`, `checks/*.cjs`).
  Ran the base smoke test: ALL PASS, boot 11.3 s headless, lint works here (an ESLint 9+ is installed).
  Checked network: Poly Haven (`api.polyhaven.com`, `dl.polyhaven.org`) and ambientCG are reachable, so CC0
  textures can be downloaded. `convert`, `ffmpeg` and Python PIL are installed (for WebP conversion).
- **Not started:** every file below. No `claude/z1-core` branch (so no `run.js`) existed on the remote yet;
  no other `claude/z1-*` branch either.

- **Also on the branch** (from the first gate session, which kept running after the pause and was told to
  continue by the owner at 20:08; it stopped again to ask): `js/features/gate/prims.js`, a pure geometry kit
  (no three, no DOM): oriented boxes, cylinders and flat cards; buried-face culling; every lit face gets a
  lightmap chart, packed deterministically into one 1024-wide atlas (`kit.hash` to spot a stale bake); meshes
  as typed arrays per (group, material); colliders; a roof map for rain shelter. Nothing imports it yet, so it
  changes nothing in the game. It was written for a different lighting plan from the one below: a baked
  lightmap for the area (a node baker in `scripts/zoneone/` reading the same kit, run once, the result shipped
  as a small image) instead of a probe grid, with the area's floodlights as the sun's stand-in for shadows and
  the fog shafts. Either plan works; pick one on Friday.
- First look at the far east of the ring-5 wall (world (-400, 4, 1150), headless): with the default haze the
  wall and the blocks behind it read as flat grey cards; at `haze` 0.004 the scene gets depth, but anything
  outside main's +-12 m sun frustum gets no sun shadow at all, so an area must bring its own key light.

## Facts about the engine that shape this feature

- `main.js` already seeds state for this feature: `state.gate = { status: 'open', toll: 0, bribe: 0, crossed:
  false, method: null }`, `state.money = 0` (unclaimed, "whole pounds": treat as whole credits),
  `state.world = { area: '', indoors, place, ready }`, `state.economy`, `state.npc.alert.gate`. The core check
  (`scripts/zoneone/checks/core.cjs`) asserts these keys and TYPES: `gate.method` must stay `string|null`,
  `gate.status` a string, `toll`/`bribe` numbers, `crossed` boolean. Adding fields to `state.gate` is fine.
- Everything lighting-related is built around the flat at `O = (0, 60, 0)`:
  - GI: `ctx.gi` (a `ProbeGI`) + the shared `GI` uniforms (`giMin/giStep/giDims/giTex`, `giBoxMin/giBoxMax`
    = "inside the probe box", else sky SH `GI.giSky`). main.js says "the sky and the probe grid are ctx.sky /
    ctx.gi: whoever owns them may replace them". `ctx.rebake()` -> `runBake` reads `ctx.gi` at call time, so an
    area loader can build its own `ProbeGI` (import from `../gi.js`), set the GI box uniforms and call
    `ctx.rebake()`. A `ProbeGI` keeps its baked atlas in its own `read` target, so the flat's grid can be kept and
    swapped back without re-baking (but `ctx.env.flat`, the box-projected reflection map, is ONE target that
    every bake overwrites: going back needs a re-bake or an area-owned reflection probe).
    Keep probe count < 4096 (one atlas column per probe).
  - Sun shadows: `ctx.sun.shadow.camera` is a +-12 m ortho box at the flat. A distant area must move the sun
    position/target and widen the frustum (and restore on leaving).
  - Volumetric shafts: `sunInfo.depthTex` / `sunInfo.vp` come from main's private `sunCam` at the flat and are
    set once at boot; post reads `sunInfo` every frame, so an area can render its own sun depth map and point
    `sunInfo.depthTex/vp` at it. The fog raymarch covers only the first 34 m (40 steps); beyond that it is
    analytic and unshadowed (`post.js`). `post.fog.u.boxMin/boxMax` are never set (no indoor dust today).
  - Haze: `ctx.post.fog.u.haze` (default 0.00028); in-scatter colour is `sunInfo.fogCol` x phase + `ambCol`.
  - `scene.background` during bakes is `ctx.sky.env` (the clear golden-hour HDRI). Sun azimuth is WSW
    (`prepareSky` wanted dir (-0.94, 0, 0.342)), low elevation.
  - Lights: adding/removing one recompiles every lit shader (hitch). Only behind a fade/loader.
- The flood water plane is y = 1.4 and spans +-20 km: any area's ground must sit above it.
- `player.js` has no ladders/climbing and no speed modifier; it auto-crouches under ceilings < 1.8 m.
- E goes to `onInteract` in features.js order: `c` (combat) gets first refusal before `g` (gate), `t` (thirst)
  after. Digits may be taken by combat's hotbar: the booth UI should use W/S or arrows, D-pad 12/13, E/Enter/A.

## Decisions made (the plan)

ONE-SHOT overrides the brief's "save via ctx.save": money, papers and crossing progress are per run.
`ctx.run.persist('gate'|'money'|'papers'|'areas', { get, set })` only if `ctx.run` exists; reset on
`'run:started'`; an arrest emits `'run:ended'` `{ cause: 'arrest', zone, time }`. If no `run` system is live,
show a minimal end card and reload `/zoneone/` without `?area` (back to the flat, fresh world).

### Files (all new, all ours)

| file | system id | owns |
|---|---|---|
| `js/features/areas.js` (under `// a`) | `areas` | `ctx.areas` (register / go / current), `?area=<id>` at init, a DOM fade, per-area env apply/restore: GI grid + box uniforms + `giSky`, env box/pos, sun position + shadow frustum + intensity, own sun depth map -> `sunInfo`, `haze`, fog colours. Registers `'flat'` capturing main's values. Writes `state.world.area/ready`. Events `area:leave`, `area:enter` (id, spawn) so Maya / others can follow. Listens to `run:started` -> back to the flat. |
| `js/features/money.js` | `money` | `state.money` (whole credits), `ctx.money` API (`add(n, why)`, `spend(n, why) -> bool`), wallet HUD on change, `money:changed` (balance, delta, why) |
| `js/features/papers.js` | `papers` | `state.papers` (documents: `{ id, kind: 'pass', zone, cls, issued, expires, genuine, quality, serial }`), `ctx.papers` API, small HUD readout |
| `js/features/gate.js` + `js/features/gate/*` | `gate` | the area, `state.gate` (+ `alert`, `officer`, `lane`), `state.zone` on crossing |
| `js/features/gate/rules.js` | — | PURE (no three/DOM): seeded rng, officer per run (strict, greed, honest), toll / bribe prices, forger price list, pass validity + expiry, outfit-vs-class check, the window's check odds |
| `scripts/zoneone/tests/gate.mjs` | — | node:test of rules.js (deterministic per seed) |
| `scripts/zoneone/checks/gate.cjs` | — | headless: `?area=gate` boots, the four routes work, `maya:blocked` fires, arrest emits `run:ended` |

### The area (`?area=gate`)

A pocket location far from the flat (e.g. world (12000, 2, 0)), with its own sky dome on layer 0 (so the GI
bake and the reflection probe see an overcast sky with a low sun glow in the west), heavy haze, rain. Gate-local
axes = world axes. The wall runs north-south at x = 0 (48 m high, buttressed, rain-streaked, vertical lettering);
Zone 5 is east (+x), Zone 4 west (-x), so the low WSW sun sits behind the wall (backlit silhouette; the apron in
the wall's shadow, floodlit). `main.js`'s wake-up ends looking west (yaw pi/2 + 0.12), i.e. straight at the gate.

- Zone 5 apron (x 12..70, z -45..45): wet concrete, zig-zag queue lanes of railings to the tunnel mouth,
  6 floodlight masts (4 real SpotLights without shadows + fake light cones), queue of grey-uniform placeholders
  (some umbrellas), the queue market under tarps on the north side (stalls + the forger's van with a green CRT
  terminal: buy forgeries, re-date an expired genuine pass), the robot-dog kennel line on the south side
  (placeholders: guards owns robots), the hidden duct hatch behind rubbish at the south end.
- Gatehouse + tunnel through the wall (x -8..12, z -8..8): 3 lanes, clerk booths (lane 3 staffed, a clerk figure
  behind glass, the screen), scanner arches, the inner blast door; the low sun streams through it (shafts).
- Zone 4 side (x -60..-8): cleaner plaza, propaganda screens, towers in haze beyond.
- Probe box only round the gatehouse/tunnel (~x -14..24, y 0..12, z -16..16; fast ~360 probes, full ~1500);
  the open apron uses the area's sky SH.
- Duct (same area, no loading): pry the hatch (2.5 s, noise) -> scripted climb down -> a 1.8 x 2.2 m box culvert
  at y -3.2 running west under the wall at z = 38, water 0.5 m deep, cable trays, a live cable (knock-back with
  clear warnings; a breaker turns it off), a sagging slab (auto-crouch), ladder up to a Zone 4 manhole. Duct
  materials get a reduced-ambient shader variant (outside the probe box the sky would light a sewer); 2 point
  lights + the torch. Keep floodlight cones away from the duct path (spot lights leak through the ground).

### Systems

- Money: found (stashes in the area), earned (carry a crate for a stall-keeper: +20), stolen (pickpocket a
  queuer from behind, crouched; seen = alarm). Start balance small (e.g. 25 CR).
- Papers: genuine 1-hour pass bought at the window; forger tiers (e.g. RESIDENT q0.38 35 CR, LABOURER q0.68
  95 CR, SANITATION q0.9 210 CR); an expired genuine pass found on a dead courier, re-dated by the forger.
- Four ways through: TOLL (levy 60 CR + alert -> genuine pass -> scanner), BRIBE (officer per run: some honest
  ones call it in; lowball haggling), FORGED PAPERS + DISGUISE CHECK (odds from quality, outfit fit read from
  `ctx.player.disguise ?? state.stealth.outfit`, alert, strictness, heat), DUCT (Maya comes along).
- Booth screen = the UI: green-CRT canvas texture on the booth monitor; E at the window locks controls, puts the
  player in front of it, W/S/arrows/D-pad select, E/Enter/A confirm, last line STEP AWAY. No menus.
- Scanner arch: walking through without clearance -> alarm; with Maya following -> emit `'maya:blocked'`
  (world point, 'scanner') and she stays; crossing emits `'gate:crossed'` (method, withMaya).
- Failed check / refused bribe / caught stealing: "REMAIN WHERE YOU ARE" + a visible handler walking out; you can
  run (alert up, `gate:alarm`); caught = arrest = run over.
- Events planned: `gate:cleared`, `gate:crossed`, `gate:alarm`, `gate:arrest`, `maya:blocked`, `money:changed`,
  `papers:changed`, `area:leave`, `area:enter`.

## Next steps (Friday), in order

1. `rules.js` + `tests/gate.mjs` (quick, testable). 2. `areas.js` with `?area=gate` loading an empty test pad
(prove GI swap, shadows, haze, fade). 3. `money.js`, `papers.js`. Commit + push after these.
4. The area geometry, CC0 textures (Poly Haven concrete wall / asphalt / metal plate, converted to WebP,
lazy-loaded from `assets/gate/`, sources listed here), rain + wet ground shader, lights. 5. The booth screen and
the four routes, Maya rule, arrest. 6. `checks/gate.cjs`, smoke ALL PASS, 3-6 HUD-free 1920x1080 shots in
`docs/zoneone/shots/gate/`, frame cost (`?perf=1`), finish these notes. Push every 30-40 minutes.

Check `git ls-remote origin 'refs/heads/claude/z1*'` first: if `claude/z1-core` has `run.js` / `ctx.run`, use it;
if `claude/z1-street` has its own area streaming, align `ctx.areas` with it rather than duplicating.

## Asset sources

None added yet.
