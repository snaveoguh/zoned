// ZONE ONE · engine demo: the flat.
//
// main.js is the composition root: renderer, level, player, post, the light bake, the frame loop. It builds
// ONE `ctx` object and hands it to every registered system (js/systems.js; the list is js/features.js).
// Game features do not live here. To add one: a file in js/features/ and one line in js/features.js.
// CONTRACT.md is the reference for ctx, the system shape and the rules.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { makeMaterials, setAnisotropy, GI, texturePromises, patchMaterial } from './materials.js';
import { Builder, buildFlat, FLOOR_Y, CEIL, FLAT, MATTRESS } from './build.js';
import { buildProps, buildDecals, buildGlass, buildSinkWater, Drips, FLAT_BOX } from './props.js';
import { buildExterior, Drones } from './exterior.js';
import { ProbeGI, prepareSky } from './gi.js';
import { Post } from './post.js';
import { Player } from './player.js';
import { Sound } from './audio.js';
import { LAYERS, makeEvents, makeSave, makeHud, makeReach, makeControls, makeRun } from './ctx.js';
import { initSystems, updateSystems, keySystems, interactSystems, promptSystems, disposeSystems, getSystem, isLive, systemStats, setTiming } from './systems.js';
import './features.js';   // every feature registers its system(s) on import

const Q = new URLSearchParams(location.search);
const audibleSteps = Q.get('footsteps') === '1';
const FAST = Q.get('gi') === 'fast';
const LOW = Q.get('q') === 'low';
const $ = (id) => document.getElementById(id);
// the loader's status line (the loader is gone once you're in: a re-bake then reports nowhere)
const status = (t, p) => { const el = $('lstat'); if (!el) return; el.textContent = t; if (p != null) $('lbar').style.width = (p * 100).toFixed(1) + '%'; };

// ---------------------------------------------------------------- what systems share (js/ctx.js)
const events = makeEvents();
const save = makeSave('zoneone-save-v1', Q.get('save') !== '0');
const hud = makeHud();
// Game state every system can read. A key has ONE owner (the only writer): CONTRACT.md "State" and "Shared
// state and events" list them. Every key is seeded here with a neutral value, so a reader gets something
// sane while the owning feature is switched off or not merged yet. An owner may assign its whole object in
// init (state.body = { ... }): read through ctx.state each time, never keep hold of a sub-object.
const state = {
  started: false, awake: false,                 // main: WAKE UP pressed · the wake-up is over
  zone: 5,                                      // world: the ring you are in, 5 (outermost) … 1
  thirst: 0.2,                                  // thirst: 0 parched … 1 fine
  money: 0,                                     // economy: whole pounds
  heat: 0,                                      // stealth: 0 … 1, how hard the Programme is looking for you
  world: { area: '', indoors: true, place: '', ready: false },
  body: { stance: 'stand', stamina: 1, depth: 0, sprinting: false },
  fight: { health: 100, maxHealth: 100, alive: true, weapon: null, aiming: false, mag: 0, reserve: 0 },
  npc: { alert: { estate: 0, market: 0, causeway: 0, gate: 0, zone4: 0 }, seen: 0, hostiles: 0 },
  stealth: { visibility: 1, noise: 0, outfit: 'civ_parent', level: 0, hidden: false, trespass: false, armedVisible: false, described: false },
  economy: { weight: 0, capacity: 18, rep: { crew: 0, warden: 0, underflood: 0 } },
  gate: { status: 'open', toll: 0, bribe: 0, crossed: false, method: null },
  missions: { active: null, stage: '', objective: '' },
  hud: { paused: false, screen: null },         // paused: game time stands still (the frame loop below)
  input: { device: 'kbm' },
  atmosphere: { haze: { here: 0, exposure: 0, level: 0, spraying: false, eta: -1 }, weather: { rain: 0, wind: 0, wet: 0, fog: 0 }, underwater: false },
  city: { slot: 'golden', ready: false },
  pipeline: { tier: LOW ? 'low' : 'high', scale: 1, fps: 60 },
};
setTiming(Q.get('perf') === '1');

// ---------------------------------------------------------------- renderer
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, Q.get('dpr') ? +Q.get('dpr') : LOW ? 1 : 1.5));
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;  // the final pass writes sRGB itself
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
setAnisotropy(Math.min(16, renderer.capabilities.getMaxAnisotropy()));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.04, 9000);
camera.layers.enable(LAYERS.DYNAMIC); camera.layers.enable(LAYERS.EXTERIOR);
const O = new THREE.Vector3(0, FLOOR_Y, 0);

// ---------------------------------------------------------------- level
const mats = makeMaterials();
const B = new Builder(mats, O);
buildFlat(B);
buildProps(B);
// the roof: parapet, the lift motor room, a water tank on legs
B.box(-0.3, CEIL + 0.3, -0.3, FLAT.x1 + 0.3, CEIL + 1.25, 0, 'facade', { collide: false });
B.box(-0.3, CEIL + 0.3, FLAT.z1, FLAT.x1 + 0.3, CEIL + 1.25, FLAT.z1 + 0.3, 'facade', { collide: false });
// Leave the west service bridge landing open. Match parkour's collider.
for (const [a,b] of [[0,5.8],[8.4,FLAT.z1]])
  B.box(-0.3, CEIL + 0.3, a, 0, CEIL + 1.25, b, 'facade', { collide: false });
B.box(FLAT.x1, CEIL + 0.3, 0, FLAT.x1 + 0.3, CEIL + 1.25, FLAT.z1, 'facade', { collide: false });
B.box(3.4, CEIL + 0.3, -3.6, 6.7, CEIL + 3.4, 0.6, 'facade', { collide: false });
B.box(7.5, CEIL + 1.6, 1.0, 10.0, CEIL + 3.2, 2.6, 'rust', { collide: false });
const flatMeshes = B.build(scene);
B.seal();   // the level is built. Its collider list stays live (B.addCollider / removeCollider); features build with B.fork()
const decals = buildDecals(scene, O);
const glass = buildGlass(scene, O);
const sinkWater = buildSinkWater(scene, O);
const drips = new Drips(scene, O);

const box = FLAT_BOX(O);
GI.giBoxMin.value.copy(box.min); GI.giBoxMax.value.copy(box.max);
GI.envBoxMin.value.set(O.x - 0.02, O.y - 0.02, O.z - 0.02);
GI.envBoxMax.value.set(O.x + FLAT.x1 + 0.02, O.y + CEIL + 0.02, O.z + FLAT.z1 + 0.02);
GI.envPos.value.set(O.x + 3.0, O.y + 1.3, O.z + 5.6);

// ---------------------------------------------------------------- player
const player = new Player(scene, camera, B);
// where every run begins: lying on the mattress, looking up through the hole in the roof
function toMattress() {
  player.pos.set(O.x + MATTRESS.x + 0.2, O.y, O.z + MATTRESS.z - 0.95);
  player.vel.set(0, 0, 0);
  player.yaw = Math.PI / 2; player.pitch = 0.95;
  player.mode = 'fp';
}
toMattress();
const controls = makeControls(player);
// the run in progress (ONE SHOT: one life, no saves). js/features/run.js drives it; CONTRACT.md "Run".
const run = makeRun({ events, save, state });

const sound = new Sound();
const post = new Post(renderer, { samples: LOW ? 0 : 4 });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  const v = renderer.getDrawingBufferSize(new THREE.Vector2());
  post.setSize(v.x, v.y);
  events.emit('resize', v.x, v.y);
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- sky + sun
let sun, drones, ext, sunCam, sunRT;   // (the sky and the probe grid are ctx.sky / ctx.gi: whoever owns them may replace them)
const sunInfo = { depthTex: null, vp: new THREE.Matrix4(), dir: new THREE.Vector3(), fogCol: new THREE.Vector3(), ambCol: new THREE.Vector3() };
const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
// the light shafts' own depth map, from the sun (static level geometry only: layer 0)
function renderSunDepth() {
  scene.overrideMaterial = depthOnly; renderer.setRenderTarget(sunRT); renderer.render(scene, sunCam);
  renderer.setRenderTarget(null); scene.overrideMaterial = null;
}

// ---------------------------------------------------------------- ctx
// The ONE object every system gets. ADDITIVE ONLY: add fields, never rename or remove one (CONTRACT.md).
const ctx = {
  THREE, renderer, scene, camera, canvas, player, post, GI, sunInfo, mats, builder: B, sound,
  hud, state, events, save, controls, run,
  layers: LAYERS, O, quality: { fast: FAST, low: LOW }, params: Q,
  level: { meshes: flatMeshes, decals, glass, sinkWater, drips },
  systems: { get: getSystem, live: isLive, stats: systemStats },
  patchMaterial: lit, rebake, inReach: makeReach(THREE, player, camera),
  time: 0,   // seconds of game time: the `time` update() gets, for the hooks that don't get it
  // set in boot(), before any system's init():
  sun: null, sky: null, gi: null, env: { sky: null, flat: null }, exterior: null, drones: null,
};
// patchMaterial + the right reflections: the flat's own box-projected probe, or the open sky
function lit(mat, opts = {}) {
  patchMaterial(mat, opts);
  mat.envMap = (opts.boxProj && ctx.env.flat) || ctx.env.sky;
  return mat;
}

async function boot() {
  status('loading the sky', 0.02);
  const hdr = await new HDRLoader().setDataType(THREE.FloatType).loadAsync('./hdri/sky.hdr');
  status('finding the sun', 0.08);
  await new Promise((r) => setTimeout(r, 0));
  const sky = ctx.sky = prepareSky(hdr, new THREE.Vector3(-0.94, 0, 0.342));
  GI.giSky.value.forEach((v, i) => v.copy(sky.sh[i]));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyPM = pmrem.fromEquirectangular(sky.env).texture;
  scene.background = sky.background;

  // the sun: one directional light, its strength measured from the HDRI's sun disc
  const intensity = THREE.MathUtils.clamp(sky.sunIrr, sky.skyIrr * 6, sky.skyIrr * 14);
  sun = new THREE.DirectionalLight(sky.sunColor, intensity);
  const centre = new THREE.Vector3(O.x + 6.5, O.y + 1.2, O.z + 3);
  sun.position.copy(centre).addScaledVector(sky.sunDir, 45); sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(LOW ? 2048 : 4096, LOW ? 2048 : 4096);
  const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 110;
  sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.025; sun.shadow.radius = 2;
  sc.layers.enable(1);
  scene.add(sun, sun.target);

  // volumetrics get their own depth map from the sun (static level geometry only)
  sunCam = new THREE.OrthographicCamera(-12, 12, 12, -12, 1, 110);
  sunCam.position.copy(sun.position); sunCam.lookAt(centre); sunCam.updateMatrixWorld(); sunCam.updateProjectionMatrix();
  sunRT = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048) });
  sunInfo.depthTex = sunRT.depthTexture;
  sunInfo.vp.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
  sunInfo.dir.copy(sky.sunDir);
  sunInfo.fogCol.set(sky.sunColor.r, sky.sunColor.g, sky.sunColor.b).multiplyScalar(intensity);
  const skyAvg = sky.sh[0].clone().multiplyScalar(0.282095);
  sunInfo.ambCol.copy(skyAvg).multiplyScalar(0.06);
  drones = new Drones(scene);
  drones.mat.uniforms.sunDir.value.copy(sky.sunDir);
  ext = buildExterior(scene, mats, skyPM);
  ctx.sun = sun; ctx.env.sky = skyPM; ctx.drones = drones; ctx.exterior = ext;

  // every patched material starts on the sky's reflections (so programs link once)
  scene.traverse((o) => { if (o.material && o.material.userData?.local) { o.material.envMap = skyPM; o.material.needsUpdate = true; } });

  status('loading photo-scanned materials', 0.12);
  await Promise.all(texturePromises());
  renderSunDepth();

  status('compiling shaders', 0.15);
  await renderer.compileAsync(scene, camera);

  // ---- bake the light
  ctx.gi = new ProbeGI(renderer, scene, {
    min: new THREE.Vector3(O.x + 0.3, O.y + 0.35, O.z - 3.1),
    max: new THREE.Vector3(O.x + FLAT.x1 - 0.3, O.y + CEIL - 0.3, O.z + FLAT.z1 - 0.3),
    spacing: FAST ? new THREE.Vector3(2.2, 1.7, 2.2) : new THREE.Vector3(0.95, 0.85, 0.95),
    cubeSize: FAST ? 10 : 20, colliders: B.colliders,
  });
  await runBake(FAST ? 1 : 3);

  // ---- the features. Every system's init(ctx) runs HERE: after the first GI bake, before WAKE UP shows.
  // So what a system adds is lit by the baked probes but is not IN the bake (ctx.rebake() asks for another).
  status('starting systems', 1);
  await initSystems(ctx);
  // The systems can be live while their art is still streaming. Do not
  // offer either start button until the dressed character is in the scene.
  if (state.worker && !state.worker.ready) {
    status('loading character', 1);
    await state.worker.loading;
    if (!state.worker.ready) {
      status('Character unavailable. Check your connection and retry.');
      const retry = $('start');
      retry.textContent = 'RETRY';
      retry.onclick = () => location.reload();
      retry.style.opacity = 1;
      return;
    }
  }
  while (baking || bakeQueued) await (baking ? baking.promise : bakeQueued.promise);   // re-bakes the systems asked for
  status('the room is lit', 1);
  $('start').style.opacity = 1;
  ready = true;
  events.emit('game:ready');                      // the title's buttons may show (js/features/run.js adds RESUME RUN)
}

let baking = null;
function runBake(bounces) {
  const promise = new Promise((resolve) => {
    scene.background = ctx.sky.env;             // sun stripped out: the light owns the sun
    const it = ctx.gi.bake(bounces, FAST ? 40 : 10, (b) => status(`bounce ${b + 1} of ${bounces}`));
    baking = { it, resolve, t0: performance.now() };
  });
  baking.promise = promise;
  return promise;
}
// The flat's reflection map: ONE generator and ONE target for every bake. A re-bake draws into the same
// texture, so ctx.env.flat stays the same object (a material that isn't in the scene just now keeps a live
// map) and a re-bake leaves nothing behind on the GPU.
let flatGen = null, flatRT = null;
function finishBake() {
  scene.background = ctx.sky.background;
  // a reflection probe for the flat, captured with the GI on (box-projected in the materials)
  const crt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cc = new THREE.CubeCamera(0.05, 3000, crt); cc.layers.enable(2);
  cc.children.forEach((c) => c.layers.enable(2));
  cc.position.copy(GI.envPos.value);
  scene.add(cc); cc.update(renderer, scene); scene.remove(cc);
  flatGen ||= new THREE.PMREMGenerator(renderer);
  flatRT = flatGen.fromCubemap(crt.texture, flatRT);
  crt.dispose();
  const pm = flatRT.texture;
  scene.traverse((o) => { const m = o.material; if (m?.userData?.local?.envBoxOn?.value && m.envMap !== pm) { m.envMap = pm; m.needsUpdate = true; } });
  ctx.env.flat = pm;
  console.log('[zone one] GI baked:', ctx.gi.count, 'probes,', ((performance.now() - baking.t0) / 1000).toFixed(1), 's');
  baking.resolve(); baking = null;
  events.emit('gi:baked');
  pumpBake();
}
// ctx.rebake(): bake the light again (new static geometry on layer 0 then bounces light, shows in the
// reflections and blocks the sun shafts). Calls made close together share one bake; the promise resolves
// when a bake that started after the call has finished.
let bakeQueued = null;
function rebake() {
  if (!bakeQueued) {
    let resolve; const promise = new Promise((r) => (resolve = r));
    bakeQueued = { promise, resolve };
    setTimeout(pumpBake, 0);
  }
  return bakeQueued.promise;
}
function pumpBake() {
  if (!bakeQueued || baking || !ctx.gi) return;     // a bake in progress calls this again when it ends
  const q = bakeQueued; bakeQueued = null;
  renderSunDepth();
  runBake(FAST ? 1 : 3).then(q.resolve);
}

// ---------------------------------------------------------------- input
let ready = false, started = false, wake = -1;
// The title's buttons: NEW RUN (#start) or RESUME RUN (resume = true: no wake-up, js/features/run.js puts you
// back where you were). Either way state.started, then 'game:start'.
function begin(resume = false) {
  if (!ready || started) return;
  started = true; wake = resume || Q.get('wake') === '0' ? 99 : 0; sound.start(); $('fade').style.opacity = 0;
  $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 1500);
  canvas.requestPointerLock?.();
  run._mode = resume ? 'resume' : 'new';
  state.started = true; events.emit('game:start');
}
$('start').onclick = () => begin(false);
// A new run after the last one ended (js/features/run.js, behind its end card): back on the mattress, every
// lock dropped, asleep, and the wake-up from the start ('player:awake' again at its end).
function wakeAgain(skip = Q.get('wake') === '0') {
  toMattress();
  player.torchOn = false; player.keys.KeyC = false; $('mode').textContent = 'BODYCAM';
  controls._reset(); controls._sleep(); state.awake = false;
  hud.setPrompt(null);
  post.final.u.fade.value = 1;
  wake = skip ? 99 : 0;
}
// put the player somewhere (a resume): flat-local metres
function place(p) {
  if (!p) return;
  player.pos.set(O.x + p.x, O.y + p.y, O.z + p.z); player.vel.set(0, 0, 0);
  player.yaw = +p.yaw || 0; player.pitch = +p.pitch || 0;
  if (p.mode === 'tp' || p.mode === 'fp') { player.mode = p.mode; $('mode').textContent = p.mode === 'fp' ? 'BODYCAM' : 'THIRD PERSON'; }
  player.torchOn = !!p.torch;
}
run._main = { start: begin, wake: wakeAgain, place };
canvas.addEventListener('click', () => { if (started && wake < 0) canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { player.locked = document.pointerLockElement === canvas; });
function toggleView() { player.mode = player.mode === 'fp' ? 'tp' : 'fp'; $('mode').textContent = player.mode === 'fp' ? 'BODYCAM' : 'THIRD PERSON'; }
// E / gamepad A: the first system whose onInteract() takes it
function interact() { interactSystems(ctx); }
function frameView(direction) {
  if (!player.enabled || state.hud?.paused || player.vehicle) return;
  if (player.mode === 'fp') toggleView();
  player.setViewPreset((player.viewPreset + direction + 3) % 3);
  hud.toast(['Shoulder', 'Wide chase', 'High drone'][player.viewPreset] + ' · [ ] camera · V bodycam', 1800);
}
addEventListener('keydown', (e) => {
  if (!started) return;
  if (keySystems(ctx, e)) return;               // a system's onKey() took it
  if (e.code === 'KeyV' && !e.repeat) toggleView();
  if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.code === 'BracketLeft') frameView(-1);
    if (e.code === 'BracketRight') frameView(1);
  }
  if (e.code === 'KeyF') player.torchOn = !player.torchOn;
  if (e.code === 'KeyH') hud.setVisible(!hud.visible);
  if (e.code === 'KeyG' && !baking && ctx.gi) { runBake(3).then(() => hud.toast('LIGHT RE-BAKED')); }
  if (e.code === 'KeyE') interact();
});

// gamepad (controller-first, for TVs). A use · Y view · X torch · B crouch · RT / L3 run. To the systems a
// button is a key named 'Pad<index>': a press goes to their onKey() first, and player.keys.Pad<index> is
// true while it is held.
let padPrev = [];
const PAD = Array.from({ length: 32 }, (_, i) => 'Pad' + i);
const padKey = { code: '', key: '', pad: true, repeat: false, preventDefault() {} };
function readPad() {
  const g = navigator.getGamepads?.()[0];
  if (!g) { if (padPrev.length) { for (let i = 0; i < padPrev.length; i++) player.keys[PAD[i]] = false; padPrev = []; } return null; }
  const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v);
  const btn = (i) => g.buttons[i]?.pressed;
  for (let i = 0; i < g.buttons.length && i < PAD.length; i++) {
    const down = g.buttons[i].pressed;
    player.keys[PAD[i]] = down;
    if (!down || padPrev[i] || !started) continue;   // a press, after WAKE UP (like the keyboard)
    padKey.code = padKey.key = PAD[i];
    if (keySystems(ctx, padKey)) continue;
    if (i === 0) interact(); else if (i === 3) toggleView(); else if (i === 2) player.torchOn = !player.torchOn;
  }
  padPrev = g.buttons.map((b) => b.pressed);
  return { mx: dz(g.axes[0]), mz: -dz(g.axes[1]), lx: dz(g.axes[2]), ly: dz(g.axes[3]), run: btn(7) || btn(10), crouch: btn(1), jump: false };
}

// ---------------------------------------------------------------- loop
let last = performance.now(), time = 0, fpsT = 0, fpsN = 0, stepPhase = 0;
const clock0 = new Date('2140-10-14T17:42:09Z');
function frame(now) {
  requestAnimationFrame(frame);
  // Game time: at most 0.05 s a frame, and it stands still while the game is paused (state.hud.paused, which
  // the `hud` feature writes). Then dt is 0 and `time` doesn't move, so everything scaled by dt stops by itself.
  const paused = state.hud?.paused === true;
  // Only a connected strike earns a short impact beat. Keep the input
  // clock and camera responsive, and ease back out before the next strike.
  const combo = state.route?.combo;
  let impact = 1;
  if (combo?.hit && combo.beat && !player.reducePan) {
    const centre = combo.beat === 1 ? .32 : .51;
    const u = Math.min(1, Math.abs(combo.phase - centre) / .21);
    impact -= (combo.beat === 3 ? .59 : .38) * (1 - u * u * (3 - 2 * u));
  }
  const dt = paused ? 0 : Math.min(0.05, (now - last) / 1000) * Math.min(impact, state.parkour?.timeScale ?? 1);
  last = now; time += dt;
  if (baking) {
    const t0 = performance.now();
    while (performance.now() - t0 < 40) {
      const r = baking.it.next();
      if (r.done || r.value === 1) { finishBake(); break; }
      status(`baking light · ${(r.value * 100).toFixed(0)}%`, 0.15 + r.value * 0.85);
    }
    if (!started) return;
  }
  if (!ready) return;
  GI.uTime.value = time;

  // waking: you come to on the mattress, look up through the hole in the roof, sit up, stand
  if (started && wake >= 0) {
    wake += dt;
    const k = Math.min(1, wake / 6.0), e = k * k * (3 - 2 * k);
    player.keys.KeyC = k < 0.6;
    player.pitch = THREE.MathUtils.lerp(1.15, -0.05, e);
    player.yaw = THREE.MathUtils.lerp(Math.PI * 0.75, Math.PI / 2 + 0.12, e);
    post.final.u.fade.value = Math.max(0, 1 - wake / 2.5) ** 1.5;
    if (wake > 6 && wake < 50) wake = 7;
    if (wake > 6) { wake = -1; controls._wake(); player.keys.KeyC = false; state.awake = true; events.emit('player:awake'); }
  }
  const pad = readPad();
  player.update(dt, pad);                        // (with dt 0 it only puts the camera back where it was)
  if (!paused) {                                 // drones lay Haze every call, whatever dt is
    drips.update(dt, time);
    drones && drones.update(dt, time);
    if (ext) ext.nrm.offset.set(time * 0.004, time * 0.0025);
  }

  // footsteps
  if (!player.skate && player.grounded && player.speed > 0.4) {
    const ph = Math.floor(player.stride * 1.2 / Math.PI);
    if (ph !== stepPhase) {
      stepPhase = ph; const p = player.pos;
      const wet = (p.x < O.x + 4.2 && p.z < O.z + 3.4) || (p.x > O.x + 6 && p.x < O.x + 9 && p.z < O.z + 3.4);
      if (audibleSteps && !player.bicycle && !player.vehicle) sound.step(wet);
      events.emit('player:step', wet);
    }
  }

  // the features (js/features.js): the player and the camera are placed, the frame isn't drawn yet
  ctx.time = time;
  updateSystems(ctx, dt, time);
  hud._poll(promptSystems(ctx));

  // wind gets louder by the broken windows
  const p = player.pos;
  sound.update(Math.max(0, 1 - Math.min(Math.abs(p.x - O.x), Math.abs(p.z - O.z - FLAT.z1)) / 4));

  post.render(scene, camera, sunInfo, dt, time);

  // HUD
  const ts = new Date(clock0.getTime() + (state.city.slot === 'night' ? 18000000 : 0) + time * 1000);
  $('ts').textContent = ts.toISOString().replace('T', ' ').slice(0, 19) + ' +0000';
  fpsT += dt; fpsN++;
  if (fpsT > 0.5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsT = 0; fpsN = 0; }
}
drips.onHit = (pt) => sound.drip(pt.distanceTo(camera.position));
// 'page:hide' first (the run's snapshot is taken then, while every system still exists), then dispose
addEventListener('pagehide', (e) => { events.emit('page:hide', e.persisted); if (!e.persisted) disposeSystems(); });
requestAnimationFrame(frame);
boot().catch((e) => { console.error(e); status('error: ' + e.message); });

// for the console and headless tests: __z1.ctx is what systems get, __z1.systems() says who is up
window.__z1 = { scene, camera, player, renderer, post, GI, get gi() { return ctx.gi; }, sunInfo, ctx, systems: systemStats, setView(x, y, z, yaw, pitch) { player.pos.set(O.x + x, O.y + y, O.z + z); player.yaw = yaw; player.pitch = pitch; } };
