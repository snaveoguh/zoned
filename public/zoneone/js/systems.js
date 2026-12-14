// ZONE ONE · systems: the registry every feature plugs into. CONTRACT.md is the reference.
//
// A system is a plain object:
//   {
//     id,                          // unique, lower-case ("thirst"): also its ?off=<id> switch and its entry in ctx.save
//     init?(ctx),                  // once, AFTER the first GI bake. May return a promise: the system goes live when it resolves
//     update?(ctx, dt, time),      // every frame: after the player and the camera are placed, before the frame is drawn
//     onKey?(ctx, e) -> boolean,   // a keydown (gamepad buttons arrive as e.code 'Pad<n>'). true = consumed
//     onInteract?(ctx) -> boolean, // E / gamepad A. true = consumed
//     prompt?(ctx) -> string|null, // the label to show beside [E] this frame
//     dispose?(ctx),               // take everything you added back out
//     keys?: ['KeyM', ...],        // optional: the key codes your onKey handles, so a clash with another system is reported
//   }
//
// Order is registration order everywhere (= the order of the lines in features.js): updates run in it, and
// the FIRST system to consume a key / E, or to answer prompt(), wins.
//
// One system can't take the game down: a hook that throws is reported, and after MAX_ERRORS throws (or one
// in init) the system is switched off and the frame goes on without it.

const MAX_ERRORS = 3;
const HOOKS = ['init', 'update', 'onKey', 'onInteract', 'prompt', 'dispose'];
// keys that already mean something (player.js, main.js). A system may still take them in onKey: this is only for the clash report.
const BUILT_IN = {
  KeyW: 'move', KeyA: 'move', KeyS: 'move', KeyD: 'move', ArrowUp: 'move', ArrowDown: 'move', ArrowLeft: 'move', ArrowRight: 'move',
  ShiftLeft: 'run', KeyC: 'crouch', ControlLeft: 'crouch', Space: 'jump',
  KeyE: 'use (take it with onInteract)', KeyF: 'torch', KeyV: 'view', KeyH: 'HUD', KeyG: 're-bake',
  Pad0: 'use (take it with onInteract)', Pad1: 'crouch', Pad2: 'torch', Pad3: 'view', Pad7: 'run', Pad10: 'run',
};

const recs = [];                 // { sys, started, live, dead, errors, ms, max } in registration order
const byId = new Map();
const claimed = new Map();       // key code -> system id
const off = new Set(typeof location === 'undefined' ? [] : (new URLSearchParams(location.search).get('off') || '').split(',').filter(Boolean));
let ctx = null;                  // set by initSystems; a system registered after that starts at once
let timing = false;

export function registerSystem(sys) {
  if (!sys || typeof sys !== 'object') throw new TypeError('[zone one] registerSystem needs a system object');
  const { id } = sys;
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id)) throw new TypeError(`[zone one] a system id is a lower-case name like "thirst" (got ${JSON.stringify(id)})`);
  if (byId.has(id)) throw new Error(`[zone one] duplicate system id "${id}"`);
  for (const h of HOOKS) if (sys[h] != null && typeof sys[h] !== 'function') throw new TypeError(`[zone one] system "${id}": ${h} must be a function`);
  const rec = { sys, started: false, live: false, dead: false, errors: 0, ms: 0, max: 0 };
  byId.set(id, rec); recs.push(rec);
  for (const k of sys.keys || []) {
    if (BUILT_IN[k]) console.warn(`[zone one] system "${id}" claims ${k}, which is already "${BUILT_IN[k]}"`);
    else if (claimed.has(k)) console.warn(`[zone one] systems "${claimed.get(k)}" and "${id}" both claim ${k}: the first registered gets it`);
    else claimed.set(k, id);
  }
  if (ctx) start(rec, null);
  return sys;
}

function start(rec, pending) {
  if (rec.started) return;
  rec.started = true;
  const { sys } = rec;
  if (off.has(sys.id)) { rec.dead = true; console.info(`[zone one] system "${sys.id}" is switched off (?off=)`); return; }
  let p;
  try { p = sys.init ? sys.init(ctx) : undefined; } catch (e) { fail(rec, 'init', e, true); return; }
  if (p && typeof p.then === 'function') {
    const q = p.then(() => { if (!rec.dead) rec.live = true; }, (e) => fail(rec, 'init', e, true));
    if (pending) pending.push(q);
  } else rec.live = true;
}

function fail(rec, hook, e, fatal = false) {
  rec.errors++;
  const kill = fatal || rec.errors >= MAX_ERRORS;
  console.error(`[zone one] system "${rec.sys.id}" threw in ${hook}()${kill ? ': switched off' : ''}`, e);
  if (kill && !rec.dead) {
    rec.live = false; rec.dead = true;
    if (rec.sys.dispose) try { rec.sys.dispose(ctx); } catch (e2) { console.error(`[zone one] system "${rec.sys.id}" threw in dispose()`, e2); }
  }
  if (ctx && ctx.events) ctx.events.emit('system:error', rec.sys.id, hook, e);
}

// ---------------------------------------------------------------- the runners main.js uses

// Once, after the first GI bake. Every init() is called in order; the promise resolves when the ones that
// returned a promise have settled, or after `timeout` ms (they then go live whenever they finish).
export async function initSystems(c, { timeout = 12000 } = {}) {
  if (ctx) throw new Error('[zone one] initSystems ran twice');
  ctx = c;
  const pending = [];
  for (let i = 0; i < recs.length; i++) start(recs[i], pending);   // recs can grow while this runs (a system registering another)
  if (pending.length) {
    let timer = 0;
    const late = new Promise((r) => { timer = setTimeout(r, timeout, 'late'); });
    const first = await Promise.race([Promise.all(pending), late]);
    clearTimeout(timer);
    if (first === 'late') console.warn(`[zone one] still starting after ${timeout / 1000} s, going on without: ${recs.filter((r) => r.started && !r.live && !r.dead).map((r) => r.sys.id).join(', ')}`);
  }
  const up = recs.filter((r) => r.live).map((r) => r.sys.id), down = recs.filter((r) => r.dead).map((r) => r.sys.id);
  console.log(`[zone one] systems up (after the GI bake): ${up.join(', ') || 'none'}${down.length ? ' · off: ' + down.join(', ') : ''}`);
  if (c.events) c.events.emit('systems:ready');
}

export function updateSystems(c, dt, time) {
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i];
    if (!r.live || !r.sys.update) continue;
    if (!timing) { try { r.sys.update(c, dt, time); } catch (e) { fail(r, 'update', e); } continue; }
    const t0 = performance.now();
    try { r.sys.update(c, dt, time); } catch (e) { fail(r, 'update', e); }
    const ms = performance.now() - t0;
    r.ms += (ms - r.ms) * 0.05; if (ms > r.max) r.max = ms;
  }
}

// true if a system consumed the key
export function keySystems(c, e) {
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i];
    if (!r.live || !r.sys.onKey) continue;
    try { if (r.sys.onKey(c, e) === true) return true; } catch (err) { fail(r, 'onKey', err); }
  }
  return false;
}

// true if a system consumed E / gamepad A
export function interactSystems(c) {
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i];
    if (!r.live || !r.sys.onInteract) continue;
    try { if (r.sys.onInteract(c) === true) return true; } catch (err) { fail(r, 'onInteract', err); }
  }
  return false;
}

// the first prompt a system answers, or null
export function promptSystems(c) {
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i];
    if (!r.live || !r.sys.prompt) continue;
    try { const t = r.sys.prompt(c); if (typeof t === 'string' && t) return t; } catch (err) { fail(r, 'prompt', err); }
  }
  return null;
}

// every system's dispose(), last registered first
export function disposeSystems() {
  for (let i = recs.length - 1; i >= 0; i--) {
    const r = recs[i];
    if (!r.started || r.dead) continue;
    r.live = false; r.dead = true;
    if (r.sys.dispose) try { r.sys.dispose(ctx); } catch (e) { console.error(`[zone one] system "${r.sys.id}" threw in dispose()`, e); }
  }
}

// ---------------------------------------------------------------- for features and tools

// the system object registered under `id` (to call what it chose to expose), or null
export function getSystem(id) { const r = byId.get(id); return r ? r.sys : null; }
// true once its init() has finished and it hasn't been switched off
export function isLive(id) { const r = byId.get(id); return !!r && r.live; }
// dispose one system and forget it (its id is free again)
export function removeSystem(id) {
  const r = byId.get(id); if (!r) return false;
  if (r.started && !r.dead && r.sys.dispose) try { r.sys.dispose(ctx); } catch (e) { console.error(`[zone one] system "${id}" threw in dispose()`, e); }
  r.live = false; r.dead = true;
  byId.delete(id); recs.splice(recs.indexOf(r), 1);
  for (const [k, v] of claimed) if (v === id) claimed.delete(k);
  return true;
}
// [{ id, live, dead, errors, ms, max }] in registration order; ms / max (update time) are only measured with ?perf=1
export function systemStats() { return recs.map((r) => ({ id: r.sys.id, live: r.live, dead: r.dead, errors: r.errors, ms: +r.ms.toFixed(3), max: +r.max.toFixed(3) })); }
export function setTiming(on) { timing = !!on; }
