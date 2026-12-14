# ZONE ONE · core (`core` workstream): where it stands

Paused on 2026-12-14 at the owner's request (stop, commit, pick up Friday). Brief: `docs/zoneone/briefs/core.md`, overridden by `docs/zoneone/briefs/ONE-SHOT.md` (no saves, one life per run, resume once after a closed tab).

## Done: the shared run module (ONE SHOT)

Other sessions build against this. It is pushed and works in the browser (end card → wake up again → run 2).

**Files**
- `public/zoneone/js/ctx.js`: `makeRun({ events, save, state })` (pure, no DOM: node-tested), plus `controls._sleep()` / `controls._reset()`.
- `public/zoneone/js/main.js` (core file, surgical, additive): makes `ctx.run` in the ctx literal (so it exists before any `init`); `toMattress()`; `begin(resume)` replaces the old `#start` handler (NEW RUN / RESUME RUN); `wakeAgain()` (back on the mattress, every controls lock dropped, asleep, the wake-up again); `place(p)`; `run._main = { start, wake, place }`; emits `game:ready` once the title's buttons may show; emits `page:hide` on `pagehide` before `disposeSystems()`.
- `public/zoneone/js/features/run.js`: system `run` (one line under `// r` in `features.js`). The end card, the reset to a fresh run, the snapshot timer / `page:hide` / `visibilitychange`, the RESUME RUN button on the title, lifetime records.
- `scripts/zoneone/tests/run.mjs` (8 node tests, all pass) and `scripts/zoneone/checks/run.cjs` (browser).

**The API every feature uses (`ctx.run`)**
- `ctx.run.end(cause, { text })` ends the run. Emits `'run:ended'` once per run with `{ cause, zone, best, time, money, run, resumed, text }`; later calls return false. A feature that emits `'run:ended'` itself also ends the run (ctx.run fills in the missing fields before other listeners hear it; a second one in the same run gets `e.duplicate = true`). `time` is always the run's own seconds survived.
- `ctx.run.ending(cause)`: call this when a death / collapse / capture BEGINS (before your fall or fade). It deletes the snapshot at once and stops new ones, so closing the tab can't dodge it. If `end()` never follows, the run is ended for you after 40 game seconds. Emits `'run:ending'` `{ cause }`.
- `ctx.run.persist(id, { get() -> small JSON, set(data) })` opts into the ONE resume. `set` may return a promise (the resume waits up to 10 s). Returns an unregister function. A late `persist()` still gets its data.
- `ctx.run.hold(id)` / `release(id)`: no snapshot while held (a cutscene, an area loading); the previous one stays.
- Read-only: `active`, `over`, `dying`, `number` (lifetime run count), `id`, `seed` (uint32 per run, the same after a resume: use it for per-run random layouts), `time`, `best` (deepest zone this run), `resumed`, `last`, `records`, `resumable()`, `canSnap`.
- Events: `'run:started'` `{ run, seed }` (NEW RUN and every wake-up after an end: reset ALL your state here), `'run:resumed'` `{ run, seed, time }` (after every feature's `set()` ran and the player is placed; no `'run:started'` on a resume), `'run:ending'`, `'run:ended'`, plus core's `'game:ready'` and `'page:hide'`.
- A new run also: puts `state.zone / money / heat` back to their seeds (5 / 0 / 0) before `'run:started'`, drops every `ctx.controls` lock, clears the manual prompt, replays the wake-up (`'player:awake'` fires again at its end, once per run).
- Snapshot rules (ONE-SHOT.md): written every 30 s (`?runsnap=N` to change), when the tab is hidden and on `page:hide`; never during the wake-up, never while `dying`, never when `state.fight.alive === false`, never for a run that was already resumed. Resuming deletes it. `'run:ended'` deletes it. NEW RUN abandons any old one.
- Stored under `ctx.save` `'run'`: `{ v: 1, records: { runs, bestZone, longest, total, ends }, snap }`. Nothing else.

**End card**: black fade, "THE RUN IS OVER", the cause line (`text`, or a table in `run.js CAUSES`), DEEPEST zone / SURVIVED / CREDITS, lifetime line, WAKE UP AGAIN (button after 2.2 s; Enter / Space / E / gamepad A or Start). The player is locked behind it (`controls.lock('run')`).

**Title**: `#start` is still main's (the smoke test clicks it; its label still says WAKE UP: rename to NEW RUN in `index.html`). `run.js` adds `#resume` (RESUME RUN, with run / zone / time and "ONE RESUME ONLY") on `'game:ready'` when a snapshot exists.

## Test status at the pause

- `node --test scripts/zoneone/tests/*.mjs`: 19 pass (core 11 + run 8).
- `ONLY=core,run node scripts/zoneone/smoke.cjs`: **ALL PASS** (lint ok, 19 tests, boot, `ok core`, `ok run`; `run` update 0.004 ms avg). The first try failed one expectation that was wrong in the check itself (it guessed the mattress at x 1.6; it's `MATTRESS + (0.2, -0.95)` = 4.8, 6.65); fixed. The full smoke (every check) wasn't re-run at the pause; only `thirst` and `run` are in `features.js` on this branch.
- The resume path (RESUME RUN after a reload with a real save) is covered by the node tests but has NOT been clicked through in a browser yet.

## Not started (the rest of the core brief), in the order I'd do them

1. Add a "Run" section to `CONTRACT.md` (copy the API above), add `'run'` to `checks/core.cjs`'s CTX list, rename `#start` to NEW RUN, and click through RESUME RUN headless (reload without `save=0`).
2. Pause / settings menu as a system owning `state.hud` (paused, screen): graphics tier, audio, controls, FOV, bodycam / motion blur strength, subtitles, reduce motion. Settings go in `ctx.save` (allowed). Never open while the end card is up (`ctx.run.over`).
3. Quality tiers (`state.pipeline`, owned by core): render scale, GI probe density, fog steps, shadow size, post chain; auto-detect + a `?perf=1` overlay; numbers per tier (headless is SwiftShader: relative costs only).
4. Faster time to first control: cache the GI bake in IndexedDB keyed by a scene hash; KTX2 textures where it pays; a real progressive loading screen.
5. Full gamepad: remappable bindings, glyphs, `state.input.device`.
6. Photo mode (free camera, HUD off, PNG out) for the pitch deck shots.
7. Third-person camera polish (collision, shoulder swap).
8. Shots in `docs/zoneone/shots/core/` and frame-cost numbers.

Known small things: `run.js onKey` swallows every key while the card is up (on purpose); multi-tab play could offer a resume of a run still open in another tab (not handled).
