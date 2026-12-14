# Working on ZONE ONE (for any AI agent or person)

Read this, then `public/zoneone/CONTRACT.md`, then `docs/engine.md`. They're short and they're the rules.

## What this is

A browser game pitched to Netflix: photoreal, first and third person, bodycam feel, custom three.js r183 engine with its own global illumination (`js/gi.js`), post chain (`js/post.js`) and player (`js/player.js`). No bundler, no TypeScript, no npm packages in the game: plain browser ES modules loaded through the import map in `public/zoneone/index.html`.

What exists today: one level, the abandoned flat on floor 21 at golden hour (wake up, drink from the sink, look out over the city), and the one-shot run module (`js/features/run.js`: end card, a fresh run, resume once). Everything else is planned in `docs/zoneone/briefs/` (one brief per workstream), and each workstream's research and plan so far is in `docs/zoneone/<workstream>.md`: read it before starting, it saves you the research.

## Hard rules

1. **One file per feature.** A feature is `public/zoneone/js/features/<name>.js` calling `registerSystem({ id, init, update, onKey, onInteract, prompt, dispose })`, plus ONE import line in `public/zoneone/js/features.js`. `js/features/thirst.js` is the worked example. Everything you need comes through `ctx` (see CONTRACT.md).
2. **`ctx` is additive only.** Add fields; never rename or remove one. Don't edit `main.js`, `index.html` or `systems.js` unless the task is engine work, and then keep it surgical.
3. **One shot, no saves** (`docs/zoneone/briefs/ONE-SHOT.md`). Death, collapse or capture ends the run; you wake in the flat with a fresh world. A run may be resumed once after a closed tab. `ctx.save` holds settings and lifetime records only, never progress.
4. **Everything is fictional.** No real companies, brands, logos, governments, people, or names/likenesses from films or other games. Real science in in-game text must be accurate or clearly fictional.
5. **Assets:** CC0 (Poly Haven, ambientCG, …) or made in code. Record every source in `docs/zoneone/<feature>.md`. Lazy-load anything big.
6. **Photoreal, never cartoony.** Scanned PBR materials, real light, fog, wetness. Flat-shaded or toy-like work gets redone.
7. **Before you hand over:** `node scripts/zoneone/smoke.cjs` prints `ALL PASS` (needs Node 18+, `npm install` for ESLint + Playwright, and `npx playwright install chromium` once). Add your own headless check as `scripts/zoneone/checks/<name>.cjs` and node tests as `scripts/zoneone/tests/<name>.mjs`.
8. **Show it.** Save a few HUD-free 1920×1080 screenshots of your feature to `docs/zoneone/shots/<feature>/` and write `docs/zoneone/<feature>.md`: what works, what doesn't, controls, URL switches, frame cost. Be honest about what's unfinished.
9. **Branches:** one branch per feature, never commit straight to `main`. Small commits, pushed often.

## Story bible (locked)

- Year 2140. The Voice, a central AI housed in the Lens at the heart of Zone 1, runs a city of five concentric walled zones (Zone 5 outer slums → Zone 1). You pay, sneak, disguise or fight your way through each wall; security escalates every ring. Walls are guarded mostly by robot dogs, with drones overhead.
- Drones spray the Haze, a gas that causes infertility; "Agenda 33" propaganda says the world is going barren. The AI takes fertile women to breed itself using their wombs/epigenetics.
- The player's wife **Nora**, a midwife, was taken to Zone 1 and told he is dead. **Maya**, a German Shepherd, is at his side: she growls before drones and robot dogs, sniffs out stashes, can be sent to distract, and can't pass checkpoints.
- Hidden easter egg: a drone detector, genuinely hard to find.
- In-world TVs and radio carry state news (real clips to be dropped in later as files).
- Ending: plant bombs, destroy the AI, free the districts and thousands of the taken.

## Workstreams

| Brief | What |
|---|---|
| `city` | the skyline seen from the flat |
| `street` | stair core down to a wet neon Zone 5 street |
| `maya` | the dog companion |
| `guards` | robot dogs, drones, perception/heat, the detector |
| `combat` | weapons, stealth, disguises, health |
| `gate` | the first checkpoint, money, papers |
| `media` | TVs, radio, story text, missions |
| `core` | quality tiers, load time, menus, gamepad (the run module is done) |
| `survival` | thirst and collapse |

Not started yet: Zones 4 → 1 and the ending. They reuse the systems above with new areas and harder security.
