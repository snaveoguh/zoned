// ZONE ONE · input: the keyboard, the mouse and the gamepad in one place (ctx.input).
//
// STATUS (2026-12-14, paused): written, NOT wired in yet. Nothing imports this file; the game runs as before.
// docs/zoneone/core.md "Work in progress" says what is left to wire it up.
//
//   * REMAPPING. Every keydown and pad button is translated from the physical key to the canonical code the
//     game and the features test (js/bindings.js says how), so a rebind in Settings works for every feature
//     with no code of theirs. With nothing rebound, a system gets the browser's own event object, as before.
//   * THE DEVICE in use ('kbm' | 'pad', ctx.state.input.device) follows the last thing touched; glyph()
//     answers what to print for an action on that device ("E", "A", "✕").
//   * MODAL CAPTURE. A menu (pause, settings, the title, photo mode) calls capture(fn): while it holds the
//     capture every key and pad press goes to fn and nothing reaches the game.
//   * THE PAD: round dead zones, a response curve on the look stick, sensitivity / invert / swap-sticks from
//     Settings, held buttons in player.keys.Pad<n>, presses as key events named 'Pad<n>' (CONTRACT.md "Input").
import { ACTION, makeBindings, keyLabel, padLabel, padFamily, padIndex, stick, lookCurve, bindable } from './bindings.js';

const PAD = Array.from({ length: 32 }, (_, i) => 'Pad' + i);
const EDITABLE = /^(INPUT|TEXTAREA|SELECT)$/;

export function makeInput({ player, settings, state, events, started }) {
  const keys = makeBindings({}), pads = makeBindings({});
  keys.load(settings.get('input.keys')); pads.load(settings.get('input.pad'));
  let layout = null, device = 'kbm', family = 'letters', padId = '';
  let listen = null;                       // the rebind menu is waiting for the next key / button
  const modals = [];                       // capture stack: the last one in gets the input
  const axes = { mx: 0, mz: 0, lx: 0, ly: 0, lt: 0, rt: 0, connected: false, id: '' };
  const out = { mx: 0, mz: 0, lx: 0, ly: 0, run: false, crouch: false, jump: false };
  const st = [0, 0];
  const padEv = { code: '', key: '', pad: true, repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, preventDefault() {}, stopPropagation() {} };
  let prev = [], held = [], p2c = [], padJump = false, mouseAcc = 0;
  // settings, cached (read every frame)
  let dead = 0.15, padSens = 1, padInv = 1, southpaw = false, rumbleOn = true, toggleCrouch = false, glyphSet = 'auto';
  const readSettings = () => {
    dead = settings.get('input.deadzone'); padSens = settings.get('input.padSens'); padInv = settings.get('input.padInvertY') ? -1 : 1;
    southpaw = settings.get('input.southpaw'); rumbleOn = settings.get('input.rumble'); toggleCrouch = settings.get('comfort.holdCrouch') === 'toggle';
    glyphSet = settings.get('input.glyphs');
    player.sens = settings.get('input.sens'); player.invY = settings.get('input.invertY') ? -1 : 1;
    if (!toggleCrouch) player.crouchLatch = false;
  };
  const remap = () => { p2c = PAD.map((c) => padIndex(pads.canon(c))); };
  readSettings(); remap();
  settings.on((id) => { if (id.startsWith('input.') || id === 'comfort.holdCrouch') { readSettings(); events.emit('input:bindings'); } });
  try { navigator.keyboard?.getLayoutMap?.().then((m) => { layout = m; events.emit('input:bindings'); }, () => {}); } catch { /* not this browser */ }

  // the player's own key state follows the bindings too (player.js asks before it writes keys[code])
  player.mapKey = (code) => { const c = keys.canon(code); return toggleCrouch && (c === 'KeyC' || c === 'ControlLeft') ? '' : c; };

  const fam = () => (glyphSet === 'auto' ? family : glyphSet);
  const setDevice = (d, id) => {
    if (d === 'pad' && id != null && id !== padId) { padId = id; const f = padFamily(id); if (f !== family) { family = f; if (device === 'pad') events.emit('input:device', device, fam()); } }
    if (d === device) return;
    device = d; state.input.device = d; state.input.glyphs = fam();
    events.emit('input:device', d, fam());
  };
  state.input.glyphs = fam();
  const save = () => { settings.set('input.keys', { ...keys.store }); settings.set('input.pad', { ...pads.store }); for (const k of Object.keys(player.keys)) player.keys[k] = false; remap(); events.emit('input:bindings'); };

  // a remapped keydown: looks like the event, says the canonical code
  const wrap = (e, code) => ({
    code, key: /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : /^Digit\d$/.test(code) ? code.slice(5) : e.key,
    repeat: e.repeat, pad: false, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, target: e.target, original: e, physical: e.code,
    preventDefault() { e.preventDefault(); }, stopPropagation() { e.stopPropagation(); },
  });

  const input = {
    onKey: null,                           // main.js: what a keydown / pad press does in the game
    axes,                                  // this frame's sticks and triggers (after the dead zone), for menus and photo mode
    get device() { return device; },
    get glyphs() { return fam(); },
    get padId() { return padId; },
    get captured() { return modals.length > 0; },
    keys, pads,
    // Take every key and pad press until the function this returns is called. fn(e) -> true if it used the key.
    capture(fn) {
      modals.push(fn);
      for (const k of Object.keys(player.keys)) player.keys[k] = false;   // nothing stays held under a menu
      return () => { const i = modals.indexOf(fn); if (i >= 0) modals.splice(i, 1); };
    },
    // What to print for an action ('use', 'run', ... js/bindings.js ACTIONS) or a canonical code ('KeyM',
    // 'Pad4') on the device in use. `on`: 'kbm' | 'pad' to ask for one device.
    glyph(what, on = device) {
      const a = ACTION[what];
      if (on === 'pad') {
        const code = a ? a.pad : padIndex(what) >= 0 ? what : null;
        if (code) return padLabel(padIndex(code) >= 0 ? pads.phys(code) : code, fam());
        if (a && a.pad === null) return '';
      }
      const code = a ? a.key : what;
      if (padIndex(code) >= 0) return padLabel(pads.phys(code), fam());
      return keyLabel(code === 'MOUSE' ? code : keys.phys(code), layout);
    },
    keyLabel: (code) => keyLabel(code, layout),
    padLabel: (code) => padLabel(code, fam()),
    // Rebind: kind 'keys' | 'pad'. Returns the canonical code that was displaced (it took the old key), or null.
    bind(kind, canonical, physical) { const r = (kind === 'pad' ? pads : keys).bind(canonical, physical); save(); return r; },
    resetBindings(kind) { if (!kind || kind === 'keys') keys.reset(); if (!kind || kind === 'pad') pads.reset(); save(); },
    // The next key (kind 'keys') or pad button ('pad') pressed, as a physical code. null if cancelled (Esc) or
    // nothing came in `ms`.
    listenNext(kind, ms = 8000) {
      if (listen) { listen.resolve(null); listen = null; }
      return new Promise((resolve) => {
        const timer = setTimeout(() => { if (listen && listen.resolve === done) { listen = null; resolve(null); } }, ms);
        const done = (v) => { clearTimeout(timer); resolve(v); };
        listen = { kind, resolve: done };
      });
    },
    get listening() { return !!listen; },
    cancelListen() { if (listen) { const l = listen; listen = null; l.resolve(null); } },
    // a pad A press with nothing to use: jump on the next player.update
    jump() { padJump = true; },
    rumble(ms = 120, strong = 0.5, weak = 0.5) {
      if (!rumbleOn || device !== 'pad') return;
      const list = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const g of list) { try { g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch { /* no motors */ } }
    },

    // Once a frame, before player.update: reads the pad, sends its presses on, returns what the player gets
    // (null: no pad, or a menu has the input).
    poll() {
      const list = navigator.getGamepads ? navigator.getGamepads() : null;
      let g = null;
      if (list) for (let i = 0; i < list.length; i++) { const p = list[i]; if (p && p.connected !== false && p.buttons && p.buttons.length && (!g || (p.mapping === 'standard' && g.mapping !== 'standard'))) g = p; }
      if (!g) {
        if (prev.length) { for (let i = 0; i < PAD.length; i++) player.keys[PAD[i]] = false; prev = []; held = []; axes.mx = axes.mz = axes.lx = axes.ly = axes.lt = axes.rt = 0; axes.connected = false; setDevice('kbm'); }
        return null;
      }
      axes.connected = true; axes.id = g.id;
      const ax = g.axes, bt = g.buttons;
      stick(ax[southpaw ? 2 : 0] || 0, ax[southpaw ? 3 : 1] || 0, dead, st); axes.mx = st[0]; axes.mz = -st[1];
      stick(ax[southpaw ? 0 : 2] || 0, ax[southpaw ? 1 : 3] || 0, dead, st); axes.lx = lookCurve(st[0]) * padSens; axes.ly = lookCurve(st[1]) * padSens * padInv;
      axes.lt = bt[6] ? bt[6].value || +bt[6].pressed : 0; axes.rt = bt[7] ? bt[7].value || +bt[7].pressed : 0;
      if (Math.abs(axes.mx) + Math.abs(axes.mz) + Math.abs(axes.lx) + Math.abs(axes.ly) > 0.6) setDevice('pad', g.id);
      const n = Math.min(bt.length, PAD.length);
      for (let c = 0; c < n; c++) held[c] = false;
      for (let j = 0; j < n; j++) if (bt[j].pressed) { const c = p2c[j]; if (c >= 0 && c < n) held[c] = true; }
      const free = modals.length === 0;
      for (let c = 0; c < n; c++) player.keys[PAD[c]] = free && held[c];
      for (let j = 0; j < n; j++) {
        const down = bt[j].pressed;
        if (!down || prev[j]) { prev[j] = down; continue; }
        prev[j] = true;
        setDevice('pad', g.id);
        if (listen) { if (listen.kind === 'pad') { const l = listen; listen = null; l.resolve(PAD[j]); } continue; }
        const c = p2c[j]; if (c < 0) continue;
        padEv.code = padEv.key = PAD[c];
        if (!free) { modals[modals.length - 1](padEv); continue; }
        if (!started()) continue;                               // a press, after WAKE UP (like the keyboard)
        if (toggleCrouch && c === 1) player.crouchLatch = !player.crouchLatch;
        if (input.onKey) input.onKey(padEv);
      }
      if (!free) { padJump = false; return null; }
      out.mx = axes.mx; out.mz = axes.mz; out.lx = axes.lx; out.ly = axes.ly;
      out.run = !!(held[7] || held[10]); out.crouch = !toggleCrouch && !!held[1]; out.jump = padJump; padJump = false;
      if (out.run || out.jump) player.crouchLatch = false;
      return out;
    },
  };

  addEventListener('keydown', (e) => {
    if (e.isComposing || (e.target && EDITABLE.test(e.target.tagName || ''))) return;
    setDevice('kbm');
    if (listen) {
      e.preventDefault();
      if (e.code === 'Escape') { const l = listen; listen = null; l.resolve(null); }
      else if (listen.kind === 'keys' && bindable(e.code)) { const l = listen; listen = null; l.resolve(e.code); }
      return;
    }
    const code = keys.canon(e.code);
    const ev = code === e.code ? e : wrap(e, code);
    if (modals.length) { if (modals[modals.length - 1](ev) === true) e.preventDefault(); return; }
    if (!started()) return;
    if (e.code === 'Tab') e.preventDefault();                   // Tab is a game key, not "focus the next thing"
    if (toggleCrouch && !e.repeat && (code === 'KeyC' || code === 'ControlLeft')) player.crouchLatch = !player.crouchLatch;
    if ((code === 'ShiftLeft' || code === 'Space') && player.crouchLatch) player.crouchLatch = false;
    if (input.onKey) input.onKey(ev);
  });
  addEventListener('mousemove', (e) => { mouseAcc += Math.abs(e.movementX) + Math.abs(e.movementY); if (mouseAcc > 24) { mouseAcc = 0; setDevice('kbm'); } });
  addEventListener('mousedown', () => setDevice('kbm'));
  addEventListener('blur', () => { for (const k of Object.keys(player.keys)) player.keys[k] = false; });
  return input;
}
