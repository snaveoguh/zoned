# ZONE ONE · the contract

How several teams add to this game at once without editing the same files. Read it before you write a line.

**ADDITIVE ONLY.** Everything named here (a `ctx` field, a hook, an event, a `state` key, a HUD slot, a URL switch, a layer number) may gain siblings. It is never renamed, removed or given a new meaning: other people's features depend on it.

The game is an original work of fiction, set in 2140: a man and his German Shepherd, Maya, crossing five guarded rings of a drowning city to reach his wife Nora, taken to Zone 1 by The Voice, the AI that runs the city from the Lens; its propaganda is "Agenda 33"; drones spray "the Haze". There are no saves: see `docs/zoneone/briefs/ONE-SHOT.md`. **Every regime, company, brand and person in it is made up. Keep it that way.**

## The short version

1. Your feature is one file, `js/features/<name>.js`. It calls `registerSystem({ id: '<name>', ... })`.
2. You add **one line** to `js/features.js`, under the comment for your name's first letter.
3. Everything you need comes in through `ctx`. You never import `main.js`, and you don't edit `main.js`, `index.html` or `systems.js`.
4. Before you hand over: `node scripts/zoneone/smoke.cjs` says `ALL PASS`.

`js/features/thirst.js` is the worked example (state, HUD panel, CSS, prompt, E, an event, dispose). Copy its shape.

## Files: who owns what

| path | owner | rule |
|---|---|---|
| `js/features/<name>.js` | you | your entry file: registers your system(s) |
| `js/features/<name>/…` | you | more modules, if one file isn't enough |
| `assets/<name>/…` | you | your textures, models, sounds (URLs are relative to `/zoneone/`: `./assets/<name>/x.webp`) |
| `scripts/zoneone/checks/<name>.cjs`, `scripts/zoneone/tests/<name>.mjs` | you | your headless checks and your node tests; `smoke.cjs` runs both. Keep the `<name>.mjs` naming (not `<name>.test.mjs`) |
| `docs/zoneone/<name>.md` (repo root `docs/`) | you | your notes, if you need any. Not `CLAUDE.md`, not `docs/engine.md`: the merger updates those |
| `js/features.js` | shared | **exactly one line each** (below) |
| `main.js`, `index.html`, `js/systems.js`, `js/ctx.js`, `build.js`, `player.js`, `materials.js`, `gi.js`, `post.js`, `props.js`, `exterior.js`, `audio.js`, `CONTRACT.md`, `smoke.cjs`, `lint.config.cjs` | core | touch only when there is no other way, then as little as possible and only by adding; say so in your hand-over so the merger knows |
| `vendor/` | core | three r183. A missing addon: copy it **unmodified** from `three@0.183.1` `examples/jsm/<path>` to `vendor/addons/<same path>` (and what it imports), then `import … from 'three/addons/<path>'`. Two teams adding the same file then merge cleanly |
| the import map (`index.html`) | core | don't add to it. Import your own files by relative path; `three` and `three/addons/` are already mapped. A new third-party library needs asking first |

Name everything you put in a shared space after your feature: system id `<name>` (or `<name>-…`), events `<name>:…`, save entry `<name>`, state `state.<name>`, CSS ids / classes `#<name>`, `.<name>-…`, URL switch `?<name>=…`.

A feature never imports another feature's files. Talk through `ctx.events`, read `ctx.state`, or ask `ctx.systems.get(id)` (and cope with `null`: the other feature may be off, or not merged yet).

### The one line in `js/features.js`

```js
// c
import './features/cops.js';
```

One import per line, under the comment for the file name's first letter, alphabetical within the letter, never at the end of the file, nobody else's line touched. Insertions under different letters never conflict in git. Two names with the same first letter can: keep both lines. The repo's `.gitattributes` marks the file `merge=union`, so a local `git merge` does that by itself (GitHub's merge button may not: merge `main` into your branch locally and push).

The order of the lines is the order systems start, update, and get first refusal on keys, E and the prompt. Don't build on your place in it.

## A system

```js
// js/features/lantern.js
import * as THREE from 'three';
import { registerSystem } from '../systems.js';

let lamp = null, box = null, lit = false;

registerSystem({
  id: 'lantern',                       // unique, lower-case: also ?off=lantern and ctx.save's 'lantern'
  keys: ['KeyL'],                      // optional: lets the registry report two systems wanting one key

  init(ctx) {                          // once, after the first GI bake; may be async
    const { O, layers } = ctx;
    const mat = ctx.patchMaterial(new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.6 }), { boxProj: true });
    lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 12), mat);
    lamp.position.set(O.x + 2.0, O.y + 0.15, O.z + 6.0);      // flat-local metres + O = world
    lamp.castShadow = lamp.receiveShadow = true;
    lamp.layers.set(layers.DYNAMIC);                          // it can be picked up: never bake it
    ctx.scene.add(lamp);
    box = ctx.builder.addColliderLocal(1.9, 0, 5.9, 2.1, 0.5, 6.1);   // 0.5 high: under 0.34 the player steps onto it
    ctx.hud.addKeyHint('L lantern');
  },
  update(ctx, dt, time) {              // every frame: player + camera placed, frame not drawn yet
    lamp.rotation.y = lit ? time * 0.5 : 0;
  },
  onKey(ctx, e) {                      // keydown; return true only if the key was yours
    if (e.code !== 'KeyL' && e.code !== 'Pad4') return false;
    lit = !lit; ctx.events.emit('lantern:lit', lit); return true;
  },
  prompt(ctx) { return !lit && ctx.player.enabled && ctx.inReach(lamp.position) ? 'LIGHT IT' : null; },
  onInteract(ctx) { if (lit || !ctx.inReach(lamp.position)) return false; lit = true; return true; },
  dispose(ctx) { ctx.builder.removeCollider(box); lamp.removeFromParent(); lamp.geometry.dispose(); lamp.material.dispose(); },
});
```

| hook | when | notes |
|---|---|---|
| `id` | | required; `/^[a-z][a-z0-9-]*$/`; a duplicate throws at load |
| `init(ctx)` | once, **after the first GI bake**, before the WAKE UP button shows | may return a promise: the system is live (updated, asked) only when it resolves; the loader waits up to 12 s for them all |
| `update(ctx, dt, time)` | every frame once live, **after** `player.update` (movement, collision, camera, torch), **before** the frame is drawn | `dt` seconds, at most 0.05; `time` seconds since load. Runs behind the loader and during the wake-up too: check `ctx.state.awake` / `ctx.player.enabled` if it matters |
| `onKey(ctx, e)` | each `keydown` after WAKE UP, before the built-in keys | `e.code` (`'KeyM'`). A gamepad button is a key called `'Pad<index>'`. Return `true` to consume: later systems and the built-in don't see it. `e.repeat` is true for auto-repeat |
| `onInteract(ctx)` | E, or gamepad A | return `true` only if you used the press; otherwise the next system gets it |
| `prompt(ctx)` | every frame | the label to show beside `[E]`, or `null`. Return a constant string (don't build one per frame). First non-null in registration order wins |
| `dispose(ctx)` | page close; `removeSystem(id)`; after it threw too often | take out everything you added: meshes, colliders, panels, styles, listeners, timers, audio nodes |
| `keys` | | optional list of the key codes your `onKey` handles; a clash is warned about at load |

Inside a hook `this` is your system object.

**After the bake** means: what you add in `init` is lit by the baked probes, but it is not *in* the bake. It doesn't bounce light, doesn't show in the flat's reflections and doesn't block the sun shafts until someone calls `ctx.rebake()`.

**One system can't take the game down.** A hook that throws is reported in the console (`system "x" threw in update()`); a throw in `init`, or the third throw anywhere, switches the system off and calls its `dispose(ctx)`. So a console error is a failure even when the game looks fine: the smoke test treats it as one.

No top-level `await` in a feature file, and no work at import time beyond `registerSystem(...)`: there is no `ctx`, no sky and no light yet.

## The frame, in order

```
load         modules load; every feature file registers
boot         sky, sun, exterior, textures, sun depth map, shaders, GI bake
             -> init(ctx) of every system, in order            <- you start here
             -> one more bake if a system asked (ctx.rebake)
             -> WAKE UP button
WAKE UP      state.started = true, 'game:start' (audio now works) -> 6 s wake-up (?wake=0 skips it)
             -> state.awake = true, 'player:awake', the player can move
each frame   gamepad -> player.update -> drips, drones, water -> footsteps ('player:step')
             -> ctx.time -> update() of every system, in order  <- you run here
             -> prompt() of every system until one answers
             -> wind -> the frame is drawn (post.render) -> clock, fps
keydown      onKey() in order until one returns true, else V F H G, and E -> onInteract() in order
page close   dispose(ctx) of every system, last first
```

## `ctx`

One object, built once in `main.js`, the same one in every hook. Every field is set before any `init` runs.

| field | what it is |
|---|---|
| `THREE` | the three r183 module (the same one `import * as THREE from 'three'` gives you) |
| `renderer` | `THREE.WebGLRenderer`. Linear output, no tone mapping: the post chain does both. If you render to a target of your own, put `setRenderTarget(null)` back |
| `scene` | the one scene |
| `camera` | the view camera (sees layers 0, 1, 2). Placed by the player each frame before your `update`: you may nudge it (add to it, never set it) |
| `canvas` | the `<canvas>` (pointer lock lives on it) |
| `player` | the body and its camera rig: see [Player](#player) |
| `post` | the post chain: see [Post](#post) |
| `GI` | the shared uniforms every patched material reads (`materials.js`). Read-only for features; `GI.uTime` is the shader clock |
| `sunInfo` | `{ depthTex, vp, dir, fogCol, ambCol }`. `dir` is the unit vector **toward** the sun |
| `mats` | the level's materials by key (`floorTile`, `wallPaint`, `frame`, `steel`, `rust`, `card`, `fabric`, `black`, …: `materials.js makeMaterials`). Use them; don't add keys to it (give `builder.fork()` your own) |
| `builder` | the level's `Builder` (`build.js`): the collider list and `fork()`. See [Colliders](#colliders-and-building) |
| `sound` | synthesised audio (`audio.js`). See [Sound](#sound) |
| `hud` | the DOM over the picture. See [HUD](#hud) |
| `state` | the shared game state. See [State](#state) |
| `events` | pub/sub. See [Events](#events) |
| `save` | persistence under one `localStorage` key. See [Save](#save) |
| `controls` | who may move: `lock(id)`, `unlock(id)`, `locked`, `awake`. See [Input](#input) |
| `layers` | `{ LEVEL: 0, DYNAMIC: 1, EXTERIOR: 2 }`. See [Layers](#layers) |
| `O` | `THREE.Vector3`, the flat's origin in the world: `(0, 60, 0)`. World = flat-local + `O` |
| `quality` | `{ fast, low }`: `?gi=fast` (coarse light bake) and `?q=low` (no MSAA, 2k shadows, 1x pixels). Do less when `low` |
| `params` | `URLSearchParams` of the page, for your own `?<name>=` switch |
| `level` | handles to what the flat is made of: `{ meshes, decals, glass, sinkWater, drips }` (the merged meshes, one per material, named by its key; the 6 graffiti decals; the glass group; the sink's water plane; the `Drips`) |
| `systems` | `get(id)` → the system object registered under that id or `null`; `live(id)` → started and not switched off; `stats()` → `[{ id, live, dead, errors, ms, max }]` |
| `patchMaterial(mat, opts)` | make a `MeshStandardMaterial` take ZONE ONE's light. See [Materials](#materials-and-light) |
| `rebake()` | bake the light again; returns a promise. See [Materials](#materials-and-light) |
| `inReach(point, reach = 1.15, cone = 0.55)` | "can I use this?": feet within `reach` m of the world point (on the floor plane) **and** looking at it. The test every E-to-use thing shares. Allocates nothing |
| `time` | seconds of game time (what `update` gets), for the hooks that aren't handed it |
| `sun` | the `THREE.DirectionalLight`. Leave it alone unless the sun is your feature |
| `sky` | `{ background, env, sunDir, elev, sunColor, sunIrr, skyIrr, sh }` from the HDRI (`gi.js prepareSky`) |
| `gi` | the `ProbeGI` (`gi.js`): `count`, `dims`, `min`, `step`, `probes` |
| `env` | `{ sky, flat }`: the two reflection maps (PMREM). `flat` is replaced after every bake |
| `exterior` | `{ root, water, nrm }`: everything outside (layer 2) |
| `drones` | the `Drones` (`exterior.js`): `list[i].b` is a drone's `Object3D`, `pts` the Haze particles |

Constants are plain imports, not `ctx` fields: `import { FLOOR_Y, CEIL, FLAT, ROOF_HOLES, SINK, MATTRESS } from '../build.js'`, `import { CITY_CENTRE, WATER_Y } from '../exterior.js'`.

## State

`ctx.state` is one plain object. **Each key has one owner, and only the owner writes it.** Everyone else reads, and asks for changes with an event the owner listens for.

| key | type | owner | meaning |
|---|---|---|---|
| `started` | boolean | main | WAKE UP has been pressed |
| `awake` | boolean | main | the wake-up is over; the player has the controls |
| `zone` | 5 … 1 | (unclaimed, default 5) | the ring you are in: 5 is the outermost (the flat), 1 the centre |
| `thirst` | 0 … 1 | `thirst` | how watered you are: 0 parched, 1 fine. Starts at 0.2 |
| `money` | whole pounds | (unclaimed, default 0) | what you carry |
| `heat` | 0 … 1 | (unclaimed, default 0) | how hard the Programme is looking for you |

The unclaimed ones are seeded so that two features can agree on them before either is merged: the feature that models one becomes its owner (say so at the top of your file, as `thirst.js` does). Anything else you need: `state.<name> = { … }` in your `init`. Others must cope with it being missing.

## Events

`ctx.events`: `on(type, fn)` → a function that takes the listener off again; `once(type, fn)`; `off(type, fn)`; `emit(type, a, b, c)` → how many listeners ran. At most three arguments. A listener that throws is reported and skipped. Events are for things that *happen*; don't emit every frame.

| event | arguments | when |
|---|---|---|
| `systems:ready` | | every `init` has settled |
| `game:start` | | WAKE UP pressed; `sound.ok` is true from here |
| `player:awake` | | the player can move (straight after `game:start` with `?wake=0`) |
| `player:step` | `wet` (boolean) | a footstep |
| `gi:baked` | | a light bake finished (`ctx.env.flat` is new) |
| `resize` | `width, height` | the drawing buffer changed size (pixels) |
| `system:error` | `id, hook, error` | a system's hook threw |
| `thirst:drank` | | the player drank at the sink |

Yours: `<name>:<what>`. Unsubscribe in `dispose()`.

## HUD

`ctx.hud`. Features never edit `index.html`: markup and CSS come from your own file.

| call | does |
|---|---|
| `toast(text, ms = 3200)` | one line, top centre. A new toast replaces the one showing |
| `setObjective(text)` | the one objective line, bottom centre. The last call wins |
| `setPrompt(text \| null)` | the `[E] LABEL` prompt, by hand: stays until `setPrompt(null)` and beats every `prompt()` hook. Prefer the hook (it can't get stuck) |
| `addPanel(el, { slot = 'bl', order })` | add your element. `'tl'` `'tr'` `'bl'` `'br'` stack it in that corner, 12 px from what's there, so panels never overlap; `'free'` puts it straight in `#hud` for you to position. In a stack the first added sits nearest the corner; `order` (a number, default 0) moves yours, lower is nearer. Returns `el`; `el.remove()` takes it out |
| `addStyle(css)` | your CSS as a `<style>` in the head. Returns it; `.remove()` it in `dispose()` |
| `setLocation(text)` | the third line of the bodycam overlay, top left (`ZONE 5 · HOLLOWAY HEIGHTS · FL 21`) |
| `addKeyHint(text)` | a key for the legend, bottom right: `addKeyHint('M map')` |
| `visible`, `setVisible(bool)` | H toggles it; everything in `#hud` hides together |
| `root` | the `#hud` element |

The HUD is monospace, 11–14 px, letter-spaced capitals, `#e8e2d6` on the picture with a text shadow; the accent is `#e8c37a`. `#hud` has `pointer-events: none`: a panel that takes clicks sets `pointer-events: auto` on itself and must let the mouse go first (`document.exitPointerLock()`); a click on the canvas takes it back. Write to the DOM when a value changes, not every frame.

## Input

**Taken keys.** Movement is read straight from held keys by the player and cannot be consumed.

| keys | use |
|---|---|
| W A S D, arrows | move |
| Shift (left) | run |
| C, Ctrl (left) | crouch |
| Space | jump |
| E | use: goes to `onInteract` |
| F | torch |
| V | first / third person |
| H | hide the HUD |
| G | re-bake the light |
| Esc | the browser's: it frees the mouse |

Everything else is free. List yours in `keys: [...]`, so two systems wanting the same key are told at load (`systems "a" and "b" both claim KeyM`), and add an `addKeyHint`.

**Gamepad** (the game is meant to be played from a sofa): left stick move, right stick look, A (0) use, B (1) crouch, X (2) torch, Y (3) view, RT (7) / L3 (10) run. Free: LB (4), RB (5), LT (6), Back (8), Start (9), R3 (11), D-pad (12–15). A press reaches `onKey` as `e.code === 'Pad<index>'` (`e.pad` is true). Give every key of yours a button.

**Held keys:** `ctx.player.keys[code]` is true while a key is down (`player.keys.Pad5` for a button).

**Stopping the player.** Never write `player.enabled`: two features doing that fight. `ctx.controls.lock('<name>')` and `unlock('<name>')`. The player moves when they are awake and nobody holds a lock. `prompt()` should answer `null` while `!ctx.player.enabled`.

## Coordinates

- Metres. `x` east, `y` up, `z` south (so north is `-z`, west is `-x`). Right-handed, as three.js.
- **Flat-local** coordinates have the flat's inside floor at `y = 0`, spanning `x 0 … 13`, `z 0 … 9` (`FLAT`), ceiling at `CEIL = 2.45`. **World = local + `ctx.O`**, and `O = (0, FLOOR_Y, 0)` with `FLOOR_Y = 60` (the 21st floor). The flood water is at world `y = 1.4`.
- `Builder.box / wall / obox / cyl`, `addColliderLocal` and `__z1.setView` take flat-local numbers. Meshes, `player.pos`, colliders (`Box3`) and `inReach` are world.
- Rooms (local x, z): kitchen `0–4.2, 0–3.4` (sink at `SINK`), lobby `4.2–6, 0–3.4` (boarded front door in the north wall), bathroom `6–9, 0–3.4`, bedroom 2 `9–13, 0–3.4`, living room `0–6, 3.4–9` (mattress at `MATTRESS`), hall `6–13, 3.4–4.8`, bedroom 1 `6–13, 4.8–9`, stair landing `3.6–6.5, -3.2–-0.3`. Outside walls are 0.3 thick, inside walls 0.11, doors 2.0 high.
- **Yaw** is radians about `+y`. Yaw 0 looks north (`-z`); positive turns left: `π/2` west, `π` south, `-π/2` east. Forward on the floor is `(-sin yaw, 0, -cos yaw)`. **Pitch** is radians, positive up, kept within `-1.45 … 1.42`.
- `player.pos` is the **feet**. Eyes are 1.66 m up (1.08 crouched). The body is a 0.26 m radius column that steps up 0.34 m. Walk 1.6 m/s, run 4.4, crouch 1.2.

## Layers

three.js layers are per object and **not inherited**: set them on every mesh (`group.traverse((o) => o.layers.set(n))`).

| layer | `ctx.layers` | what goes on it | main view | sun shadows | GI bake | flat reflections | sun shafts |
|---|---|---|---|---|---|---|---|
| 0 | `LEVEL` | the static flat: things that never move, appear or vanish | yes | yes | yes | yes | block them |
| 1 | `DYNAMIC` | the player, and anything that moves or comes and goes (people, pickups, doors, particles) | yes | yes | no | no | no |
| 2 | `EXTERIOR` | the world outside: towers, water, the city, drones | yes | yes | no | yes | no |

- If in doubt it's layer 1. A moving thing on layer 0 gets burnt into the next bake.
- Shadows need `castShadow` / `receiveShadow` on the mesh, and the sun's shadow map only covers a 24 m square around the flat.
- Lights obey layers too: a light only lights a pass whose camera sees its layer. A light that moves or switches goes on layer 1, or it gets baked in.
- **Adding or removing a light recompiles every lit shader** (a hitch). Add lights in `init` only, keep them in the scene, and turn them off with `intensity = 0` (not `visible`, not `remove`). No new shadow-casting light without asking: each one draws the scene again.

## Materials and light

There is no ambient light and no `scene.environment`. Indirect light comes from ZONE ONE's own probe grid, and a material only gets it if it is patched. An unpatched `MeshStandardMaterial` is lit by the sun and the torch alone: black in the shade.

```js
const mat = ctx.patchMaterial(new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 0.7 }), { boxProj: true });
```

- `boxProj: true` for anything inside the flat (reflections from the flat's own probe, box-projected); leave it off outdoors (reflections of the sky).
- `wet: 0 … 1` is for floors only (puddles and drip ripples).
- `MeshStandardMaterial` only (the patch is written against it). Use `ctx.patchMaterial`, not the raw `patchMaterial` import: it also gives the material its reflection map.
- Inside the flat's box (local `x -0.05 … 13.05`, `y -0.05 … 2.76`, `z -3.5 … 9.05`) a patched material is lit by the 8 nearest probes, so things you move through the rooms pick up the room's light. Outside it, by the sky.
- Unlit (`MeshBasicMaterial`) is fine for things that glow. Colours are scene-linear light, exposed by the camera afterwards: a lamp is `new THREE.Color(40, 2, 1)`, not `0xff0000`.
- The level's own materials are in `ctx.mats`. Reuse them where you can: a new material is a new shader program.
- Make materials in `init` and, if they aren't in view at the start, compile them there: `await ctx.renderer.compileAsync(yourGroup, ctx.camera, ctx.scene)`. A material first seen mid-game compiles then (a hitch).
- `GI.uDrips` (4) and `GI.uPuddles` (3) are full and belong to `props.js`.

**`ctx.rebake()`** bakes the light again, so new *static, layer 0* geometry bounces light, shows in the reflections and blocks the sun shafts. Calls made close together share one bake; the promise resolves when a bake that began after your call is done. Call it from `init` (the loader waits for it; don't `await` it there unless your init really needs the result). It costs 1–3 s on a desktop GPU and the bounce light blinks off for its first pass, so mid-game only behind a fade. The probe grid covers the flat only.

## Colliders and building

The world's collision is one live list of world-space boxes, `ctx.builder.colliders` (`THREE.Box3[]`). The player walks against that very array, which is why it can't be reassigned: change it only through these.

| call | does |
|---|---|
| `builder.addCollider(box3)` | add a world-space `THREE.Box3`. **The box is the handle**: keep it. Move it by changing its `min` / `max` (read every frame) |
| `builder.addColliderLocal(x0, y0, z0, x1, y1, z1)` | the same from flat-local metres; returns the new `Box3` |
| `builder.removeCollider(box3)` | take it out; `true` if it was there |
| `builder.rayDist(origin, dir, max)` | distance to the nearest box along a ray (`dir` unit length), or `max`. Line of sight: `rayDist(a, dirToB, dist) >= dist`. A ray starting inside a box ignores that box |

Boxes are axis-aligned. The player can stand on one, steps up 0.34 m, and is pushed out of one that moves into them. Your box takes effect on the player's next frame.

**Geometry:** the level's builder is sealed (`box()` on it throws). Take one of your own:

```js
const B = ctx.builder.fork({ crate: ctx.patchMaterial(new THREE.MeshStandardMaterial({ color: 0x6b5a3c }), { boxProj: true }) });
B.box(8, 0, 6, 8.6, 0.6, 6.6, 'crate');                       // local min, max; collides unless { collide: false }
B.wall('x', 7.0, 0.11, 6, 9, 0, 2.45, 'wallPaint', [[7, 7.9, 0, 2]]);   // a wall along x at z = 7 with a door in it
const meshes = B.build(ctx.scene);                            // one merged mesh per material, world-metre UVs
// …later:  B.dispose();                                      // its meshes, geometry and colliders, all out
```

A fork shares the level's origin, materials and collider list, and keeps track of what *it* made. Its meshes are layer 0 and cast shadows: set layer 1 on them if they can go away, or `ctx.rebake()` if they are there for good.

## Player

`ctx.player`: `pos` (feet, world), `vel`, `yaw`, `pitch`, `grounded`, `crouch` (0 … 1), `speed` (m/s on the floor), `mode` (`'fp'` | `'tp'`), `keys` (held), `locked` (the mouse is captured), `enabled` (read only: use `ctx.controls`), `torch` (the `SpotLight`), `torchOn`, `body` (the placeholder rig, layer 1), `rayDist`. Read freely; write `pos` / `yaw` / `pitch` only to *put* the player somewhere (a cutscene, a door), with a lock held.

## Post

`ctx.post.final.u` are the last pass's uniforms. One owner each:

| uniform | owner | |
|---|---|---|
| `fade` | main | 1 = black (the wake-up) |
| `thirst` | `thirst` | grey, soft edges |
| `hit` | unclaimed | 0 … 1 darkens the whole frame: for whoever hurts the player |
| `bloomK`, `grain`, `distort`, `ca`, `vig` | the look | leave alone |

`ctx.post.ev` is exposure compensation in stops; `ctx.post.fog.u.haze` is how thick the air is outside. No new full-screen passes from features.

## Sound

`ctx.sound` (`audio.js`), all synthesised. Nothing plays before `game:start` (browsers need the click): `sound.ok` says whether it's up. Then `sound.a` is the `AudioContext` and `sound.out` the master gain: connect your nodes to `sound.out`, never to the destination, and stop them in `dispose()`. Ready-made: `burst(freq, q, seconds, gain, type)`, `step(wet)`, `drip(dist)`, `gulp()`. `sound.update` is main's (the wind).

## Save

`ctx.save` keeps one JSON object under the one `localStorage` key `zoneone-save-v1`. Your entry is your feature's name.

`get(key, fallback = null)`, `set(key, value)` → `true` if it was written, `has(key)`, `remove(key)`, `clear()`, `persistent`.

- Values must survive `JSON.stringify`.
- `set` writes straight through: on a change, never every frame.
- `get` hands back the stored object itself: change it, then `set` it again.
- With `?save=0`, private browsing or a full disk it still works for the page view and doesn't persist. Never assume a save exists.
- Put a version inside your own value if its shape may change. No other `localStorage` keys.

## URL switches

| switch | does |
|---|---|
| `?gi=fast` | coarse probes, one bounce: weak GPUs and headless |
| `?q=low` | no MSAA, 2k shadows, 1x pixels |
| `?dpr=N` | pixel ratio cap |
| `?wake=0` | skip the wake-up |
| `?off=a,b` | don't start those systems (an A/B for "is it my feature?") |
| `?save=0` | don't read or write the save |
| `?perf=1` | time every system's `update` (`__z1.systems()` in the console) |

Your own: `?<name>=…`, read from `ctx.params`.

## Performance

The target is 60 fps at 1080p on a mid-range GPU (a GTX 1650 or an M1), with every feature in.

- **Allocate nothing per frame** in `update` and `prompt`: no `new Vector3`, no array or object literals, no closures, no string building. Make scratch objects once at module scope.
- A system's `update` should average under **0.3 ms** of CPU (`?perf=1`, then `__z1.systems()`; the smoke test prints it). Things that needn't run every frame, don't: spread them out.
- In view at once, per feature: at most **15 draw calls** and **60k triangles**. Repeat with `InstancedMesh`; merge static geometry (`builder.fork()` does).
- Textures at most 1024² (WebP or JPEG), one material where one will do.
- No new lights after `init`, no new shadow-casting lights, no new render passes (see Layers and Post).
- DOM: write on change. Timers, listeners and audio nodes end in `dispose()`.
- Load cost. The page is 20.7 MB today (15.6 textures, 4.2 sky, 0.75 three, 0.13 code) and the budget to first play is **30 MB**. A feature may add **60 KB of script and 1 MB of assets** before WAKE UP; anything heavier loads after `game:start` (or when first needed), from `assets/<name>/`.

## Testing headless

```
node scripts/zoneone/smoke.cjs
```

One command, three stages, no dev server and no install (it needs node and playwright):

1. **lint**: `public/zoneone/js` against `scripts/zoneone/lint.config.cjs`. An error fails the run; where no ESLint 9+ is installed the stage is skipped and says so.
2. **tests**: every `scripts/zoneone/tests/*.mjs` with `node --test`.
3. **browser**: serves `public/` itself, boots `/zoneone/?gi=fast&wake=0&dpr=1&save=0&perf=1` in headless Chromium (SwiftShader), fails on any page error, console error, failed request or system that isn't live, writes a screenshot (`SHOT=/abs/path.png`; default the OS temp dir), then runs every `scripts/zoneone/checks/*.cjs` on a fresh game.

`ONLY=<name>` runs one check file, `QS='off=thirst'` adds to the query, `VIEW='x,y,z,yaw,pitch'` aims the screenshot. `checks/thirst.cjs` is the example check.

**Lint.** This is plain JavaScript with no compiler, so the lint is the only thing that reads a line the test didn't run. It catches a misspelt name, an assignment to a `const` or an import, a duplicate key; it has no opinion on style. A browser API it doesn't know (`'Foo' is not defined`): put `/* global Foo */` at the top of your own file. By itself, from the repo root (ESLint only lints files under the folder it is run in):

```
eslint --no-config-lookup -c scripts/zoneone/lint.config.cjs public/zoneone/js
```

The monorepo's own ESLint (`pnpm lint`, the pull-request check) ignores `public/zoneone`: its rules for `.js` are for node code.

**Node tests.** Logic that needs no browser (rules, timers, a sim) is quicker to test in node: keep it in a module that imports neither three nor the DOM, and add `scripts/zoneone/tests/<name>.mjs` (`node:test`). `tests/core.mjs` covers the registry and the small `ctx` parts that way. By themselves:

```
node --test scripts/zoneone/tests/*.mjs
```

**Your own browser script:** `require('playwright')`, launch with `args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']`, wait for `document.getElementById('start').style.opacity === '1'`, click `#start`.

- `window.__z1` is `{ scene, camera, player, renderer, post, GI, gi, sunInfo, ctx, systems(), setView(x, y, z, yaw, pitch) }`. `setView` takes flat-local metres.
- Headless draws a few frames a second and a frame counts for at most 0.05 s, so **wall-clock waits lie**. Wait in game time (`__z1.ctx.time`) or in frames; the check helpers `seconds(s)` and `frames(n)` do.
- The `FPS` readout is frames per *game* second, so it reads 20 when the machine is slow. Measure CPU with `?perf=1`, not that number.
- Screenshots and scratch files go outside the repo.

## Changing this contract

Add. A new `ctx` field, hook, event, state key or HUD slot is fine when a feature truly can't be built without it: add it in `main.js` / `ctx.js` / `systems.js`, document it here in the same change, and say so in your hand-over. Don't rename, remove, reorder arguments or change what a thing means.

## Hand-over checklist

Say these when you report a feature done:

- the files you added, and any core file you had to touch (ideally none) and why
- system id(s); keys and gamepad buttons claimed; `state` keys you own; events you emit; your `?<name>=` switch
- what you added to the download (script, assets) and your `update` time from the smoke test
- `smoke.cjs` output (`ALL PASS`) and a screenshot path
