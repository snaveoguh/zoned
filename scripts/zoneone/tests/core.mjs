// ZONE ONE core, without a browser: the system registry (js/systems.js) and the small ctx parts (js/ctx.js).
//
//   node --test scripts/zoneone/tests/*.mjs        (smoke.cjs runs them too)
//
// Pure logic of your own feature can be tested the same way: keep it in a module that imports neither
// three nor the DOM, and add scripts/zoneone/tests/<name>.mjs (yours alone).
// The name is <name>.mjs, NOT <name>.test.mjs: the webapp's vitest (`pnpm test`, CI) collects every
// *.test.* file in the package, and it can't run node:test files.
import test from 'node:test';
import assert from 'node:assert/strict';

const JS = '../../../public/zoneone/js/';
let n = 0;
// systems.js keeps its registry in module state, so every test loads a copy of its own
const freshSystems = (search = '') => { globalThis.location = { search }; return import(`${JS}systems.js?copy=${++n}`); };
const { makeEvents, makeSave, makeControls, LAYERS } = await import(`${JS}ctx.js`);
const quiet = async (fn) => { const { error, warn, info, log } = console; const said = []; console.error = console.warn = console.info = console.log = (...a) => said.push(a.join(' ')); try { await fn(said); } finally { Object.assign(console, { error, warn, info, log }); } return said; };

test('registration: order is registration order, duplicate and malformed systems throw', async () => {
  const S = await freshSystems();
  const order = [];
  S.registerSystem({ id: 'b', update: () => order.push('b') });
  S.registerSystem({ id: 'a', update: () => order.push('a') });
  assert.throws(() => S.registerSystem({ id: 'a' }), /duplicate system id "a"/);
  assert.throws(() => S.registerSystem({ id: 'Not Ok' }), /lower-case/);
  assert.throws(() => S.registerSystem({ id: 'c', update: 'nope' }), /update must be a function/);
  assert.throws(() => S.registerSystem(null), /system object/);
  await quiet(() => S.initSystems({ events: makeEvents() }));
  S.updateSystems({}, 0.016, 1);
  assert.deepEqual(order, ['b', 'a']);
  assert.deepEqual(S.systemStats().map((s) => s.id), ['b', 'a']);
});

test('nothing runs before init; init gets ctx; hooks get (ctx, dt, time) with this = the system', async () => {
  const S = await freshSystems();
  const seen = [];
  const sys = { id: 'x', init(c) { seen.push(['init', c.tag, this === sys]); }, update(c, dt, t) { seen.push(['update', c.tag, dt, t, this === sys]); } };
  S.registerSystem(sys);
  S.updateSystems({ tag: 'early' }, 0.016, 0);
  assert.equal(seen.length, 0);
  assert.equal(S.isLive('x'), false);
  const ctx = { tag: 'ctx', events: makeEvents() };
  let ready = 0; ctx.events.on('systems:ready', () => ready++);
  await quiet(() => S.initSystems(ctx));
  S.updateSystems(ctx, 0.02, 3);
  assert.deepEqual(seen, [['init', 'ctx', true], ['update', 'ctx', 0.02, 3, true]]);
  assert.equal(ready, 1);
  await assert.rejects(() => S.initSystems(ctx), /ran twice/);
});

test('keys, E and the prompt go to the first system that takes them', async () => {
  const S = await freshSystems();
  const got = [];
  S.registerSystem({ id: 'one', onKey: (c, e) => { got.push('one:' + e.code); return e.code === 'KeyM'; }, onInteract: () => { got.push('one:E'); return false; }, prompt: () => null });
  S.registerSystem({ id: 'two', onKey: (c, e) => { got.push('two:' + e.code); return 'yes'; }, onInteract: () => { got.push('two:E'); return true; }, prompt: () => 'TWO' });
  S.registerSystem({ id: 'three', onKey: () => { got.push('three'); return true; }, onInteract: () => { got.push('three:E'); return true; }, prompt: () => 'THREE' });
  await quiet(() => S.initSystems({}));
  assert.equal(S.keySystems({}, { code: 'KeyM' }), true);          // one consumes: two and three never hear
  assert.equal(S.keySystems({}, { code: 'KeyN' }), true);          // only a real `true` consumes: two's 'yes' doesn't, three's does
  assert.equal(S.interactSystems({}), true);
  assert.equal(S.promptSystems({}), 'TWO');
  assert.deepEqual(got, ['one:KeyM', 'one:KeyN', 'two:KeyN', 'three', 'one:E', 'two:E']);
});

test('a system that throws is switched off after three throws (one in init) and the others carry on', async () => {
  const S = await freshSystems();
  let boom = 0, ok = 0, disposed = [];
  const events = makeEvents(); const errors = [];
  events.on('system:error', (id, hook) => errors.push(id + ':' + hook));
  S.registerSystem({ id: 'boom', update() { boom++; throw new Error('boom'); }, dispose(c) { disposed.push('boom:' + !!c); } });
  S.registerSystem({ id: 'bad-init', init() { throw new Error('no'); }, update() { ok = -100; }, dispose() { disposed.push('bad-init'); } });
  S.registerSystem({ id: 'fine', update() { ok++; }, prompt() { throw new Error('once'); } });
  const said = await quiet(async () => {
    await S.initSystems({ events });
    for (let i = 0; i < 6; i++) S.updateSystems({ events }, 0.016, i);
    assert.equal(S.promptSystems({ events }), null);               // a throwing prompt is survived
  });
  assert.equal(boom, 3);
  assert.equal(ok, 6);
  assert.deepEqual(disposed, ['bad-init', 'boom:true']);
  assert.deepEqual(errors, ['bad-init:init', 'boom:update', 'boom:update', 'boom:update', 'fine:prompt']);
  assert.deepEqual(S.systemStats().map((s) => [s.id, s.live, s.dead, s.errors]), [['boom', false, true, 3], ['bad-init', false, true, 1], ['fine', true, false, 1]]);
  assert.ok(said.some((l) => /system "boom" threw in update\(\): switched off/.test(l)));
});

test('async init: live when its promise resolves; a rejection switches it off; late registration starts at once', async () => {
  const S = await freshSystems();
  let go, n = 0;
  S.registerSystem({ id: 'slow', init: () => new Promise((r) => (go = r)), update: () => n++ });
  S.registerSystem({ id: 'rejects', init: () => Promise.reject(new Error('nope')), update: () => { n = -100; } });
  let done = false;
  const p = quiet(() => S.initSystems({ events: makeEvents() }, { timeout: 5000 })).then(() => (done = true));
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(done, false); assert.equal(S.isLive('slow'), false);
  S.updateSystems({}, 0.016, 0); assert.equal(n, 0);
  go(); await p;
  assert.equal(S.isLive('slow'), true); assert.equal(S.isLive('rejects'), false);
  S.updateSystems({}, 0.016, 0); assert.equal(n, 1);
  let late = 0; S.registerSystem({ id: 'late', init: (c) => { late = c ? 1 : -1; } });
  assert.equal(late, 1); assert.equal(S.isLive('late'), true);
});

test('initSystems gives up waiting after its timeout, and the slow system still goes live later', async () => {
  const S = await freshSystems();
  let go;
  S.registerSystem({ id: 'forever', init: () => new Promise((r) => (go = r)) });
  const said = await quiet(() => S.initSystems({}, { timeout: 30 }));
  assert.ok(said.some((l) => /still starting after .* forever/.test(l)));
  assert.equal(S.isLive('forever'), false);
  go(); await new Promise((r) => setTimeout(r, 5));
  assert.equal(S.isLive('forever'), true);
});

test('?off=a,b never starts those systems; removeSystem and disposeSystems dispose', async () => {
  const S = await freshSystems('?gi=fast&off=a,c');
  const log = [];
  for (const id of ['a', 'b', 'c', 'd']) S.registerSystem({ id, init: () => log.push('init:' + id), update: () => log.push('up:' + id), dispose: () => log.push('dispose:' + id) });
  await quiet(() => S.initSystems({}));
  S.updateSystems({}, 0.016, 0);
  assert.deepEqual(log, ['init:b', 'init:d', 'up:b', 'up:d']);
  assert.equal(S.removeSystem('b'), true); assert.equal(S.getSystem('b'), null); assert.equal(S.removeSystem('b'), false);
  S.registerSystem({ id: 'b' });                                    // the id is free again
  S.disposeSystems();
  assert.deepEqual(log.slice(4), ['dispose:b', 'dispose:d']);      // a and c were never started, so never disposed
  S.updateSystems({}, 0.016, 0);
  assert.equal(log.length, 6);
});

test('declared keys: a clash with a built-in or another system is warned about', async () => {
  const S = await freshSystems();
  const said = await quiet(() => {
    S.registerSystem({ id: 'map', keys: ['KeyM'] });
    S.registerSystem({ id: 'missions', keys: ['KeyM', 'KeyV', 'KeyJ'] });
  });
  assert.ok(said.some((l) => /systems "map" and "missions" both claim KeyM/.test(l)));
  assert.ok(said.some((l) => /system "missions" claims KeyV, which is already "view"/.test(l)));
  assert.equal(said.length, 2);
});

test('events: on / once / off, off during an emit, a throwing listener, three arguments', async () => {
  const ev = makeEvents(); const got = [];
  const offA = ev.on('t', (a, b, c) => got.push(`a${a}${b}${c}`));
  ev.once('t', (a) => got.push('once' + a));
  const offSelf = ev.on('t', () => { got.push('self'); offSelf(); });
  ev.on('t', () => { throw new Error('listener'); });
  ev.on('t', () => { if (got.length < 6) ev.on('t', () => got.push('added')); });
  let ran;
  await quiet(() => { ran = [ev.emit('t', 1, 2, 3), ev.emit('t', 4, 5, 6)]; });
  offA();
  assert.deepEqual(ran, [5, 4]);
  assert.deepEqual(got, ['a123', 'once1', 'self', 'a456', 'added']);
  assert.equal(ev.emit('nobody'), 0);
  assert.throws(() => ev.on('t', 'not a function'), /needs a function/);
});

test('save: one key, one JSON object; ?save=0 and a broken store still work in memory', async () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const s = makeSave('zoneone-save-v1');
  assert.equal(s.get('thirst', 'none'), 'none'); assert.equal(s.has('thirst'), false);
  assert.equal(s.set('thirst', { drank: true }), true);
  assert.equal(s.set('money', 12), true);
  assert.deepEqual(JSON.parse(store.get('zoneone-save-v1')), { thirst: { drank: true }, money: 12 });
  assert.deepEqual([...store.keys()], ['zoneone-save-v1']);
  assert.deepEqual(makeSave('zoneone-save-v1').get('thirst'), { drank: true });      // a new page view reads it back
  s.remove('money'); assert.equal(makeSave('zoneone-save-v1').has('money'), false);
  s.clear(); assert.equal(store.size, 0);
  const off = makeSave('zoneone-save-v1', false);
  assert.equal(off.set('x', 1), false); assert.equal(off.get('x'), 1); assert.equal(store.size, 0); assert.equal(off.persistent, false);
  store.set('zoneone-save-v1', 'not json{');
  assert.equal(makeSave('zoneone-save-v1').get('x', 'fallback'), 'fallback');
  globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); }, removeItem() {} };
  const blocked = makeSave('zoneone-save-v1');
  assert.equal(blocked.set('y', 2), false); assert.equal(blocked.get('y'), 2);
});

test('controls: the player moves when awake and nobody holds a lock; layers are fixed numbers', () => {
  const player = { enabled: false };
  const c = makeControls(player);
  c.lock('dialogue'); c._wake(); assert.equal(player.enabled, false); assert.equal(c.locked, true);
  c.lock('shop'); c.unlock('dialogue'); assert.equal(player.enabled, false);
  c.unlock('shop'); assert.equal(player.enabled, true); assert.equal(c.locked, false); assert.equal(c.awake, true);
  c.unlock('never-held'); assert.equal(player.enabled, true);
  assert.deepEqual({ ...LAYERS }, { LEVEL: 0, DYNAMIC: 1, EXTERIOR: 2 });
  assert.throws(() => { 'use strict'; LAYERS.LEVEL = 3; });
});
