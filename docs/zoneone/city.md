# ZONE ONE · `city` (the view and the skyline): hand-over

**Status: paused by the owner on 2026-12-14, before any game code was written.** Nothing under
`public/zoneone/` changed on this branch: there is no `js/features/city.js`, no line in `js/features.js`, no
check, no node test and no hero shots yet. What this branch has: these notes (findings + the plan) and a
headless shooting helper, `scripts/zoneone/city-shoot.cjs`. Pick it up from "Next steps".

The brief is `docs/zoneone/briefs/city.md`; `docs/zoneone/briefs/ONE-SHOT.md` overrides it (no saves, one life;
the city has no run state, so it only needs to cope with `run:started` if it ever keeps any).

## Done so far

- Read the brief, ONE-SHOT.md, CONTRACT.md, docs/engine.md and the core: `main.js`, `exterior.js`,
  `materials.js`, `post.js`, `gi.js`, `build.js` (windows, roof holes), `ctx.js`, `systems.js`, `smoke.cjs`,
  `checks/core.cjs`, `checks/thirst.cjs`.
- Booted the game headless (`?gi=fast&wake=0&dpr=1&save=0`) and shot the current exterior from 7 views (below).
  Not committed (scratch); regenerate with the helper. Boot to WAKE UP ~6 s; a 960x540 frame costs ~0.6-0.9 s in
  SwiftShader, so a shot with 20 settle frames takes ~15 s.

## What is there now (`js/exterior.js`) and why it looks blocky / washed out

From the baseline shots:

- **West windows (the hero view) look straight into the sun.** `CITY_CENTRE = (-3100, 0, 1150)` sits under the
  sun (`prepareSky(hdr, (-0.94, 0, 0.342))` puts the sun WSW). The city is backlit: a flat, pale grey-sepia band
  of identical boxes along the horizon ~3 km away, no tonal layering, no depth. The spire + torus "Lens" is a
  thin needle with a ring near the sun disc. The sky is near white.
- **Neighbour towers** (10 entries in `spots`, plus ours as `towers[0]`): plain extruded boxes with the
  `concrete_panels` texture and an instanced grid of flat 1.7x1.35 m window quads (`windowField`). No balconies,
  no set-backs, no roof detail, no grime: they read as cardboard on the water.
- **Ring walls**: open `CylinderGeometry` shells at `ring * 520 - 20` m round the centre, 30-86 m high: hardly
  visible.
- **The ground** is one water plane (`WATER_Y = 1.4`) out to 20 km with ~70 low boxes (drowned low-rise roofs)
  that look like floating slabs from above; the horizon is the water meeting the sky.
- **East windows**: two isolated towers on open water and a blue sky. Empty.
- **Haze** is the post pass (`post.js` FOG_FS): outside the flat `haze * exp(-y / 140)` with
  `post.fog.u.haze = 0.00028`, plus an analytic tail; its colour is the sun (`sunInfo.fogCol`) and `ambCol`.
- **Drones**: 9 near drones (110-230 m up) with a 5000-point Haze plume (`Drones` class). Fine as they are.

## Constraints that shape the build

- `checks/core.cjs` asserts every ctx field is non-null: keep `ctx.exterior` = `{ root, water, nrm }` and
  `ctx.drones`. Don't rip objects out of exterior.js; from the feature's `init`, hide (or dispose) the old box city
  inside `ctx.exterior.root` and add the new one. Identify the old meshes by traversal (the instanced block
  `BoxGeometry` mesh with ~1000+ instances, the 5 open cylinders, the hexagonal core `InstancedMesh`, the spire,
  the torus, the 10 neighbour boxes + their window field) or ask for a tiny additive edit in exterior.js that
  names them (`m.name = 'ext:city'` etc.). Keep our own tower (`towers[0]`) and its windows, the water and the
  drowned low-rise.
- `state.city = { slot: 'golden', ready: false }` is already seeded by main.js and its shape is checked by
  core.cjs (`slot` string, `ready` boolean). The city feature should own it: write `slot` and set `ready` once
  the skyline is up.
- "Switchable by ctx" without editing core: expose the API on the system object, e.g.
  `ctx.systems.get('city').setTime('night')`, and emit `city:time` with the slot. URL: `?city=night`
  (`?city=golden` default). Adding a real `ctx.city` field would mean editing main.js (core): only with a note.
- Everything outside on layer 2 (`ctx.layers.EXTERIOR`): drawn and in the flat's reflection cube, never baked.
  No new lights after init. Far things are cheapest as custom `ShaderMaterial`s with their own haze;
  near things that should take the sky light: `ctx.patchMaterial(mat)` with `boxProj` off.
- Budget per feature in view: <= 15 draw calls, <= 60k triangles, `update` <= 0.3 ms, <= 1 MB assets / 60 KB
  script before WAKE UP. A whole city has to be built around instancing, shader-side detail and impostors to
  fit; if it can't, say so in the hand-over.
- Camera far = 9000 m; the fog pass treats the sky as 5000 m away.
- Time of day touches the sun, `scene.background`, `GI.giSky` (sky SH), `sunInfo.fogCol / ambCol`,
  `post.ev` and needs a `ctx.rebake()` so the flat is lit by the night. The contract says to leave the sun alone
  "unless the sun is your feature": time of day is this feature's, but say so in the hand-over (core may also
  touch post.js / main.js).
- Other sessions: `street` builds the ground level at the tower's foot (keep the near ring 60 m+ from the tower
  base and off the ground there); `gate` owns the real Zone 5 -> 4 wall area (`?area=gate`); my ring walls are
  only the distant rings round CITY_CENTRE; `guards` adds its own drones.

## Plan (in order)

1. **Skeleton**: `js/features/city.js` (system `city`, `?off=city`, `?city=golden|night`), one line in
   `features.js` under `// c`; `init` hides the old box city, builds the new one, sets `state.city.ready`.
2. **Near ring, 60-600 m, ~12-20 towers**: real massing (stepped set-backs, balcony slabs, roof plant, water
   tanks, aerials), shared by archetype through `InstancedMesh`. Facade = one `ShaderMaterial`: the window grid
   from world position (no per-window geometry), **interior mapping** per window (ray against a fake room box:
   back wall, floor, ceiling, side walls; per-window seed for curtains / lit / dark / boarded / blinds),
   concrete with procedural rain streaks below sills, rust bleed, stains, vertical service pipes; vertical lit
   signage strips down tower corners from a canvas atlas of our own words (e.g. `HOLLOWAY`, `BLOCK 7`,
   `AGENDA 33`, `THE VOICE LISTENS`, `WATER IS RATIONED`, `ZONE 5`) in a made-up face.
3. **Mid ring, 0.6-2.5 km**: instanced boxes with a cheaper version of the facade shader (emissive windows +
   grime, no interior mapping), simple roof caps: 1-2 draws.
4. **Far ring, 2.5-9 km**: layered skyline silhouettes (3-4 curved bands of generated skyline texture with alpha
   and window dots) fading into the haze; **zone walls** as huge curved ring strips receding to the centre;
   **the Lens** at the centre (a tall core + a hovering ring / lens, emissive at night).
5. **Haze**: 3-5 soft transparent sheet layers between the depth bands, forward-scattering toward the sun, plus a
   per-slot `ctx.post.fog.u.haze`; design them with the post fog so nothing is fogged twice.
6. **Drones as specks**: one `Points` cloud of a few hundred blinking specks on slow orbits over the far city.
7. **Wet rooftops**: near-roof material with low roughness + puddles (`patchMaterial(..., { wet })`).
8. **Time of day**: a preset table `{ golden, night }`: sky (golden = the HDRI; night = a procedural dark sky with
   an orange light-polluted horizon), sun / moon direction, colour, strength, sky SH for `GI.giSky`, fog colours,
   lit-window fraction, sign strength, `post.ev`; night then `ctx.rebake()`. Night = reference 3/4: thousands of
   cyan-white windows, orange sodium street glow on the water.
9. **Check + test**: `scripts/zoneone/checks/city.cjs` (`state.city.ready`, slot switching, draw calls and
   triangles of the city group under budget, update time) and `scripts/zoneone/tests/city.mjs` for a pure,
   seeded layout generator (deterministic; nothing within 60 m of the flat's tower).
10. **Hero shots** (1920x1080, HUD hidden) into `docs/zoneone/shots/city/`: west living-room window at golden
    hour, the same at night, a rooftop wide; plus the east window and the roof hole looking up if they look good.

## Views (flat-local, for `__z1.setView(x, y, z, yaw, pitch)`)

| view | args |
|---|---|
| west living-room window (hero) | `1.3, 0, 5.1, 1.5708, 0.02` |
| west window looking down | `0.6, 0, 7.6, 1.4, -0.35` |
| east bedroom window | `12.2, 0, 6.9, -1.5708, 0` |
| north | `11, 0, 0.6, 0, 0.05` |
| south | `3, 0, 8.4, 3.14159, 0` |
| roof hole, looking up | `3.1, 0, 6.6, 1.2, 1.2` |
| rooftop wide (hero) | `1.0, 2.76, 4.5, 1.75, 0.02` |

## Shooting helper

```
node scripts/zoneone/city-shoot.cjs /tmp/shots 'gi=fast&wake=0&dpr=1&save=0' 960 540 views.json
```

`views.json` is `[{ "name": "west", "v": [1.3, 0, 5.1, 1.5708, 0.02], "wait": 20 }]` (`hold` repeats setView+wait,
`eval` runs JS first, e.g. to switch the time of day). It serves `public/` itself, boots, presses WAKE UP, hides
the HUD and the fade, and writes one PNG per view. Use 1920x1080 for the hero shots.

## Next steps (Friday)

Start at plan step 1, push the skeleton straight away, then steps 2, 4 and 8 first (they make the hero shots),
then 3, 5, 6, 7, 9, 10. Push to `claude/z1-city` at least every 30-40 minutes.
