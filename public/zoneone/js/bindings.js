// ZONE ONE · bindings: which physical key or pad button does what, and what to call it on screen.
//
// STATUS (2026-12-14, paused): written, NOT wired in yet. Nothing imports this file; the game runs as before.
// docs/zoneone/core.md "Work in progress" says what is left to wire it up.
//
// Pure logic (no DOM), so node can test it (scripts/zoneone/tests/bindings.mjs). js/input.js is the part that
// listens to the keyboard and the gamepad.
//
// HOW REMAPPING WORKS. The game and every feature test CANONICAL codes: 'KeyE' is "use", 'Pad0' is "use" on a
// pad, a feature's own 'KeyM' is its map. Nobody has to know about rebinding: the input layer translates the
// PHYSICAL key that went down into the canonical code it now stands for, before any system sees it. So a
// player who moves "use" to Q presses Q, and every onKey / player.keys test sees 'KeyE'.
// A binding table is { canonical: physical } for the keys that moved. Binding swaps (the key you take hands
// its old job your old key), so the table is always a permutation: no key does two things, none does nothing.

// The actions the settings menu lists. `key` / `pad` are the canonical codes (also the defaults).
// fixed: true = shown, not rebindable. Features' own keys are listed under OTHER from what they declare
// (`keys: [...]` on their system).
export const ACTIONS = [
  { id: 'forward', label: 'MOVE FORWARD', key: 'KeyW', pad: 'LS' },
  { id: 'back', label: 'MOVE BACK', key: 'KeyS', pad: 'LS' },
  { id: 'left', label: 'MOVE LEFT', key: 'KeyA', pad: 'LS' },
  { id: 'right', label: 'MOVE RIGHT', key: 'KeyD', pad: 'LS' },
  { id: 'look', label: 'LOOK', key: 'MOUSE', pad: 'RS' },
  { id: 'run', label: 'RUN', key: 'ShiftLeft', pad: 'Pad7', pad2: 'Pad10' },
  { id: 'crouch', label: 'CROUCH', key: 'KeyC', pad: 'Pad1' },
  { id: 'jump', label: 'JUMP', key: 'Space', pad: 'Pad0', note: 'pad: A, when there is nothing to use' },
  { id: 'use', label: 'USE', key: 'KeyE', pad: 'Pad0' },
  { id: 'torch', label: 'TORCH', key: 'KeyF', pad: 'Pad2' },
  { id: 'view', label: 'FIRST / THIRD PERSON', key: 'KeyV', pad: 'Pad3' },
  { id: 'shoulder', label: 'SWAP SHOULDER', key: 'KeyX', pad: 'Pad11' },
  { id: 'photo', label: 'PHOTO MODE', key: 'KeyP', pad: null },
  { id: 'hud', label: 'HIDE HUD', key: 'KeyH', pad: null },
  { id: 'pause', label: 'PAUSE', key: 'Escape', pad: 'Pad9', fixed: true },
];
export const ACTION = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));
const FIXED_KEYS = new Set(['Escape', 'MOUSE', 'LS', 'RS']);
// keys the browser or the OS owns: never offered as a binding
const RESERVED = new Set(['Escape', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight', 'ContextMenu', 'F5', 'F11', 'F12', 'PrintScreen']);
export const bindable = (code) => typeof code === 'string' && code !== '' && !RESERVED.has(code) && !FIXED_KEYS.has(code);

// A binding table over `store` ({ canonical: physical }, mutated in place by bind / reset).
export function makeBindings(store = {}) {
  let inv = null;
  const inverse = () => { if (!inv) { inv = {}; for (const c of Object.keys(store)) inv[store[c]] = c; } return inv; };
  const b = {
    store,
    // the physical key that now does `canonical`'s job
    phys(canonical) { return Object.hasOwn(store, canonical) ? store[canonical] : canonical; },
    // the canonical code a physical key now stands for
    canon(physical) { const i = inverse(); return Object.hasOwn(i, physical) ? i[physical] : physical; },
    // Put `canonical` on `physical`. Whoever was on `physical` takes the key `canonical` leaves (a swap).
    // Returns the canonical code that was displaced (or null).
    bind(canonical, physical) {
      if (!bindable(physical) || FIXED_KEYS.has(canonical) || canonical === 'Escape') return null;
      const from = b.phys(canonical), other = b.canon(physical);
      if (from === physical) return null;
      store[canonical] = physical;
      if (other !== canonical) store[other] = from;
      for (const c of Object.keys(store)) if (store[c] === c) delete store[c];
      inv = null;
      return other !== canonical ? other : null;
    },
    reset() { for (const c of Object.keys(store)) delete store[c]; inv = null; },
    // replace the whole table (a loaded setting); entries that would break the permutation are dropped
    load(table) {
      b.reset();
      if (!table || typeof table !== 'object') return;
      const used = new Set();
      for (const [c, p] of Object.entries(table)) if (typeof p === 'string' && bindable(p) && !used.has(p)) { store[c] = p; used.add(p); }
      // close the permutation: a key that was taken and has no new owner goes to whoever lost theirs
      const taken = new Set(Object.values(store)), freed = Object.keys(store).filter((c) => !taken.has(c));
      const orphans = [...taken].filter((p) => !Object.hasOwn(store, p));
      orphans.forEach((p, i) => { if (freed[i] != null) store[p] = freed[i]; });
      for (const c of Object.keys(store)) if (store[c] === c) delete store[c];
      inv = null;
    },
    get changed() { return Object.keys(store).length > 0; },
  };
  return b;
}

// ---------------------------------------------------------------- what to print for a key
const KEY_NAMES = {
  ShiftLeft: 'SHIFT', ShiftRight: 'R SHIFT', ControlLeft: 'CTRL', ControlRight: 'R CTRL', AltLeft: 'ALT', AltRight: 'R ALT',
  Space: 'SPACE', Enter: 'ENTER', NumpadEnter: 'NUM ENTER', Escape: 'ESC', Tab: 'TAB', Backspace: 'BKSP', CapsLock: 'CAPS',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Minus: '-', Equal: '=',
  BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  Insert: 'INS', Delete: 'DEL', Home: 'HOME', End: 'END', PageUp: 'PG UP', PageDown: 'PG DN', IntlBackslash: '\\',
  MOUSE: 'MOUSE', LS: 'L STICK', RS: 'R STICK',
};
// layout: an optional Map from navigator.keyboard.getLayoutMap() (what is printed on THIS keyboard: on AZERTY
// the key at KeyW is 'Z'). Without it, the US names.
export function keyLabel(code, layout = null) {
  if (!code) return '';
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  const printed = layout && layout.get && layout.get(code);
  if (printed && printed.trim()) return printed.toUpperCase();
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return 'NUM ' + code.slice(6).toUpperCase();
  return code.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase();
}

// ---------------------------------------------------------------- pad glyphs
// Three families of face-button names. Which one a pad wants is read from its id string; the player can
// pick one in Settings > Controls.
export const PAD_GLYPHS = {
  letters: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'MENU', 'LS', 'RS', '↑', '↓', '←', '→', 'HOME'],
  shapes: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'SHARE', 'OPTIONS', 'L3', 'R3', '↑', '↓', '←', '→', 'HOME'],
  swapped: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→', 'HOME'],
};
export function padFamily(id) {
  const s = String(id || '').toLowerCase();
  if (/054c|dualsense|dualshock|wireless controller|playstation/.test(s)) return 'shapes';
  if (/057e|joy-con|pro controller|nintendo/.test(s)) return 'swapped';
  return 'letters';
}
export function padIndex(code) { const m = /^Pad(\d+)$/.exec(code || ''); return m ? +m[1] : -1; }
export function padLabel(code, family = 'letters') {
  if (code === 'LS') return family === 'shapes' ? 'L STICK' : 'L STICK';
  if (code === 'RS') return 'R STICK';
  const i = typeof code === 'number' ? code : padIndex(code);
  if (i < 0) return '';
  return (PAD_GLYPHS[family] || PAD_GLYPHS.letters)[i] ?? 'B' + i;
}

// ---------------------------------------------------------------- sticks
// A round dead zone, rescaled so the stick starts from 0 at its edge (no jump). Writes out[0], out[1].
export function stick(x, y, dead, out) {
  const len = Math.hypot(x, y);
  if (!(len > dead)) { out[0] = 0; out[1] = 0; return out; }
  const k = Math.min(1, (len - dead) / (1 - dead)) / len;
  out[0] = x * k; out[1] = y * k;
  return out;
}
// the look stick's response: fine near the centre, full at the rim
export const lookCurve = (v) => Math.sign(v) * Math.abs(v) ** 1.6;
