// ZONE ONE · the small parts of `ctx` (what main.js hands every system; CONTRACT.md is the reference):
// layers, events, save, hud, reach, controls. Engine objects (renderer, scene, player, post, ...) are made in main.js.
//
// ADDITIVE ONLY: features depend on every name here. Add; never rename or remove.

// ---------------------------------------------------------------- layers
// 0 LEVEL    the static flat. In the GI bake, the reflection probe and the sun's volumetric depth map.
// 1 DYNAMIC  you, and anything that moves or comes and goes. Drawn and shadowed; never baked.
// 2 EXTERIOR the world outside: towers, water, the city, drones. Drawn and reflected; never baked.
export const LAYERS = Object.freeze({ LEVEL: 0, DYNAMIC: 1, EXTERIOR: 2 });

// ---------------------------------------------------------------- events
// A tiny pub/sub. emit() takes up to three arguments (no rest array, so emitting allocates nothing).
// A listener that throws is reported and skipped; the others still run.
export function makeEvents() {
  const map = new Map();
  let depth = 0, dirty = false;
  const compact = () => { for (const l of map.values()) for (let i = l.length - 1; i >= 0; i--) if (!l[i]) l.splice(i, 1); dirty = false; };
  const ev = {
    // returns a function that takes the listener off again
    on(type, fn) {
      if (typeof fn !== 'function') throw new TypeError('[zone one] events.on needs a function');
      let l = map.get(type); if (!l) map.set(type, (l = []));
      l.push(fn);
      return () => ev.off(type, fn);
    },
    once(type, fn) { const off = ev.on(type, (a, b, c) => { off(); fn(a, b, c); }); return off; },
    off(type, fn) {
      const l = map.get(type); if (!l) return;
      const i = l.indexOf(fn); if (i < 0) return;
      if (depth) { l[i] = null; dirty = true; } else l.splice(i, 1);   // mid-emit: leave the slot, sweep after
    },
    // returns how many listeners ran
    emit(type, a, b, c) {
      const l = map.get(type); if (!l) return 0;
      let ran = 0;
      depth++;
      for (let i = 0, n = l.length; i < n; i++) {   // listeners added during this emit wait for the next one
        const fn = l[i]; if (!fn) continue;
        ran++;
        try { fn(a, b, c); } catch (e) { console.error(`[zone one] a listener for "${type}" threw`, e); }
      }
      if (--depth === 0 && dirty) compact();
      return ran;
    },
  };
  return ev;
}

// ---------------------------------------------------------------- save
// One JSON object under ONE localStorage key. A feature keeps its own entry under its id:
//   ctx.save.set('thirst', { drank: true });   ctx.save.get('thirst', {})
// set() writes straight through (so not every frame). With `enabled` false (?save=0), or when storage is
// blocked or full, it still works for this page view and simply doesn't persist.
export function makeSave(key, enabled = true) {
  let data = null;
  const load = () => {
    if (data) return data;
    data = {};
    if (enabled) try {
      const o = JSON.parse(localStorage.getItem(key) || 'null');
      if (o && typeof o === 'object' && !Array.isArray(o)) data = o;
    } catch { /* unreadable or blocked: start empty */ }
    return data;
  };
  const flush = () => {
    if (!enabled) return false;
    try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch { return false; }
  };
  return {
    key,
    get persistent() { return enabled; },
    has(k) { return Object.hasOwn(load(), k); },
    // the stored value itself (not a copy): after changing it, call set() again or it isn't written
    get(k, fallback = null) { const d = load(); return Object.hasOwn(d, k) ? d[k] : fallback; },
    // true if it reached localStorage
    set(k, v) { load()[k] = v; return flush(); },
    remove(k) { delete load()[k]; return flush(); },
    clear() { data = {}; if (enabled) try { localStorage.removeItem(key); } catch { /* blocked */ } },
  };
}

// ---------------------------------------------------------------- hud
// The DOM over the canvas (index.html #hud). Features never edit index.html: they add panels and CSS here.
export function makeHud() {
  const $ = (id) => document.getElementById(id);
  const root = $('hud'), toastEl = $('toast'), objEl = $('obj'), promptEl = $('prompt'), ptextEl = $('ptext'), keysEl = $('keys'), locEl = $('loc');
  // four corner stacks (panels pile up from the corner and never overlap) + 'free' (#hud itself: place it yourself)
  const slots = { tl: $('hud-tl'), tr: $('hud-tr'), bl: $('hud-bl'), br: $('hud-br'), free: root };
  let toastTimer = 0, objTimer = 0, manual = null, polled = null, shown, visible = true, hints = 0, hintLine = null;   // shown: undefined until the first draw
  const drawPrompt = () => {
    const t = manual ?? polled;
    if (t === shown) return;
    shown = t;
    if (t != null) ptextEl.textContent = t;      // on hide the old label stays while it fades
    promptEl.style.opacity = t != null ? 1 : 0;
  };
  const hud = {
    root,
    // one line, top centre. A new toast replaces the one showing.
    toast(text, ms = 3200) {
      toastEl.textContent = text; toastEl.style.opacity = 1;
      clearTimeout(toastTimer); toastTimer = setTimeout(() => (toastEl.style.opacity = 0), ms);
    },
    // the one objective line, bottom centre (fades out, changes, fades in). The last call wins: a call made
    // while an earlier one is still fading replaces it (the earlier text never shows).
    setObjective(text) {
      // Updating a distance every stride must not keep restarting the fade.
      if (/\d+ m\b/.test(text) && /\d+ m\b/.test(objEl.textContent)) {
        clearTimeout(objTimer); objEl.textContent = text; objEl.style.opacity = 1; return;
      }
      objEl.style.opacity = 0; clearTimeout(objTimer);
      objTimer = setTimeout(() => { objEl.textContent = text; objEl.style.opacity = 1; }, 600);
    },
    // the "[E] LABEL" prompt, set by hand: it stays until setPrompt(null) and wins over the systems' prompt()
    // hooks. Prefer a prompt() hook (it can't get stuck); use this for scripted moments.
    setPrompt(text) { manual = text || null; drawPrompt(); },
    // Add your element to the HUD. slot: 'bl' (default) | 'br' | 'tl' | 'tr' stack it in that corner,
    // 'free' puts it straight in #hud for you to position. In a stack, panels sit in the order they were
    // added, the first nearest the corner; `order` (a number, default 0) moves yours: lower is nearer.
    // Returns el; el.remove() takes it out.
    addPanel(el, { slot = 'bl', order } = {}) {
      const s = slots[slot]; if (!s) throw new Error(`[zone one] hud.addPanel: no slot "${slot}"`);
      if (order != null) el.style.order = order;
      s.appendChild(el); return el;
    },
    // Your CSS, from your own file. Returns the <style>; .remove() it in dispose(). Prefix what you name.
    addStyle(css) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); return s; },
    // the third line of the bodycam overlay, top left ("ZONE 5 · HOLLOWAY HEIGHTS · FL 21")
    setLocation(text) { locEl.textContent = text; },
    // a key for the legend, bottom right, e.g. addKeyHint('M map')
    addKeyHint(text) {
      if (hints % 3 === 0) { keysEl.appendChild(document.createElement('br')); hintLine = keysEl.appendChild(document.createElement('span')); }
      hintLine.textContent += (hints % 3 ? ' · ' : '') + text; hints++;
    },
    get visible() { return visible; },
    setVisible(v) { visible = !!v; root.style.display = visible ? '' : 'none'; },
    // main.js, once a frame: what the systems' prompt() hooks answered (first non-null, or null)
    _poll(text) { polled = text; drawPrompt(); },
  };
  return hud;
}

// ---------------------------------------------------------------- reach
// "Can I use this?": your feet are within `reach` metres of the point (measured on the floor), the point
// is on your storey (no more than REACH_DOWN below your feet or REACH_UP above them: never through a floor
// or a ceiling), and the camera is looking at it (the dot of the view direction and the direction to the
// point is over `cone`). The one test every E-to-use thing shares, so they all feel the same. It does not
// test line of sight (a thing just behind a thin wall passes: builder.rayDist is for that). Allocates nothing.
export const REACH_DOWN = 1.0, REACH_UP = 2.5;
export function makeReach(THREE, player, camera) {
  const fwd = new THREE.Vector3(), to = new THREE.Vector3();
  return (point, reach = 1.15, cone = 0.55) => {
    const p = player.pos;
    if (Math.hypot(p.x - point.x, p.z - point.z) > reach) return false;
    const dy = point.y - p.y;
    if (dy < -REACH_DOWN || dy > REACH_UP) return false;
    fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    to.copy(point).sub(camera.position).normalize();
    return fwd.dot(to) > cone;
  };
}

// ---------------------------------------------------------------- controls
// Who may move. Never write player.enabled yourself: two features doing that fight. Take a named lock
// (a dialogue, a shop, a cutscene) and give it back; the player moves when they're awake and nobody holds one.
export function makeControls(player) {
  const locks = new Set();
  let awake = false;
  const sync = () => { player.enabled = awake && locks.size === 0; };
  return {
    lock(id) { locks.add(id); sync(); },
    unlock(id) { locks.delete(id); sync(); },
    get locked() { return locks.size > 0; },
    get awake() { return awake; },
    _wake() { awake = true; sync(); },        // main.js: the wake-up is over
    _sleep() { awake = false; sync(); },      // main.js: a new run, back to sleep on the mattress
    _reset() { locks.clear(); sync(); },      // main.js: a new run drops every lock (a dying feature's included)
  };
}

// ---------------------------------------------------------------- run
// ONE SHOT (docs/zoneone/briefs/ONE-SHOT.md): one life, one run, no saves. ctx.run is the run in progress:
// who ends it, the per-run facts (number, seed, time survived, deepest zone), and the ONE resume a run gets
// after a closed tab / crash ("resume once": a snapshot written now and then, never a save you can load).
// main.js makes it (so it exists before any init); js/features/run.js drives it: the end card, the fresh
// wake-up, the snapshots, the RESUME RUN button. CONTRACT.md "Run" is the reference.
//
// Saved under ctx.save 'run' (ONE entry): { v: 1, records: { runs, bestZone, longest, total, ends }, snap }.
// Nothing in it is game progress: lifetime records, and at most one snapshot of the run in progress.
export const RUN_KEY = 'run', SNAP_V = 1, DOOM_S = 40, RESUME_WAIT_MS = 10000;
const freshRecords = () => ({ runs: 0, bestZone: 5, longest: 0, total: 0, ends: {} });

export function makeRun({ events, save, state, now = () => Date.now(), rand = () => (Math.random() * 0x100000000) >>> 0 } = {}) {
  const persisters = new Map();     // id -> { get, set }, in the order they were registered (= the restore order)
  const holds = new Set();
  let n = 0, id = '', seed = 0, time = 0, best = 5, active = false, over = false, resumed = false, doomed = null, doomT = 0;
  let last = null, pending = null;  // the last 'run:ended' payload · a resumed snapshot's data not yet handed to its feature
  const zone = () => (state && Number.isFinite(state.zone) ? state.zone : 5);
  const entry = () => {
    const e = save ? save.get(RUN_KEY, null) : null;
    if (e && typeof e === 'object' && e.v === 1 && e.records && typeof e.records === 'object') return e;
    const fresh = { v: 1, records: freshRecords(), snap: null };
    if (save) save.set(RUN_KEY, fresh);
    return fresh;
  };
  const write = (e) => (save ? save.set(RUN_KEY, e) : false);
  const dropSnap = () => { const e = entry(); if (e.snap) { e.snap = null; write(e); } };
  const settle = (p) => (p && typeof p.then === 'function' ? p.then(() => true, (err) => { console.error('[zone one] a run restore threw', err); return false; }) : Promise.resolve(true));
  const apply = (pid) => {          // hand a resumed feature its data (once)
    if (!pending || !Object.hasOwn(pending, pid)) return Promise.resolve(true);
    const p = persisters.get(pid); if (!p) return Promise.resolve(true);
    const data = pending[pid]; delete pending[pid];
    try { return settle(p.set(data)); } catch (err) { console.error(`[zone one] run.persist("${pid}").set threw`, err); return Promise.resolve(false); }
  };

  // 'run:ended' from anyone: the first one in a run ends it; the payload is filled in before the others hear it
  if (events) events.on('run:ended', (e) => {
    if (!active || over) { if (e && typeof e === 'object') e.duplicate = true; return; }
    if (!e || typeof e !== 'object') e = { cause: typeof e === 'string' ? e : 'unknown' };
    const z = Number.isFinite(e.zone) ? e.zone : zone();
    best = Math.min(best, z);
    Object.assign(e, { cause: String(e.cause || 'unknown'), zone: z, best, time, money: state && Number.isFinite(state.money) ? state.money : 0, run: n, resumed });
    over = true; active = false; doomed = null; last = e;
    const r = entry(); const rec = r.records;
    rec.bestZone = Math.min(rec.bestZone ?? 5, best); rec.longest = Math.max(rec.longest || 0, time); rec.total = (rec.total || 0) + time;
    rec.ends = rec.ends || {}; rec.ends[e.cause] = (rec.ends[e.cause] || 0) + 1;
    r.snap = null; write(r);
  });

  const run = {
    // ---- for features
    // keep something through the ONE resume: get() -> small plain JSON (ids and numbers, no meshes), set(data)
    // puts it back (may return a promise: the resume waits up to RESUME_WAIT_MS). Returns a function that
    // takes it off again. A feature that doesn't opt in simply starts fresh on a resume.
    persist(pid, h) {
      if (typeof pid !== 'string' || !pid) throw new TypeError('[zone one] run.persist needs an id (your feature name)');
      if (!h || typeof h.get !== 'function' || typeof h.set !== 'function') throw new TypeError(`[zone one] run.persist("${pid}") needs { get(), set(data) }`);
      if (persisters.has(pid)) console.warn(`[zone one] run.persist("${pid}") registered twice: the second replaces the first`);
      persisters.set(pid, h);
      if (pending && Object.hasOwn(pending, pid)) apply(pid);      // registered after a resume began: catch up
      return () => { if (persisters.get(pid) === h) persisters.delete(pid); };
    },
    // the run is lost and can't be saved any more (a collapse, a death, a capture has BEGUN): the snapshot is
    // deleted now and none is written again this run, so closing the tab can't dodge it. Then play your
    // fall / fade and call end(). (If end() never comes, the run is ended for you after DOOM_S game seconds.)
    ending(cause = 'unknown') {
      if (!active || over || doomed) return false;
      doomed = String(cause); doomT = 0; dropSnap();
      if (events) events.emit('run:ending', { cause: doomed });
      return true;
    },
    // end the run: emits 'run:ended' { cause, zone, best, time, money, run, resumed, ...info } once (later
    // calls return false). `info.text` is the line the end card shows ("The dogs brought you down").
    end(cause = 'unknown', info) {
      if (!active || over) return false;
      const e = (cause && typeof cause === 'object') ? { ...cause } : { ...(info || {}), cause };
      if (events) events.emit('run:ended', e); else over = true;
      return true;
    },
    // no snapshot while any hold is in place (a cutscene, an area loading): the one before it stays
    hold(hid) { holds.add(String(hid)); },
    release(hid) { holds.delete(String(hid)); },
    get held() { return holds.size > 0; },
    get active() { return active; },        // a run is on: begun, not ended
    get over() { return over; },            // ended; the next one hasn't begun (the end card is up)
    get dying() { return doomed; },         // the cause given to ending(), or null
    get number() { return n; },             // 1, 2, 3 … over the player's lifetime (records.runs)
    get id() { return id; },
    get seed() { return seed; },            // a uint32 per run, the same after the resume: lay out per-run random things with it
    get time() { return time; },            // seconds survived this run (game time, awake, not paused)
    get best() { return best; },            // the deepest zone reached this run (5 … 1, lower is deeper)
    get resumed() { return resumed; },      // this run was resumed: it gets no more snapshots
    get last() { return last; },            // the last 'run:ended' payload
    get records() { return { ...entry().records }; },
    // the stored snapshot, if there is one to resume (null otherwise). Its run hasn't been resumed: resuming deletes it.
    resumable() { const s = entry().snap; return s && s.v === SNAP_V && typeof s.id === 'string' ? s : null; },

    // ---- for js/features/run.js and main.js (not features)
    _start() {                              // a new run: records.runs + 1, a new seed; drops any old snapshot
      const r = entry();
      r.records.runs = (r.records.runs || 0) + 1; r.snap = null; write(r);
      n = r.records.runs; seed = rand() >>> 0; id = now().toString(36) + '-' + seed.toString(36);
      time = 0; best = zone(); active = true; over = false; resumed = false; doomed = null; doomT = 0; last = null; pending = null;
      holds.clear();
      if (events) events.emit('run:started', { run: n, seed, resumed: false });
      return n;
    },
    _resume() {                             // take the snapshot (deleting it: one resume per run); returns it, or null
      const s = run.resumable(); if (!s) return null;
      dropSnap();
      n = s.n | 0; id = s.id; seed = s.seed >>> 0; time = +s.t || 0; best = Number.isFinite(s.best) ? s.best : 5;
      active = true; over = false; resumed = true; doomed = null; doomT = 0; last = null; holds.clear();
      pending = s.data && typeof s.data === 'object' ? { ...s.data } : {};
      return s;
    },
    _restore() {                            // every registered feature gets its data back; resolves when all have
      if (!pending) return Promise.resolve();
      const all = [...persisters.keys()].map(apply);
      let timer = 0;
      const late = new Promise((r) => { timer = setTimeout(r, RESUME_WAIT_MS, 'late'); });
      return Promise.race([Promise.all(all), late]).then((v) => { clearTimeout(timer); if (v === 'late') console.warn('[zone one] the resume went on without a feature that was still restoring'); });
    },
    get canSnap() {
      return active && !over && !resumed && !doomed && holds.size === 0 && !!(state && state.awake) && !(state && state.fight && state.fight.alive === false);
    },
    _snapshot(extra) {                      // write the snapshot now if the run may have one; true if written
      if (!run.canSnap) return false;
      const data = {};
      for (const [pid, h] of persisters) {
        try { const v = h.get(); if (v !== undefined) data[pid] = JSON.parse(JSON.stringify(v)); } catch (err) { console.error(`[zone one] run.persist("${pid}").get threw: left out of the snapshot`, err); }
      }
      const r = entry();
      r.snap = { v: SNAP_V, id, n, seed, t: +time.toFixed(2), best, zone: zone(), at: now(), player: extra && extra.player ? extra.player : null, data };
      return write(r);
    },
    _tick(dt) {                             // js/features/run.js, every frame
      if (!active || over) return;
      if (state && state.awake) time += dt;
      const z = zone(); if (z < best) best = z;
      if (doomed && (doomT += dt) > DOOM_S) run.end(doomed);
    },
    _main: null,                            // main.js's hooks for js/features/run.js: { start(resume), wake(), place(p) }
    _mode: 'new',                           // main.js: which title button started the game ('new' | 'resume')
  };
  return run;
}
