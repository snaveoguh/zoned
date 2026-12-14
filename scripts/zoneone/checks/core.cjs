// core: the contract itself, on a running game (run by ../smoke.cjs like every check file).
//   ctx keeps every field of CONTRACT.md · ctx.state is seeded with the shared state · a system added through
//   the registry really gets init / update / keys / E / the prompt / dispose · a collider added at run time
//   really stops the player and taking it out lets them through · V, controls, reach and pause work.
// Nobody's feature owns this file. If it fails on your branch, you changed something other features rely on.
const CTX = ['THREE', 'renderer', 'scene', 'camera', 'canvas', 'player', 'post', 'GI', 'sunInfo', 'mats', 'builder', 'sound',
  'hud', 'state', 'events', 'save', 'controls', 'layers', 'O', 'quality', 'params', 'level', 'systems',
  'patchMaterial', 'rebake', 'inReach', 'time', 'sun', 'sky', 'gi', 'env', 'exterior', 'drones'];

// the seeded shape of ctx.state (CONTRACT.md "State" and "Shared state and events"). Values move on; the keys and types stay.
const STATE = {
  started: 'boolean', awake: 'boolean', zone: 'number', thirst: 'number', money: 'number', heat: 'number',
  world: { area: 'string', indoors: 'boolean', place: 'string', ready: 'boolean' },
  body: { stance: 'string', stamina: 'number', depth: 'number', sprinting: 'boolean' },
  fight: { health: 'number', maxHealth: 'number', alive: 'boolean', weapon: 'string|null', aiming: 'boolean', mag: 'number', reserve: 'number' },
  npc: { alert: { estate: 'number', market: 'number', causeway: 'number', gate: 'number', zone4: 'number' }, seen: 'number', hostiles: 'number' },
  stealth: { visibility: 'number', noise: 'number', outfit: 'string', level: 'number', hidden: 'boolean', trespass: 'boolean', armedVisible: 'boolean', described: 'boolean' },
  economy: { weight: 'number', capacity: 'number', rep: { crew: 'number', warden: 'number', underflood: 'number' } },
  gate: { status: 'string', toll: 'number', bribe: 'number', crossed: 'boolean', method: 'string|null' },
  missions: { active: 'string|null', stage: 'string', objective: 'string' },
  hud: { paused: 'boolean', screen: 'string|null' },
  input: { device: 'string' },
  atmosphere: { haze: { here: 'number', exposure: 'number', level: 'number', spraying: 'boolean', eta: 'number' }, weather: { rain: 'number', wind: 'number', wet: 'number', fog: 'number' }, underwater: 'boolean' },
  city: { slot: 'string', ready: 'boolean' },
  pipeline: { tier: 'string', scale: 'number', fps: 'number' },
};
const shapeErrors = (want, got, path, out = []) => {
  for (const [k, t] of Object.entries(want)) {
    const v = got == null ? undefined : got[k], at = path + k;
    if (typeof t === 'object') { if (v == null || typeof v !== 'object') out.push(at + ' is missing'); else shapeErrors(t, v, at + '.', out); }
    else if (!t.split('|').includes(v === null ? 'null' : typeof v)) out.push(`${at} is ${v === null ? 'null' : typeof v}, not ${t}`);
  }
  return out;
};

module.exports = async ({ page, frames, expect }) => {
  // ---- ctx and state
  const c = await page.evaluate(() => {
    const ctx = window.__z1.ctx;
    return { keys: Object.keys(ctx), empty: Object.keys(ctx).filter((k) => ctx[k] == null), envSky: !!ctx.env.sky, envFlat: !!ctx.env.flat, state: JSON.parse(JSON.stringify(ctx.state)) };
  });
  const gone = CTX.filter((k) => !c.keys.includes(k));
  expect(gone.length === 0, `ctx still has every field of the contract (missing: ${gone.join(', ')})`);
  expect(c.empty.length === 0 && c.envSky && c.envFlat, `every ctx field is set before init (empty: ${c.empty.join(', ')})`);
  const bad = shapeErrors(STATE, c.state, 'state.');
  expect(bad.length === 0, `ctx.state is seeded with the shared state (${bad.slice(0, 6).join('; ')})`);
  expect(c.state.started === true && c.state.awake === true, 'state.started and state.awake are true once you are in');

  // ---- a system added through the registry runs
  const reg = await page.evaluate(async () => {
    const S = await import(new URL('js/systems.js', document.baseURI).href);     // the game's own module instance
    const ctx = window.__z1.ctx;
    const log = window.__coreCheck = { init: 0, update: 0, prompt: 0, interact: 0, dispose: 0, keys: [], dt: -1, sameCtx: false, sameThis: false, time: false, S };
    const sys = {
      id: 'zz-core-check', api: { answer: 42 },
      init(x) { log.init++; log.sameCtx = x === ctx; log.sameThis = this === sys; },
      update(x, dt, time) { log.update++; log.dt = dt; log.time = time === x.time; },
      onKey(x, e) { log.keys.push(e.code); return e.code === 'KeyM'; },
      onInteract() { log.interact++; return false; },
      prompt() { log.prompt++; return null; },
      dispose() { log.dispose++; },
    };
    S.registerSystem(sys);
    return { live: ctx.systems.live('zz-core-check'), api: ctx.systems.get('zz-core-check')?.api?.answer, init: log.init, sameCtx: log.sameCtx, sameThis: log.sameThis };
  });
  expect(reg.init === 1 && reg.live && reg.sameCtx && reg.sameThis, 'a system registered after boot gets init(ctx) at once and is live');
  expect(reg.api === 42, 'ctx.systems.get(id).api is what the system exposes');
  await frames(3);
  const run = await page.evaluate(() => { const l = window.__coreCheck; return { update: l.update, prompt: l.prompt, dt: l.dt, time: l.time }; });
  expect(run.update >= 2 && run.prompt >= 2, `update() and prompt() run every frame (${run.update} / ${run.prompt} in 3 frames)`);
  expect(run.dt > 0 && run.dt <= 0.05 && run.time, 'update gets dt in (0, 0.05] and the same time as ctx.time');
  await page.keyboard.press('KeyM'); await page.keyboard.press('KeyE'); await frames(1);
  const key = await page.evaluate(() => ({ keys: window.__coreCheck.keys, interact: window.__coreCheck.interact }));
  expect(key.keys.includes('KeyM') && key.keys.includes('KeyE'), 'onKey() sees every keydown (got ' + key.keys.join(' ') + ')');
  expect(key.interact === 1, 'E reaches onInteract() once');

  // ---- V: first / third person
  const mode = () => page.evaluate(() => window.__z1.player.mode + ' ' + document.getElementById('mode').textContent);
  await page.keyboard.press('KeyV'); await frames(1);
  expect((await mode()) === 'tp THIRD PERSON', 'V goes to third person');
  await page.keyboard.press('KeyV'); await frames(1);
  expect((await mode()) === 'fp BODYCAM', 'V comes back to the bodycam');

  // ---- pause: game time stands still, systems still get update() with dt 0
  const p0 = await page.evaluate(() => { const z = window.__z1; z.ctx.state.hud.paused = true; return { time: z.ctx.time, n: window.__coreCheck.update }; });
  await frames(4);
  const p1 = await page.evaluate(() => { const z = window.__z1, r = { time: z.ctx.time, n: window.__coreCheck.update, dt: window.__coreCheck.dt }; z.ctx.state.hud.paused = false; return r; });
  expect(p1.time === p0.time && p1.dt === 0 && p1.n > p0.n, `while state.hud.paused, ctx.time stands still and update() gets dt 0 (${p0.time} -> ${p1.time}, dt ${p1.dt})`);
  await frames(3);
  expect((await page.evaluate(() => window.__z1.ctx.time)) > p1.time, 'game time runs again after the pause');

  // ---- dispose through the registry
  const gone2 = await page.evaluate(() => { const l = window.__coreCheck; const ok = l.S.removeSystem('zz-core-check'); return { ok, dispose: l.dispose, n: l.update, still: window.__z1.ctx.systems.get('zz-core-check') }; });
  await frames(2);
  const after = await page.evaluate(() => window.__coreCheck.update);
  expect(gone2.ok && gone2.dispose === 1 && gone2.still === null && after === gone2.n, 'removeSystem() calls dispose() and the system stops being updated');

  // ---- colliders at run time, controls, reach (walked without drawing: 2 s of game time in one go)
  const col = await page.evaluate(() => {
    const z = window.__z1, { ctx, player: p } = z, { O, builder, THREE } = ctx;
    const walk = () => {                      // from the living room, east along z = 6 (nothing in the way until the wall at x = 6)
      z.setView(2.0, 0, 6.0, -Math.PI / 2, 0); p.vel.set(0, 0, 0); p.keys.KeyW = true;
      for (let i = 0; i < 40; i++) p.update(0.05, null);
      p.keys.KeyW = false; p.vel.set(0, 0, 0);
      return +(p.pos.x - O.x).toFixed(3);
    };
    const n0 = builder.colliders.length;
    const free = walk();
    const box = builder.addColliderLocal(3.5, 0, 5.0, 3.7, 2.0, 7.0);
    const world = box.min.x === O.x + 3.5 && box.min.y === O.y && box.max.z === O.z + 7.0 && builder.colliders.includes(box);
    const blocked = walk();
    const ray = builder.rayDist(new THREE.Vector3(O.x + 2, O.y + 1, O.z + 6), new THREE.Vector3(1, 0, 0), 10);
    const removed = builder.removeCollider(box), again = builder.removeCollider(box);
    const unblocked = walk();
    // a fork: its box collides too, and dispose() takes its mesh and its collider back out
    const F = builder.fork(), fb = F.box(3.5, 0, 5.0, 3.7, 2.0, 7.0, 'card'), meshes = F.build(ctx.scene);
    const forked = walk(); F.dispose();
    const disposed = walk();
    let sealed = false; try { builder.box(0, 0, 0, 1, 1, 1, 'card'); } catch { sealed = true; }
    // controls: a named lock stops the player
    ctx.controls.lock('core-check'); const locked = p.enabled === false && walk() < 2.05; ctx.controls.unlock('core-check');
    // reach: within arm's length and looked at, on this storey only
    z.setView(2.0, 0, 6.0, -Math.PI / 2, 0); p.update(0, null);
    const pt = new THREE.Vector3(O.x + 2.8, O.y + 1.0, O.z + 6.0);
    const near = ctx.inReach(pt); pt.y -= 3; const below = ctx.inReach(pt); pt.y += 6; const above = ctx.inReach(pt);
    pt.set(O.x + 1.2, O.y + 1.0, O.z + 6.0); const behind = ctx.inReach(pt);
    z.setView(2.2, 0, 6.6, 2.3, -0.12); p.update(0, null);
    return { n0, n1: builder.colliders.length, free, world, blocked, ray: +ray.toFixed(3), removed, again, unblocked, fb: !!fb, forked, disposed, sealed, mesh: meshes.length === 1 && meshes[0].parent === null, enabled: p.enabled, locked, near, below, above, behind };
  });
  expect(col.free > 4.6, `the way east along the living room is clear (walked to x ${col.free})`);
  expect(col.world, 'addColliderLocal() returns the world-space Box3 it put in the list');
  expect(col.blocked > 3.0 && col.blocked < 3.3, `a collider added at run time stops the player (x ${col.blocked}, the box starts at 3.5)`);
  expect(col.ray === 1.5, `builder.rayDist() hits it (${col.ray} m)`);
  expect(col.removed === true && col.again === false && Math.abs(col.unblocked - col.free) < 0.01, `removeCollider() lets them through again (x ${col.unblocked})`);
  expect(col.fb && col.forked < 3.3 && Math.abs(col.disposed - col.free) < 0.01 && col.mesh, `a fork's box collides and its dispose() takes mesh and collider out (x ${col.forked} then ${col.disposed})`);
  expect(col.sealed && col.n1 === col.n0, `the level builder is sealed and the collider list is back to ${col.n0} boxes (${col.n1})`);
  expect(col.locked && col.enabled, 'ctx.controls.lock() stops the player and unlock() gives the controls back');
  expect(col.near && !col.below && !col.above && !col.behind, `inReach(): in front and on this storey only (near ${col.near}, 3 m below ${col.below}, 3 m above ${col.above}, behind ${col.behind})`);
};
