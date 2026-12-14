# ZONE ONE · media (TVs, radio, story text, missions): status at the pause

Workstream `media` (brief: `docs/zoneone/briefs/media.md`, plus `ONE-SHOT.md`, which overrides it). Branch `claude/z1-media`.

## Where it stands (stopped 2026-12-14 on the owner's pause)

**No game code has been written yet.** The session was stopped (owner's decision, relayed by the coordinating session) right after the reading and planning stage. What exists:

- Read in full: `CONTRACT.md`, `docs/engine.md`, `features/thirst.js`, `props.js`, `main.js`, `ctx.js`, `systems.js`, `build.js`, `player.js`, `post.js`, `materials.js`, `audio.js`, the start of `exterior.js` and `gi.js`, `smoke.cjs`, `checks/thirst.cjs`, `tests/core.mjs`, `lint.config.cjs`, and every other workstream's brief (to avoid overlaps).
- Baseline smoke on the untouched base: **ALL PASS** (`lint ok (13 files, 2 warnings)`, `tests ok (11 passed)`, booted in 9.3 s headless with `gi=fast`, `thirst` update 0.007 ms avg, checks `core` and `thirst` ok).
- Tools here: node 22, Playwright + SwiftShader Chromium, ffmpeg/ffprobe, ESLint 9 on PATH, Python with PIL + numpy.
- Nothing pushed besides this file. No `features.js` line, no assets, no checks yet.

Everything below is the plan, detailed enough to pick up on Friday.

## Plan

### Files (all mine; no core file needs touching)

| file | what |
|---|---|
| `public/zoneone/js/features/media.js` | entry: registers system `media` (TV, screens, radio, story decals, notes). One line in `features.js` under `// m` |
| `public/zoneone/js/features/missions.js` | entry: registers system **`missions`** (the id must be exactly `missions`: `thirst.js` only stands in for the objective line while `ctx.systems.live('missions')` is false). One line under `// m` |
| `public/zoneone/js/features/media/*.js` | modules: `broadcasts.js` (canvas channels), `screen.js` (CRT/LED material), `radio.js`, `voice.js` (formant synth), `story.js` (decals + notes), `journal.js` |
| `public/zoneone/media/tv/playlist.json`, `public/zoneone/media/radio/playlist.json` | the owner's clip lists (ship them with **empty** clip lists: the smoke test fails on any 404, so never list a file that isn't there) |
| `scripts/zoneone/checks/media.cjs`, `checks/missions.cjs`, `tests/media.mjs` | checks + node tests for the pure logic (mission chain, schedule, tuning maths) |

### (a) Screens

- **The TV** (living room, against the kitchen wall at about local x 1.5, z 3.75, turned toward the mattress at (4.6, 7.6)): a salvaged CRT "state receiver" on a crate stack. Body is static furniture: build it with `ctx.builder.fork()` on layer 0 and call `ctx.rebake()` once in `init` (shared with the decal swap below), so it bounces light and shows in reflections.
- **Screen material:** `ctx.patchMaterial(new MeshStandardMaterial({ roughness ~0.12, dark glass colour }), { boxProj: true })` so the glass gets the flat's GI and box-projected reflections when the set is off; then chain my own `onBeforeCompile` after the patch's (call the patch's first) replacing `#include <emissivemap_fragment>` with the CRT code: barrel curvature, scanlines, aperture-grille mask, phosphor glow in HDR (colours are scene-linear light: multiply up), rolling band, channel-change noise, power on/off line-collapse. Override `customProgramCacheKey` (e.g. `'z1:b:media-crt'`) so it doesn't share the patch's program. LED variant for outdoor screens: visible diode grid faded by distance / derivatives.
- **Content:** procedural canvas channels at CRT resolution (~400x300; LED ~480x270), redrawn only when the frame changes (animated parts ~12-20 fps, static parts ~2 fps, nothing when off or out of view). The ticker is a pre-rendered strip texture scrolled in the shader (smooth, no redraws). Channels:
  - **LENS ONE** (the state channel, ident = an iris of five concentric rings closing on the Lens: our own design): Agenda 33 fertility bulletins, the **register** ("RELOCATED TO ZONE 1 CARE · PRYCE, NORA · MIDWIFE" and "DECEASED · CITIZEN 5-21C-0441": the player stays unnamed, a citizen number), slogans, ticker ("REPORT UNREGISTERED ANIMALS", gate hours, ration cards...).
  - **HAZE WATCH**: Haze forecast map of the five zones, curfew notices.
  - **TEST CARD**: our own design (bars, circle, grey ramp, the iris logo, "TEST TRANSMISSION"), 1 kHz tone.
  - Fact discipline: real science only where accurate (e.g. replacement fertility ~2.1 births per woman); the Haze and its effects are clearly in-world fiction.
- **Video path:** `media/tv/playlist.json` = `{ version: 1, channels: [{ id, name, procedural, clips: [{ src: ["x.webm", "x.mp4"], title }] }] }`. Pick a source with `video.canPlayType` (Playwright's Chromium has no H.264: test with webm; ffmpeg can make a test clip). Create the `<video>` only when the screen is on and near; `VideoTexture`; on error fall back to the procedural channel. Audio: `createMediaElementSource` → panner → `ctx.sound.out`.
- **Light into the room:** one `SpotLight` added in `init` (never later: a new light recompiles every shader), **layer 1** (so the bake never sees it), no shadow, wide cone out of the screen, colour/intensity from the segment's known colours (canvas) or a 2x2 downsample at ~8 Hz (video); `intensity = 0` when off.
- **Positional audio:** `PannerNode` per device into `ctx.sound.out`; listener set from the camera each frame (writing `.value` directly, no allocation); muffle with a lowpass when `builder.rayDist` says a wall is between (test at ~5 Hz). Voices are formant-synth babble (reads as a TV through a wall) plus on-screen captions; HUD subtitles near the set.
- **Interaction:** E on the TV cycles LENS ONE → HAZE WATCH → TEST CARD → OFF (prompt names the next step), so it works with one button / gamepad A.
- **Exterior giant LED screen:** placed by raycasting from the living-room west windows into `ctx.exterior.root` and mounting on the first facade hit (adapts to whatever the `city` session builds); if nothing is hit, a free-standing gantry of my own. Layer 2. `?mediascreen=0` turns it off.
- **API for the street / city sessions:** `ctx.systems.get('media').addScreen({ width, height, kind: 'crt'|'led', channel, position, quaternion, layer })` returning a handle (also mirrored on `ctx.media` for convenience). Document it here when built.

### (b) Radio

- A battered shortwave set (kitchen worktop or by the mattress). `media/radio/playlist.json`, same shape as the TV's, empty by default.
- Placeholder stations, all synthesised: **CIVIC RADIO** (the Voice's propaganda: original chime jingle, pad bed, announcer babble + captions), **a numbers station** (original interval signal, then digits in groups of five spoken by a small formant synthesiser: glottal pulse + 3-4 resonators, per-digit phoneme formant tracks, rendered to `AudioBuffer`s once), **FREQ FIVE** (Zone 5 pirate station: generative lo-fi, FM keys + drum machine on a lookahead scheduler), static between stations with faint ghosts.
- Radio chain: band-pass ~200-3500 Hz, soft saturation, static mixed by tuning error, slow fading. Needle animates across a dial.
- E cycles off → stations → off with a static sweep between; `BracketLeft` / `BracketRight` (+ D-pad left/right, `Pad14` / `Pad15`) fine-tune, only while in reach and looking at it.

### (c) Story pass (no edit to `props.js`)

- `ctx.level.decals` holds the six decals in this order: 0 "WHERE IS MAYA" (living room east wall), 1 kitchen marker warning, 2 "AGENDA 33 LIES" (hall), 3 "THEY ARE NOT SAVING US" (hall north), 4 the rings map (bedroom 2), 5 the polaroid "Maya, 13." (old story). Swap each `material.map` for a new canvas texture in `init`, dispose the old, then `ctx.rebake()` (the flat's reflection cube was captured with the old text).
- New text: 0 "BARREN IS / A LIE"; 1 Haze advice in marker ("THE HAZE COMES DOWN WITH THE RAIN", boil it, wet cloth, tally marks); 2 keep "AGENDA 33 / LIES"; 3 "THE VOICE / IS LISTENING"; 4 the five zones in marker with THE LENS at the centre, NORA circled in Zone 1, "Z5→Z4 HOLLOW GATE", "DOGS ON THE WALLS", "DRONES OVERHEAD", "TOLL? BRIBE? PAPERS? DUCT?"; 5 a photo of Nora with Maya as a puppy ("Nora & Maya · the old sea wall"). No real place names.
- Readable notes (paper props with legible canvas text + a reading overlay, closed with E / J / gamepad B; controls locked with `ctx.controls.lock('media')` while reading): **Nora's note** (tucked behind the photo above the mattress: they're taking women from the ward; if they take her it's to the Lens; Maya wouldn't leave you; the spare stair-door key is "where we kept the milk"), an **Agenda 33 leaflet** in the lobby, a **neighbour's note** under the front door (collectors on floor 19, keep the dog quiet), a Haze-drop timetable scribble.
- Flag for the merger (not mine to change): `main.js` clock starts in **2033** (`clock0`, and `smoke.cjs` checks `/^2033-/`) but the story is **2140**; `CONTRACT.md` line 7 still describes the old story (a daughter); `thirst.js`'s second objective ("who else has been sleeping here") is old-story wording (hidden once `missions` is live).

### (d) Missions + journal

- System `missions` owns `ctx.state.missions` (seeded in `main.js` as `{ active, stage, objective }`; keep those fields, add `done: []`, `items: { doorKey }`). Events: `missions:step`, `missions:done`, `missions:item`.
- Opening chain, each step skipped if its provider isn't live:
  1. **wake**: `player:awake`.
  2. **drink**: "You need water. Try the kitchen sink." → `thirst:drank`.
  3. **note**: "Nora was here. Find what she left." → reading Nora's note.
  4. **bulletin**: the receiver switches itself on ("MANDATORY BROADCAST"), forced to the register; done once it has played with the player in the living room / looking at it. Toast: "THEY TOLD HER YOU WERE DEAD."
  5. **key**: "Where we kept the milk." → `[E] SEARCH THE FRIDGE` (the fridge on its side in the lobby, local (5.05, 0.33, 2.2)) → door key.
  6. **leave**: done when the player's feet are past the front door (local z < -0.35) or on a street-session area event. If the `street` system isn't live: `[E] UNLOCK` at the door, fade, put the player on the landing (local ~(5, 0, -1.5)), fade in. If it is live, no door prompt from me (I register before `street`, so I must stay quiet there).
- Journal: `KeyJ` / `Pad8` (Back): current objective, done steps, documents read (re-readable).
- **ONE-SHOT:** no progress in `ctx.save`. Reset everything (chain, key, notes, TV/radio, overlays, control locks) on `run:started`. If `ctx.run` exists, `ctx.run.persist('missions', { get, set })` with a small snapshot (step, done, read, hasKey, TV/radio channel).

### Keys planned

`KeyJ` + `Pad8` (journal), `BracketLeft` / `BracketRight` + `Pad14` / `Pad15` (radio fine tune, only in reach). Everything else goes through E (`onInteract`) and `prompt()`.

## Next steps (in order)

1. Take baseline shots of the living room and the west windows to confirm the TV, radio and exterior screen spots (a Playwright helper like `smoke.cjs`'s `game()`: serve `public/`, boot with `?gi=fast&wake=0&dpr=1&save=0`, `__z1.ctx.hud.setVisible(false)`, `__z1.setView(...)`, wait frames, screenshot).
2. Story pass (decal swap + Nora's note + reading overlay) and the `missions` chain with the journal: the playable spine.
3. TV: canvas channels, CRT material, light, audio, E cycling; then the playlist/video path tested with an ffmpeg webm (not committed).
4. Radio + formant voice + stations.
5. Exterior LED screen + `addScreen` API.
6. `checks/media.cjs`, `checks/missions.cjs`, `tests/media.mjs`; smoke ALL PASS; `?perf=1` update times; 3-6 HUD-free 1920x1080 shots in `docs/zoneone/shots/media/`; finish these notes (controls, switches `?media=0` / `?mediascreen=0`, sources: everything made in code, no downloaded assets so far).
