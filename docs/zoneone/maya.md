# Maya · Zone One

## Playable implementation

Maya combines a Shepherd’s sable saddle with a fox profile and Shiba-inspired cream cheeks. She uses CC0 geometry from
[Quaternius via Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-assets/blob/main/3d-models/model-husky.blend)
and the CC0 [Mesh2Motion fox skeleton and 21 clips](https://github.com/Mesh2Motion/mesh2motion-app/tree/main/static/assets/fox).
Three r183.1 GLTFLoader, SkeletonUtils and meshopt decoder are the stock engine addons.
The rig fits the reshaped and subdivided model by automatic weights. To rebuild in a scratch directory, put husky.blend, skeleton.glb and the 21 animation GLBs there. Run build.py with bpy 5.3.1, then pack.mjs with @gltf-transform/core, @gltf-transform/extensions and meshoptimizer available. Move maya.glb to assets/maya. The packer expands normalized quaternion data before recompression and keeps only rotations and hip translation.

K toggles sit and follow. Look down at Maya and press 1 or D-pad down to pet her. The controls legend lists the shortcut. No proximity prompt appears. Try &maya=sleep or &maya=howl to inspect a clip. The player wakes before follow starts. Paw correction uses two-segment leg solves against the flat floor. The navigation grid is for the flat only. No stairs, dynamic navmesh or obstacle avoidance for loose rubble. Coat colour and sheen, eye surfaces and guard hairs are procedural. Pose comparisons include close camera views. This remains a stylized canine, especially around the eyes and muzzle.


### Rendering and interaction

The 922,236-byte GLB loads asynchronously after the first bake. A single skinned body and one attached layer of tapered hair tufts use the same rest-space coat shader. Head details are two merged meshes. The skinned body and tufts use conservative bounds so shadow and camera passes can cull them. The tuft draw drops out beyond about 4.7 m. The coat and face use the engine’s probe lighting and box-projected reflection. Motion, skinning, groom and shaders are all in the browser at runtime.

Maya tilts her head and wags when petted. Petting a seated dog preserves stay. The gesture animates the dog only. The sit animation holds its last pose. Each paw follows its own contact phase, with the pads kept flat in stance and free to roll during the swing. Pathfinding smooths out grid corners but she can still brush furniture while turning, and a sustained walk may show some paw sliding. The GLB contains the other clips for inspection by URL.

The shots directory includes an empty-floor baseline, an awake portrait, a seated pose, sleep and howl. The portraits use a close camera, hidden player mesh and the regular post chain at 1920×1080 with fast GI and low quality. The light from the window washes out some flank markings. The seated pose reads as a high crouch from some angles. The face is stylized, the coat still has some visible triangles at the silhouette, and the sleeping dog can clip the floor slightly. The integrated branch benchmark is reported separately.

Brief: `docs/zoneone/briefs/maya.md` + `docs/zoneone/briefs/ONE-SHOT.md` (no saves; reset on `run:started`;
`ctx.run.persist` only if the core session's `run.js` exists).

### Paw contact regression

Run `node --test scripts/zoneone/tests/paws.mjs`. The test loads the shipped meshopt GLB through the vendored GLTFLoader, applies the runtime groom and measures each skinned paw during straight travel. Each row below covers four simulated seconds, excluding the first second. Contact requires the foot or toe joint to be within 36 mm of the ground on two consecutive frames. Slip is the mean horizontal speed of the centroid of every 45th vertex in the sole region (bind-space y below 0.05). The height range is the lowest of those samples in each contact frame.

| Movement | Step rate | Mean slip before → after (m/s) | Lowest sampled sole before → after (mm) |
| --- | ---: | ---: | ---: |
| Walk at 1.08 m/s | 20 Hz | 0.424 → 0.014 | −87.6 → 2.5 |
| Walk at 1.08 m/s | 60 Hz | 0.430 → 0.042 | −92.8 → 2.5 |
| Trot at 2.15 m/s | 20 Hz | 1.146 → 0.023 | −95.2 → 2.5 |
| Trot at 2.15 m/s | 60 Hz | 1.311 → 0.036 | −95.2 → 2.5 |

The old solve from `450b3a1` failed all four slip tests. It ran the 0.917 s walk and 0.625 s trot loops at their authored rate regardless of speed, and rotating joints near contact could tip the pad into the floor. The new 0.635 m walk and 0.645 m trot strides advance with actual displacement, giving 1.70 and 3.33 full cycles per second respectively. Each target moves backward at the approach speed while planted. A smooth forward sweep and arch lift return it before the next step. Knee bend directions differ between forelegs and hindlegs. Ankle rotation blends toward its rest alignment in stance.

The tests require mean sole and joint slip under 0.10 m/s with at least one-quarter of frames in contact. The lowest sampled point must stay between −8 and +28 mm during contact. These are sparse samples on a level floor. Fast turns, starting or stopping, loose debris and stairs are outside the measured bounds. Sleep, howl and sit bypass this gait layer.

[Before](shots/paws/before.png) and [after](shots/paws/after.png) show frame 54 at 60 Hz from a fixed camera. The [contact sheet](shots/paws/stride.jpg) samples every six frames from 30 to 72, with the old walk in the top two rows and the new walk below. Maya was already awake for the second pass and is 162 mm farther along the same path. The gait phases differ. Direct sunlight clips the bright fur, so use these views to judge leg movement.

## Original research and design notes

### No CC0 German Shepherd mesh exists that I could find
- "Mint's CC0 German Shepherd" (named in the brief) was **not found**: web searches over Sketchfab, OpenGameArt,
  Poly Pizza, itch.io, Free3D, RenderHub, CGTrader and TurboSquid, plus the Mesh2Motion repos below.
- Every free German Shepherd on Sketchfab is **CC-BY** (needs attribution, so not allowed by the brief), e.g. "German
  Shepherd Rig" by Puppies4life (~17.9k tris), "German Shepherd (Low Poly)" by TdoubleU8 (~3.4k tris), others by
  Akinremi, victorberdugo1, Brian Trepanier. Store models are paid or royalty-free. **Don't use any of them.**
- Conclusion: the "better CC0 route" is to build Maya ourselves from CC0 parts (section 3).

### Mesh2Motion (Scott Petrovic): the quadruped rig + animations, CC0
Art assets (models, rigs, animations) are CC0 (`LICENSE-CC0.MD`, README "Licenses"); code is MIT (we use none of the code).
- **App repo** https://github.com/mesh2motion/mesh2motion-app , folder `static/assets/fox/` (the quadruped rig is the "fox" rig):
  - `skeleton.glb` (15 KB): the rig alone, 53 bones + `Armature` node. Bone names: `root, hips, spine_1..spine_5, head, nose,
    head_tip, mouth, mouth_tip, ear_1_l/ear_2_l/ear_tip_l (+ _r), chest, chest_tip, stomach, stomach_tip, tail_1..tail_4, tail_tip,
    front_leg_{shoulder,upper,lower,ankle,foot,tip}_{l,r}, back_leg_{pelvis,upper,lower,ankle,foot,toe,tip}_{l,r}`.
    `root` carries a -90° X rest rotation (Blender Z-up); units are big (the shiba model is ~3.5 units long): scale to metres at load.
  - `animations/*.glb` (~50 KB each, **EXT_meshopt_compression**: three's GLTFLoader needs `MeshoptDecoder`
    (`three/addons/libs/meshopt_decoder.module.js`; not in `vendor/` yet: copy it unmodified from three@0.183.1 if we load these
    directly, or re-export without meshopt). 21 clips, 24 fps: bark, bite, death, fall, fetch, flip, howl, idle-alert, idle, jump,
    play-bow, rest-pose, run, scratch-ear, shake-off, sit, sleep, sneak, swim, trot, walk. Loop flags + durations are in
    `static/assets/manifest.json` (`rigs.fox.animations`), e.g. Idle 1.625 s loop, Idle Alert 1.96 s loop, Bark 2.75 s, Howl 2.83 s.
  - **Every clip keys translation + rotation + scale on all 53 bones** (baked). When we fit the rig to a different body, drop the
    translation tracks of every bone except `hips` (and scale the hips track by our hip height / the fox's), and drop the scale
    tracks (check first that they're ~1). I suspect this is why the previous attempt saw sleep/howl "broken". Untested.
  - `variations/dog.glb` (394 KB) is the "Dog" variation: a **cartoon Shiba** (orange/white, big eyes), not a German Shepherd.
    Preview: `static/variation-previews/fox/dog.png`. `variations/base.glb` is the fox.
  - Their retargeting code, if we need to see how they map clips onto a user-fitted skeleton: `src/retarget/AnimationRetargetService.ts`
    (line ~190-216 handles position / scale tracks), `src/retarget/retarget.ts`.
- **Assets repo** https://github.com/Mesh2Motion/mesh2motion-assets :
  - `rigs/fox/animation-fox-*.blend`: the same 21 clips as Blender actions (source of the GLBs above).
  - `rig-variations/fox-dog.blend`: `Armature` (53 bones) + the Shiba "Dog Model" skinned to it (1310 verts, 51 groups, one
    material using `3d-models/Dog.png`, 512², orange Shiba coat).
  - `3d-models/model-husky.blend` and `model-real-wolf.blend`: **Quaternius "Ultimate Animated Animals" (CC0)** low-poly husky and
    wolf. Half meshes with a MIRROR modifier (husky 609 verts / 586 polys before mirroring; wolf 529 / 508), **no UVs**, flat colour
    materials, old vertex groups + actions but **no armature object**. Husky faces -Y (head y≈-2, tail y≈+2.6), z up, ~3.2 units
    tall. Husky materials: 0 dark coat, 1 nose, 2 light coat, 3 pupil, 4 eye white (eyes are 6 faces each at ~(0.21,-1.89,2.68)).
  - `3d-models/model-dog.blend` + `Dog.png`: the Shiba again, unrigged.

Previews I rendered (Cycles CPU) of the husky and wolf: realistic canine proportions, faceted low-poly. **The husky is the better
German Shepherd base** (cleaner dog anatomy: deep chest, upright ears, defined stop); the wolf has a jagged ruff and tail.

## 2. Engine facts that matter for this feature (from reading the code)
- `ctx.patchMaterial(MeshStandardMaterial, { boxProj: true })` is the only way to get GI; it replaces `lights_fragment_maps` and
  adds `vGIPos` after `project_vertex` (works for SkinnedMesh). A fur material must chain its own `onBeforeCompile` after the
  patch's and extend `customProgramCacheKey` (the patch sets `'z1:b'`).
- The dog is layer 1 (DYNAMIC) on every mesh (layers aren't inherited). Sun shadow map covers only a 24 m square round the flat.
- Colliders are world AABBs in `ctx.builder.colliders`; the player is a 0.26 m column with 0.34 m step-up. Furniture in the flat
  (flat-local): kitchen units x 0-0.6 z 0.15-3.38, fridge on its side in the lobby at (5.05, 2.2) yawed, mattress at (4.6, 7.6)
  1.92×0.92 yaw 0.25, crate table (3.25, 7.9), chair (1.1, 5.2), bed frame x 10.5-12.6 z 7.6-8.9, the boarded front door at the
  north wall x 4.6-5.55. The player wakes at mattress + (0.2, 0, -0.95) facing yaw π/2 (west).
- No CC0 audio found yet; `ctx.sound` gives `a` (AudioContext), `out`, `noise` buffer and `burst(...)` for synthesised sounds.
- `__z1.setView` moves the PLAYER (feet); for HUD-free dog shots, a shot script should wrap `__z1.player.update` to place the camera
  after it runs, and hide the HUD with `__z1.ctx.hud.setVisible(false)`.

## 3. What I would do next (the plan that was about to start)
1. **Build the mesh in Blender headless** (`bpy` 5.3.1 from PyPI works on Python 3.13 here:
   `uv venv --python 3.13 env && VIRTUAL_ENV=$PWD/env uv pip install bpy==5.3.1 numpy`; EEVEE/Workbench need EGL, which isn't
   installed: render previews with Cycles CPU, as `preview.py` does). A script `scripts/zoneone/maya/build_maya.py` that:
   - opens `model-husky.blend`, applies the mirror, deletes old vertex groups, scales to a real female GSD (withers ~0.60 m,
     nose to tail base ~1.0 m), reshapes toward a GSD (ears ×1.3 and taller, longer muzzle, sloped topline / lower croup,
     bushier tail hanging low), subdivides once (Catmull-Clark, ~4.7k quads);
   - replaces the flat eye faces with proper eyeballs (sphere + iris/pupil, weight 1 to `head`), a wet nose, a mouth interior +
     tongue for panting if the jaw can open;
   - imports the fox `Armature` from `rig-variations/fox-dog.blend`, fits it by **translating bones and scaling them along their
     own axis only** (so rest orientations stay the fox's and the clips' rotation tracks transfer 1:1), parents with automatic
     weights;
   - Smart-UV-unwraps and bakes a procedural German Shepherd coat (black saddle + tan legs/chest + black muzzle mask + dark ears +
     tan brows, fur-clump noise) to a 1024² albedo, plus a fur-length/comb map;
   - exports one GLB (meshopt + quantised via gltf-transform in node) to `public/zoneone/assets/maya/maya.glb`, with the core clips
     (sleep, idle, walk, trot, sit) under ~1 MB for before WAKE UP and the rest lazy-loaded after `game:start`.
2. **Runtime look** (`js/features/maya/`): base skin + ~6 alpha-tested fur shells in ONE draw (shell index attribute; strand noise
   sampled in bind-pose object space so it sticks to the skin; root darkening; Kajiya-Kay anisotropic highlight along the comb
   direction + soft sheen), only the base casts shadows; wet glossy eyes and nose; spring-damper secondary motion on ears and tail;
   two-bone foot IK against the colliders (stairs). Budget: ≤ 6 draw calls, ≤ 40k triangles.
3. **Behaviour** (`js/features/maya.js`): starts asleep by the mattress, wakes when the player does, follows (direct steering with
   line of sight, else A* on a 2.5D heightfield grid built from the colliders with the player's 0.34 m step rule, else the player's
   breadcrumb trail), sit/stay on a key + pad button, pet on 1 or D-pad down, growl + point on `threat:near`, sniff/indicate on `stash:near`,
   `maya:distract` (go to a position, bark), `maya:blocked` (stops and whines at checkpoints), synthesised bark / whine / pant /
   growl, reset on `run:started`, `ctx.run.persist('maya', …)` if present. Pure logic (state machine, grid A*) in a module with no
   three / DOM import so `scripts/zoneone/tests/maya.mjs` can test it in node; `checks/maya.cjs` for the browser.
4. Shots (3-6 HUD-free 1920×1080 in `docs/zoneone/shots/maya/`), frame cost with `?perf=1`, smoke ALL PASS, push.

## 4. Helper scripts committed (`scripts/zoneone/maya/`)
Run them with the `bpy` venv above (`env/bin/python <script> -- <file.blend> [out]`):
- `inspect_blend.py -- file.blend`: objects, mesh stats, armatures, images, actions, materials.
- `inspect_materials.py -- file.blend`: per-material face counts, colours and bounds of the first mesh, vertex group names.
- `preview.py -- file.blend outprefix`: three Cycles CPU previews (side, three-quarter, front).
- `glbinfo.py file.glb …` (plain python3): nodes (with `-v` or a single file) and every animation's channels per path.

See the [combined demo review](demo-review.md) for measured frame times and test conditions.

## Roof and vehicle handoff

The opening interaction stages a lift and places Maya on the roof before the player climbs. The return uses the reverse handoff. The poses share a timed path, so fingers can still slide relative to the coat. The roof patrol now circles the eastern half to clear the landing. The driving system hides Maya during travel and places her beside the player at exit. These changes use the existing rig and original code.
