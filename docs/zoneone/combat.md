# ZONE ONE · combat (handover, paused 2026-12-14)

Branch `claude/z1-combat` (from `claude/nice-heisenberg-kfzsju`). Brief: `docs/zoneone/briefs/combat.md`, overridden by
`docs/zoneone/briefs/ONE-SHOT.md` (no saves, one life per run, one resume).

## Where it stands

**No feature code has been written yet.** The session was stopped (owner's pause until Friday) right after reading the
engine and the contract. Nothing in `public/zoneone/` was changed. What exists is this design, which is the next
session's starting point.

- Read: `CONTRACT.md`, `docs/engine.md`, every brief, `main.js`, `player.js`, `ctx.js`, `systems.js`, `build.js`,
  `props.js`, `materials.js`, `post.js` (structure), `audio.js`, `index.html`, `smoke.cjs`, `checks/*`, `tests/core.mjs`.
- Baseline smoke on this branch: `ALL PASS` (lint ok with the global ESLint 10, 11 node tests, `core` + `thirst`
  checks), ~3 min end to end, the game boots in ~10 s headless.
- `claude/z1-core` did not exist on the remote yet, so there is no `ctx.run`: the plan below copes with both.

## Design (decided, not built)

### Files

All under `public/zoneone/js/features/`, plus one line `import './features/combat.js';` under `// c`
in `js/features.js`.

| file | what |
|---|---|
| `combat.js` | entry: registers system `combat`, wires the modules, `ctx.damageable`, `ctx.combat` |
| `combat/inventory.js` | pure (no three, no DOM): items, stacks, hotbar, ammo bookkeeping. Node-tested |
| `combat/ballistics.js` | pure: ray vs boxes with entry + exit, penetration by material + thickness, damage falloff. Node-tested |
| `combat/stealth.js` | pure: noise radius per stance / speed / surface, visibility, outfit suspicion per zone. Node-tested |
| `combat/models.js` | procedural weapon / hands / sleeves / husk / bottle / EMP / wardrobe models (CC0: made in code) |
| `combat/fx.js` | instanced sparks, dust, glass, shell casings, muzzle flash, bullet-hole decals |
| `combat/sound.js` | synthesised: suppressed + rifle shots, reload clicks, impacts by surface, glass, EMP crackle, heartbeat |
| `combat/hud.js` | hotbar, ammo, health, crosshair + hit marker, damage direction, inventory screen |

Script budget is 60 KB before WAKE UP (CONTRACT "Performance"): keep `combat.js` + pure modules + pickup models under
that; `import()` the viewmodels, FX, sounds and the inventory screen on `game:start` (compile their materials then with
`renderer.compileAsync`).

### State, events, API (what other sessions can build against)

- Owns `state.fight` (seeded by main: `health, maxHealth, alive, weapon, aiming, mag, reserve`).
- Owns `state.stealth` (seeded): writes `visibility` 0..1, `noise` (metres it carries right now), `outfit`, `hidden`,
  `armedVisible`. It never writes `level`, `trespass`, `described` on its own: those belong to the perception model
  (guards), which asks with an event `stealth:set` `({ level?, trespass?, described? })` and combat mirrors them.
- Claims `post.final.u.hit` (unclaimed in the contract): damage pulse + death darkening.
- `ctx.player.disguise` = outfit id (`'rags' | 'utility' | 'warden'`), `ctx.player.suspicion` = multiplier for
  perception (outfit × zone, × weapon drawn, × sprinting). Table (to tune): rags Z5 0.7 · Z4 1.0 · Z3 1.4 · Z2 1.8 ·
  Z1 2.2; utility 0.9 · 0.6 · 0.6 · 0.9 · 1.2; warden 0.5 · 0.4 · 0.45 · 0.6 · 0.8, but humans within 3 m see through it.
- `ctx.damageable`: `register(obj, { hp, onHit(dmg, info), onDeath(info), robot?, onEmp?(seconds), takedown?, surface? })`
  → handle; `unregister(obj)`; `hit(obj, dmg, info)`. Shots and blasts test registered objects (bounding boxes,
  then the object's own meshes) as well as the level.
- `ctx.combat`: `damagePlayer(amount, { kind, from })`, `give(item, n)`, `addWardrobe({ pos, yaw, outfit, kind })`,
  `noise` (last discrete noise). Events: `combat:noise` (pos, radius, kind) for shots, glass, EMP, scuffles, steps
  (pos is a shared scratch vector: copy it), `combat:emp` (pos, radius, seconds), `combat:takedown` (obj),
  `combat:damage` (in: amount, kind, fromPos), `combat:died`, `combat:outfit` (id).
- Death (ONE-SHOT): fall + fade, emit `combat:died`, then `ctx.run.end('killed')` if core's run module has it, else
  `ctx.events.emit('run:ended', { cause: 'killed', zone, time })`; if nobody listened (emit returned 0), a minimal local
  end card and `run:started` so the branch works alone. Reset everything on `run:started`. Resume: opt in with
  `ctx.run.persist('combat', { get, set })` when `ctx.run` exists (inventory ids, ammo, health, outfit, taken/broken ids).
- Thirst: read `ctx.state.thirstPenalty` (0..1, may be undefined) as extra aim sway.

### Controls (all free per the contract; list them in `keys`)

Keyboard: LMB fire / throw (hold for the arc) · RMB hold aim (ADS) · R reload · 1–5 hotbar, wheel cycles, same number
again holsters · Q hold lean (to the open side; A / D while held switches side: lean can't take E, which is use) ·
I or Tab inventory · E takedown from behind (a `prompt()` "TAKEDOWN", so it goes through `onInteract`).
Gamepad: LT (6) hold aim · RB (5) fire / throw · LB (4) melee · D-pad left / right (14 / 15) lean · D-pad up (12)
next slot · D-pad down (13) reload · R3 (11) holster · Back (8) inventory. RT is run in this game, so it can't fire.

### Rendering decisions (from reading the engine)

- No extra render pass allowed, so the first-person viewmodel is a child of the camera (`scene.add(camera)` once) with
  a depth squeeze in its own materials' vertex shader (`gl_Position.z = 0.1 * gl_Position.z - 0.9 * gl_Position.w`):
  always drawn over the world, never clips walls; the fog pass then reads it as ~4 cm away, which is harmless. No
  `castShadow`, `receiveShadow` on, `patchMaterial(..., { boxProj: true })` so the probes light it. Layer 1.
- Third person: the same models (normal depth) in the placeholder body's right hand; the arm pose is overridden in
  `update` (player.animate rewrites it every frame first).
- ADS zoom uses `camera.zoom` (not `fov`), so core's FOV setting and ADS compose; `updateProjectionMatrix` only on change.
- Recoil = a rotation nudge multiplied onto `camera.quaternion` each frame with spring recovery (allowed: "nudge, never
  set"); shots are traced from the nudged camera, so firing fast climbs.
- Hits: ray vs `builder.colliders` for entry / exit (thickness → penetration), then a `Raycaster` against
  `ctx.level.meshes` limited to that distance for the exact surface and its material: the merged level meshes are
  named by material key (`steel`, `rust`, `can` → sparks; `floorWood`, `cupboard` → splinters; plaster / concrete /
  tile → dust + chips; `mattress`, `fabric` → soft puff; glass group → shatter).
- One `PointLight` (layer 1, intensity 0 at rest) added in `init` for muzzle flashes; no new shadow casters.

### What goes in the flat

Silenced pistol under the mattress, scavenged rifle (taped, red-dot) wrapped in the blanket in bedroom 2, ammo, empty
bottles to throw, practice bottles on the kitchen worktop and the crate table, a dead robot-dog husk in the rubble
under the bedroom roof hole (it fell through: hp, sparks, EMP twitch; "salvage EMP cell" gives the EMP charges), a
wardrobe in bedroom 1 with the grey utility uniform and a steel locker in bedroom 2 with a stolen warden coat
(each swaps with what you wear).

## Next (in order)

1. Pure modules + node tests (`scripts/zoneone/tests/combat.mjs`), then `combat.js` with pickups, health, `ctx.damageable`;
   commit + push.
2. Pistol: viewmodel, fire, hitscan, decals, FX, sound, ADS, reload. Then rifle. Push.
3. Bottle + EMP + husk + practice bottles; takedown. Push.
4. Disguises (TP body materials + FP sleeves), stealth signature, lean. Push.
5. HUD + inventory + gamepad. `checks/combat.cjs`. 1920×1080 HUD-free shots → `docs/zoneone/shots/combat/`.
   `?perf=1` numbers. Finish this file.

URL switches planned: `?combat=kit` (start with everything), `?combat=god` (no damage); `?off=combat` turns it off.
