// ZONE ONE · the run (ONE SHOT: one life, no saves, ONE resume per run), without a browser: ctx.js makeRun.
//   node --test scripts/zoneone/tests/run.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const JS = '../../../public/zoneone/js/';
const { makeEvents, makeSave, makeRun, RUN_KEY, DOOM_S } = await import(`${JS}ctx.js`);
const quiet = async (fn) => { const { error, warn } = console; const said = []; console.error = console.warn = (...a) => said.push(a.join(' ')); try { await fn(said); } finally { Object.assign(console, { error, warn }); } return said; };

// a fresh "page view": its own events and state, over a shared localStorage
function page(store) {
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const events = makeEvents();
  const save = makeSave('zoneone-save-v1');
  const state = { awake: true, zone: 5, money: 0, fight: { alive: true } };
  let r = 7;
  const run = makeRun({ events, save, state, now: () => 1700000000000, rand: () => (r = (r * 1103515245 + 12345) >>> 0) });
  const heard = [];
  for (const t of ['run:started', 'run:ended', 'run:ending']) events.on(t, (e) => heard.push([t, e]));
  return { events, save, state, run, heard, stored: () => JSON.parse(store.get('zoneone-save-v1') || '{}')[RUN_KEY] };
}

test('a run: _start emits run:started with a number and a seed; time counts only while awake; best tracks the deepest zone', () => {
  const p = page(new Map());
  assert.equal(p.run.active, false);
  assert.equal(p.run.end('early'), false, 'no run to end before one starts');
  const n = p.run._start();
  assert.equal(n, 1); assert.equal(p.run.number, 1); assert.equal(p.run.active, true);
  assert.equal(p.heard[0][0], 'run:started'); assert.equal(p.heard[0][1].run, 1); assert.equal(typeof p.heard[0][1].seed, 'number');
  p.run._tick(0.5); p.state.awake = false; p.run._tick(10); p.state.awake = true; p.run._tick(0.25);
  assert.equal(p.run.time, 0.75);
  p.state.zone = 4; p.run._tick(0); p.state.zone = 5; p.run._tick(0);
  assert.equal(p.run.best, 4, 'the deepest zone reached stays');
});

test('end(): one run:ended per run, filled in (zone, best, time, money, run); later ends and direct emits are duplicates', () => {
  const p = page(new Map());
  p.run._start(); p.run._tick(12); p.state.money = 40; p.state.zone = 4;
  assert.equal(p.run.end('thirst', { text: 'You collapsed' }), true);
  assert.equal(p.run.end('arrest'), false);
  const ends = p.heard.filter(([t]) => t === 'run:ended');
  assert.equal(ends.length, 1);
  assert.deepEqual({ ...ends[0][1] }, { text: 'You collapsed', cause: 'thirst', zone: 4, best: 4, time: 12, money: 40, run: 1, resumed: false });
  assert.equal(p.run.over, true); assert.equal(p.run.active, false); assert.equal(p.run.last.cause, 'thirst');
  const dup = { cause: 'arrest' }; p.events.emit('run:ended', dup);
  assert.equal(dup.duplicate, true, 'a second run:ended in the same run is marked duplicate');
  const rec = p.run.records;
  assert.equal(rec.runs, 1); assert.equal(rec.bestZone, 4); assert.equal(rec.longest, 12); assert.deepEqual(rec.ends, { thirst: 1 });
});

test('a feature emitting run:ended itself ends the run too (string or partial object)', () => {
  const p = page(new Map());
  p.run._start(); p.run._tick(3);
  const e = { cause: 'arrest', zone: 5, time: 999 };
  p.events.emit('run:ended', e);
  assert.equal(p.run.over, true); assert.equal(e.time, 3, 'time is the run\'s own: seconds survived'); assert.equal(e.run, 1);
  const q = page(new Map()); q.run._start(); q.events.emit('run:ended', 'shot');
  assert.equal(q.run.over, true); assert.equal(q.run.last.cause, 'shot');
});

test('snapshots: features persist small JSON; holds, ending(), a dead fighter and the wake-up block them', async () => {
  const p = page(new Map());
  let inv = { items: ['bottle'], n: 2 };
  p.run.persist('inventory', { get: () => inv, set: (d) => { inv = d; } });
  assert.equal(p.run._snapshot(), false, 'no snapshot before a run starts');
  p.run._start(); p.run._tick(5);
  assert.equal(p.run._snapshot({ player: { x: 1, y: 0, z: 2, yaw: 0.5, pitch: 0, mode: 'fp' } }), true);
  const s = p.stored().snap;
  assert.equal(s.n, 1); assert.equal(s.t, 5); assert.deepEqual(s.data.inventory, { items: ['bottle'], n: 2 }); assert.equal(s.player.x, 1);
  inv.n = 99; assert.equal(p.stored().snap.data.inventory.n, 2, 'the snapshot is a copy');
  p.run.hold('cutscene'); assert.equal(p.run._snapshot(), false); p.run.release('cutscene'); assert.equal(p.run._snapshot(), true);
  p.state.awake = false; assert.equal(p.run._snapshot(), false); p.state.awake = true;
  p.state.fight.alive = false; assert.equal(p.run._snapshot(), false); p.state.fight.alive = true;
  // a get() that throws is left out, the rest is kept
  p.run.persist('broken', { get() { throw new Error('nope'); }, set() {} });
  const said = await quiet(() => assert.equal(p.run._snapshot(), true));
  assert.ok(said.some((l) => /broken/.test(l))); assert.equal(p.stored().snap.data.broken, undefined);
  // ending(): the snapshot is deleted at once and never written again this run
  assert.equal(p.run.ending('thirst'), true);
  assert.equal(p.stored().snap, null); assert.equal(p.run._snapshot(), false); assert.equal(p.run.dying, 'thirst');
  assert.equal(p.heard.filter(([t]) => t === 'run:ending').length, 1);
  assert.equal(p.run.end('thirst'), true);
  assert.equal(p.stored().snap, null, 'run:ended deletes the snapshot');
});

test('ending() without end() ends the run after DOOM_S game seconds', () => {
  const p = page(new Map());
  p.run._start(); p.run.ending('arrest');
  for (let t = 0; t < DOOM_S - 1; t += 0.05) p.run._tick(0.05);
  assert.equal(p.run.over, false);
  for (let t = 0; t < 2; t += 0.05) p.run._tick(0.05);
  assert.equal(p.run.over, true); assert.equal(p.run.last.cause, 'arrest');
});

test('resume ONCE: a new page view finds the snapshot, resuming deletes it and the resumed run writes no more', async () => {
  const store = new Map();
  const a = page(store);
  let invA = { n: 3 };
  a.run.persist('inventory', { get: () => invA, set: () => {} });
  a.run._start(); a.run._tick(40); a.state.zone = 4; a.run._tick(0);
  assert.equal(a.run._snapshot({ player: { x: 2, y: 0, z: 3, yaw: 1, pitch: 0, mode: 'tp' } }), true);
  const seed = a.run.seed;
  // the tab closes; a new page view
  const b = page(store);
  const snap = b.run.resumable();
  assert.ok(snap); assert.equal(snap.n, 1); assert.equal(snap.best, 4);
  let restored = null, late = null;
  b.run.persist('inventory', { get: () => restored, set: async (d) => { await new Promise((r) => setTimeout(r, 5)); restored = d; } });
  const got = b.run._resume();
  assert.equal(got.player.mode, 'tp');
  assert.equal(b.run.resumable(), null, 'resuming deletes the snapshot');
  assert.equal(b.stored().snap, null);
  assert.equal(b.run.number, 1); assert.equal(b.run.seed, seed); assert.equal(b.run.time, 40); assert.equal(b.run.resumed, true);
  await b.run._restore();
  assert.deepEqual(restored, { n: 3 });
  b.run.persist('maya', { get: () => late, set: (d) => { late = d; } });     // registered after the resume began: nothing for it
  assert.equal(late, null);
  assert.equal(b.run._snapshot(), false, 'a resumed run gets no more snapshots');
  // closing again: nothing to resume
  const c = page(store);
  assert.equal(c.run.resumable(), null);
  // and a NEW run abandons any snapshot left behind
  const d = page(store); d.run._start(); d.run._tick(1); d.run._snapshot();
  const e = page(store); assert.ok(e.run.resumable()); e.run._start(); assert.equal(e.run.resumable(), null);
  assert.equal(e.run.number, 3, 'run numbers count over the player\'s lifetime');
});

test('a late persist() gets its resumed data; a set() that throws is reported and the rest still restore', async () => {
  const store = new Map();
  const a = page(store);
  a.run.persist('one', { get: () => 1, set() {} }); a.run.persist('two', { get: () => 2, set() {} }); a.run.persist('three', { get: () => ({ k: 3 }), set() {} });
  a.run._start(); a.run._snapshot();
  const b = page(store);
  const got = [];
  b.run.persist('one', { get() {}, set(d) { got.push(['one', d]); } });
  b.run.persist('two', { get() {}, set() { throw new Error('bad'); } });
  b.run._resume();
  const said = await quiet(() => b.run._restore());
  assert.ok(said.some((l) => /two/.test(l)));
  b.run.persist('three', { get() {}, set(d) { got.push(['three', d]); } });
  assert.deepEqual(got, [['one', 1], ['three', { k: 3 }]]);
});

test('persist() needs an id and get/set; save=0 still works for the page view', () => {
  const p = page(new Map());
  assert.throws(() => p.run.persist('', { get() {}, set() {} }), /needs an id/);
  assert.throws(() => p.run.persist('x', { get() {} }), /needs \{ get\(\), set\(data\) \}/);
  const off = makeRun({ events: makeEvents(), save: makeSave('zoneone-save-v1', false), state: { awake: true, zone: 5 } });
  off._start(); assert.equal(off.active, true); assert.equal(off._snapshot(), false, 'nothing reaches storage with ?save=0');
  assert.ok(off.resumable(), 'but the page view still has it in memory');
});
