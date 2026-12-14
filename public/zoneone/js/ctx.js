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
  };
}
