# survival · thirst that can drop you (WORK PAUSED, pick up here)

Brief: `docs/zoneone/briefs/survival.md` (key `survival`), overridden by `docs/zoneone/briefs/ONE-SHOT.md` (no saves, one life, resume once). Branch `claude/z1-survival`.

## Where it stands (2026-12-14, paused by the owner until Friday)

**No code written yet.** This session spent its time reading the engine and the contract and settling the design below; it was told to stop before implementation started. Nothing in `public/zoneone/` has been changed on this branch. `js/features/thirst.js` is still the original worked example (start at 0.2, one drink at the kitchen sink fills you to 1, grey edges until you drink, no drain).

- `claude/z1-core` did **not** exist on origin when checked (`git ls-remote origin` showed only `claude/nice-heisenberg-kfzsju` among the ZONE ONE branches). The coordinating session says the core session owns `js/features/run.js` (`run:ended` / `run:started` / `ctx.run.persist`). Check that branch first on Friday and build against its real API. Do **not** write our own run.js or snapshotting; only a minimal local fallback that defers to `ctx.run` when it exists.

## What works

Nothing new yet (the shipped example still works and its check `scripts/zoneone/checks/thirst.cjs` passes on the base).

## The plan (decided, not built)

Files (all ours): `js/features/thirst.js` (extend in place, system id stays `thirst`), `js/features/thirst/model.js` (pure: no three, no DOM), `js/features/thirst/*.js` for effects / bottle / collapse if thirst.js gets long, `scripts/zoneone/tests/survival.mjs`, `scripts/zoneone/checks/survival.cjs` (and update `checks/thirst.cjs`, which we now own: its "sink fills to exactly 1" expectations will change), notes here, shots in `docs/zoneone/shots/survival/`.

1. **Pure model** (`thirst/model.js`), fixed-step integration (accumulator, e.g. 0.1 s steps) so 20 fps and 60 fps give identical results:
   - drain at rest `1 / (27 * 60)` per game second (full to empty about 27 real minutes);
   - running: lerp x1.0 at 1.7 m/s to x2.2 at 4.4 m/s from `ctx.player.speed` (or `state.body.sprinting`);
   - exertion window x1.8 for ~8 s after optional events (`thirst:exert` from anyone, plus plausible combat names if they exist); never depend on another session's code;
   - Haze x(1 + 0.8 * `state.atmosphere.haze.here`) (seeded by main), plus an optional `haze:inside` listener;
   - drain only while `ctx.player.enabled` (awake, nobody holds a control lock = no cutscene / dialogue), not while `state.hud.screen` is set, and nothing while paused (dt is 0 then anyway);
   - stages with hysteresis: fine > 0.5, thirsty 0.25-0.5, parched 0.1-0.25, critical 0-0.1, collapse at 0. Start stays 0.2 (contract), i.e. parched on waking: the grey edges and "You need water. Try the kitchen sink." opening are kept; from 0.2 to 0 at rest is ~5.4 min, ~2.7 min of it critical;
   - `state.thirstPenalty` 0..1 (new state key, owner thirst): 0 above 0.25, ~0.5 at 0.1, 1 at 0. For combat's aim sway and whoever owns stamina (`state.body.stamina` is not ours: expose, don't write);
   - URL: `?thirst=0..1` start level, `?thirstrate=N` drain multiplier.
2. **Effects, no new passes** (CONTRACT forbids them): `ctx.post.final.u.thirst` (ours: grey edges; it only desaturates, it doesn't darken or blur); tunnel vision and the collapse fade as our own DOM overlay (radial gradient / black) appended to `document.body`, not `#hud` (H hides `#hud`), below `#load` (z 10); heartbeat and heavier breathing synthesised into `ctx.sound.out`; stumbling = additive camera nudges in `update` (the player places the camera before us each frame; add, never set); a clear critical warning (toast + bar pulse).
3. **Water** (`ctx.water`, a new additive ctx field set in our init): `addSource({ object, clean, uses })` returns a handle, plus `removeSource`. Register the kitchen sink (`SINK`, `ctx.level.sinkWater` drops as it's used). Zone 5 water is tainted: restores less and briefly blurs (overlay). A fillable bottle (2-3 drinks) on the crate table by the mattress (flat-local about (3.3, 0.45, 7.95), layer 1), E to pick up, E at a source to fill, drink anywhere with a free key (Q, gamepad LB = Pad4 were free at the time: re-check other branches' `keys`). Every drink takes ~2 s (camera dips / bottle viewmodel, `sound.gulp()`), no spam, emits `thirst:drank` exactly as today.
4. **Collapse:** `ctx.controls.lock('thirst')`, knees buckle and the camera falls to the floor (first person: eye 1.66 m down to ~0.3 m with a stagger, then a roll of ~75 degrees; third person: tilt `player.body.g` with rotation order YXZ and fold the knees after `player.animate()` has posed it, then restore), slow fade to black, emit `player:collapsed` then `run:ended` `{ cause: 'thirst', zone, time }`. If the core's run module is present it shows the end card and fires `run:started`; otherwise a local fallback card (what got you, zone, time survived, credits) then a fresh run waking on the mattress. Every `run:started` resets thirst, the bottle and the sink. Never collapse mid-cutscene / menu / pause (covered by the drain rule). Register `ctx.run.persist('thirst', { get, set })` for the level and the bottle's contents if `ctx.run` exists, and make sure nothing is snapshotted while collapsing (needs the core's API: look for a way to veto, e.g. a flag it reads).

## Engine facts worth knowing (saves re-reading)

- `main.js` seeds `state.body { stance, stamina, depth, sprinting }`, `state.fight { health, alive, ... }`, `state.hud { paused, screen }`, `state.atmosphere.haze { here, exposure, level, spraying, eta }`.
- `post.final.u`: `thirst` ours, `hit` unclaimed (darkens the frame; leave for combat), `fade` main's (the wake-up).
- `player.animate()` re-poses `body` every frame before features update (`legs[i].hip/knee`, `arms[i].sh/el`, `torso`, `g.position`, `g.rotation.y`); it never touches `g.rotation.x/z`, so a fall tilt must be undone on wake.
- Built-in keys: WASD/arrows, Shift, C, Ctrl, Space, E, F, V, H, G. Free gamepad: LB 4, RB 5, LT 6, Back 8, Start 9, R3 11, D-pad 12-15.
- Headless: `?gi=fast&wake=0`, ~25 s to bake; wait in game time (`__z1.ctx.time`), not wall clock.

## Next steps, in order

1. `git fetch origin claude/z1-core` (if it exists) and read its `run.js` / `ctx.run` API.
2. Write `thirst/model.js` + `tests/survival.mjs` (20 vs 60 fps equality, stages, multipliers, penalty, collapse timing).
3. Rework `thirst.js` on the model; keep `state.thirst` and `thirst:drank` exactly as they are.
4. `ctx.water`, the sink as a source, the bottle.
5. Stage effects, then the collapse and the run end (+ fallback).
6. `checks/survival.cjs`, update `checks/thirst.cjs`, `smoke.cjs` ALL PASS, `?perf=1` update cost, four 1920x1080 HUD-free shots (parched, critical, collapse mid-fall, waking again), finish these notes, push.
