# ZONE ONE: engine demo ("the flat")

A new, original game pitched for browser play (Netflix Games). This is its vertical-slice engine demo: a photoreal first-person walk through an abandoned council flat, 21 floors up, at golden hour. Live at **`/zoneone/`** (static, no build step: `public/zoneone/`). The pitch deck (story, rings, characters, cops, border crossings, money, missions) is a separate artifact.

## Controls
Click to look. WASD move, Shift run, C crouch, Space jump, E use, F torch, V first / third person, H hide HUD, G re-bake the light. Gamepad: left stick move, right stick look, A use, Y view, X torch, B crouch, RT run.
URL switches: `?gi=fast` (coarse probes, 1 bounce: for weak GPUs / headless), `?q=low` (no MSAA, 2k shadows, 1x pixels), `?dpr=N`, `?wake=0` (skip waking up), `?off=a,b` (don't start those systems), `?save=0` (no save), `?perf=1` (time every system's update: `__z1.systems()`).

## Adding to it (systems, features, the contract)
The engine and the game are split so several teams can add features at once without editing the same files. **`public/zoneone/CONTRACT.md` is the reference: read it first.**
- A feature is one file, `js/features/<name>.js`, that calls `registerSystem({ id, init?, update?, onKey?, onInteract?, prompt?, dispose? })` (`js/systems.js`), plus **one line** in `js/features.js` (one import per line, under its first letter; `.gitattributes` marks that file `merge=union`). `js/features/thirst.js` is the worked example: the sink, the drink, the thirst bar and the first objectives all live there, not in `main.js`.
- `main.js` builds one `ctx` and hands it to every system: engine objects (`THREE, renderer, scene, camera, canvas, player, post, GI, sunInfo, mats, sun, sky, gi, env, exterior, drones, level`), `builder` (the live collider list: `addCollider` / `addColliderLocal` / `removeCollider` / `rayDist`, and `fork()` for geometry of your own), `sound`, `hud` (`toast`, `setObjective`, `setPrompt`, `addPanel` into corner stacks, `addStyle`, `setLocation`, `addKeyHint`), `state` (one owner per key), `events` (`on` / `emit`), `save` (one `localStorage` key, `zoneone-save-v1`), `controls` (named movement locks), `layers`, `O`, `quality`, `params`, `systems`, `patchMaterial`, `rebake`, `inReach`, `time`. **Additive only: never rename or remove a ctx field.**
- Lifecycle: features register at import; every `init(ctx)` runs after the first GI bake (so what a system adds is lit by the probes but isn't in the bake: `ctx.rebake()`); `update(ctx, dt, time)` runs every frame after `player.update` and before `post.render`; keys go to `onKey` first, E / gamepad A to `onInteract`, `prompt()` is polled for the `[E]` label; registration order decides who is asked first. A hook that throws is reported and, after three throws (or one in `init`), the system is switched off: the game carries on.
- Layers: 0 the static flat (baked), 1 the player and anything dynamic (never baked), 2 the exterior.
- The gate before a merge: `node scripts/zoneone/smoke.cjs`. It lints `public/zoneone/js` with ZONE ONE's own `scripts/zoneone/lint.config.cjs` (skipped where no ESLint 9+ is installed; the monorepo's ESLint ignores `public/zoneone`, whose code is browser modules, not node), runs the node tests in `scripts/zoneone/tests/*.mjs` (`node:test`; not named `*.test.mjs`, which the webapp's vitest would collect), then serves `public/` itself, boots the game in headless Chromium, fails on any page / console error or a system that isn't live, runs each feature's `scripts/zoneone/checks/<name>.cjs` on a fresh game and writes a screenshot outside the repo.

## How it's lit (what's baked, what's live)
- **Sky:** a real HDRI (Poly Haven `qwantani_late_afternoon_puresky`, CC0). On load `gi.js prepareSky` finds the sun disc, rotates the sky so the sun comes through the west windows, strips the sun out of the copy used for lighting, and measures the sun's energy, so the directional light is the HDRI's own sun (strength + colour) and the sky's L1 SH lights everything outdoors.
- **Diffuse GI (baked at load, ~1-3 s on a desktop GPU):** a grid of ~550 irradiance probes fills the flat (`gi.js ProbeGI`). Each renders a 20 px HDR cube of the lit scene; a GPU pass projects it to L1 spherical harmonics in an atlas texture; 3 bounces, ping-ponged. Probes inside walls are invalid. Materials read 8 probes with DDGI-style normal bias + back-face weighting (`materials.js giIrradiance`), so light doesn't leak through walls. This is what lights the walls the sun never touches.
- **Live:** the sun and its 4k shadows, you (shadows, torch), the drips and puddle ripples, the drones and their Haze, the water.
- **Specular:** a reflection cube captured after the bake, box-projected (windows reflect where they are on the wet tiles).
- **Wet floors:** puddle masks + drip ripples turn tiles to mirrors (`wetMask`, `rippleGrad`).
- **Post (`post.js`, all HDR):** volumetric sun shafts by raymarching the sun's own depth map through dust (half res, blurred), analytic distance haze, 6-level bloom, GPU log-average auto-exposure (bodycam metering), AgX with a punchy look, then the bodycam lens: barrel distortion, chromatic fringe, vignette, sensor grain. Thirst greys the edges of your vision.

## Materials
Photo-scanned PBR sets from Poly Haven (CC0) in `tex/` (1k: albedo, GL normal, roughness), UV'd in world metres so tile grids line up across walls. Real UK council-flat scale: 2.45 m ceilings, 0.9 m worktops, 2.0 m doors, 300 mm external walls.

## Files
`js/main.js` boot + loop + `ctx`, `systems.js` the system registry, `ctx.js` events / save / HUD / controls, `features.js` the one list of features, `features/thirst.js` the sink + thirst (the worked example), `build.js` builder + colliders + the flat, `props.js` props / graffiti / glass / sink / drips, `exterior.js` tower, drowned estate, ringed city + Zone 1, drones + Haze, `gi.js` probes + sky, `materials.js` PBR + the shader patch, `post.js` pipeline, `player.js` body / collision / cameras, `audio.js` synthesised sound. `vendor/` is three r183 (module build + HDRLoader + BufferGeometryUtils), imported through an import map.

## Not done yet / next
- The character is a placeholder mannequin (needs a real rigged, scanned model + animation set).
- Interior streaming: one flat here; the plan is per-building interior chunks loaded as you approach, exteriors always resident.
- Probe GI is L1 and baked for one sun; a moving sun needs incremental re-bakes (the bake already runs in slices).
- Textures are 1k (16 MB); 2k for floors you look down at, KTX2 for memory.
- The far city and drones are blockouts.
