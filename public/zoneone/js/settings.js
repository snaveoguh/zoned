// ZONE ONE · settings: what the player chose (graphics, sound, controls, comfort), kept on this device.
//
// STATUS (2026-12-14, paused): written, NOT wired in yet. Nothing imports this file; the game runs as before.
// docs/zoneone/core.md "Work in progress" says what is left to wire it up.
//
// One JSON object under ONE localStorage key, apart from the save slots: a new game keeps your settings.
// Pure logic (storage is handed in), so node can test it (scripts/zoneone/tests/settings.mjs).
//
// A setting is DEFINED once (its default, its range or options, how the menu shows it), by the core or by
// any feature in its init():
//   ctx.settings.define('radio.volume', { group: 'audio', label: 'RADIO', kind: 'range', def: 0.8, min: 0, max: 1, step: 0.05, fmt: 'pct' });
//   ctx.settings.get('radio.volume')             // the stored value, else the default
//   ctx.settings.on('radio.volume', (v) => ...)  // called on every change; returns a function that stops it
// The settings menu (js/features/hud.js) draws every defined setting in its group, so a feature gets a row
// in the menu by defining one. Ids are 'area.name'; values are booleans, numbers or strings.

export const GROUPS = [
  ['graphics', 'GRAPHICS'], ['camera', 'CAMERA'], ['audio', 'AUDIO'], ['controls', 'CONTROLS'], ['comfort', 'ACCESSIBILITY'], ['game', 'GAME'],
];

export function makeSettings({ key = 'zoneone-settings-v1', storage = null, enabled = true } = {}) {
  const defs = new Map();          // id -> spec, in the order they were defined
  const subs = new Map();          // id -> [fn]
  const any = [];
  let data = null;
  const load = () => {
    if (data) return data;
    data = {};
    if (enabled && storage) try {
      const o = JSON.parse(storage.getItem(key) || 'null');
      if (o && typeof o === 'object' && !Array.isArray(o)) data = o;
    } catch { /* unreadable or blocked: defaults */ }
    return data;
  };
  const flush = () => {
    if (!enabled || !storage) return false;
    try { storage.setItem(key, JSON.stringify(data)); return true; } catch { return false; }
  };
  // a stored value that no longer fits its definition falls back to the default
  const fit = (spec, v) => {
    if (!spec) return v;
    if (spec.kind === 'toggle') return typeof v === 'boolean' ? v : spec.def;
    if (spec.kind === 'range') {
      if (typeof v !== 'number' || !Number.isFinite(v)) return spec.def;
      return Math.min(spec.max, Math.max(spec.min, v));
    }
    if (spec.kind === 'choice') return spec.options.some((o) => o[0] === v) ? v : spec.def;
    return v === undefined ? spec.def : v;
  };
  const tell = (id, v, prev) => {
    for (const fn of subs.get(id) || []) try { fn(v, prev, id); } catch (e) { console.error(`[zone one] a listener for setting "${id}" threw`, e); }
    for (const fn of any) try { fn(id, v, prev); } catch (e) { console.error('[zone one] a settings listener threw', e); }
  };
  const s = {
    key,
    get persistent() { return enabled && !!storage; },
    // kind: 'range' { min, max, step, fmt? } | 'toggle' | 'choice' { options: [[value, label], ...] } | 'value' (no row in the menu)
    // also: group (GROUPS), label, hint (one line under the row), order, restart (true: applies on the next load)
    define(id, spec) {
      if (typeof id !== 'string' || !/^[a-z][a-z0-9]*(\.[a-zA-Z0-9]+)+$/.test(id)) throw new TypeError(`[zone one] a setting id is "area.name" (got ${JSON.stringify(id)})`);
      if (defs.has(id)) return defs.get(id);       // the first definition stands (a hot re-init must not throw)
      const d = { kind: 'value', group: null, label: id, order: defs.size, ...spec, id };
      if (d.kind === 'choice' && !Array.isArray(d.options)) throw new TypeError(`[zone one] setting "${id}": a choice needs options`);
      if (d.kind === 'range' && !(d.max > d.min)) throw new TypeError(`[zone one] setting "${id}": a range needs min < max`);
      defs.set(id, d);
      return d;
    },
    spec(id) { return defs.get(id) || null; },
    // every defined setting of a group, in menu order
    list(group) { return [...defs.values()].filter((d) => d.group === group && d.kind !== 'value').sort((a, b) => a.order - b.order); },
    get(id) {
      const d = load(), spec = defs.get(id);
      return Object.hasOwn(d, id) ? fit(spec, d[id]) : spec ? spec.def : undefined;
    },
    // true if the value changed
    set(id, v) {
      const spec = defs.get(id), prev = s.get(id);
      v = fit(spec, v);
      if (spec && spec.kind === 'range' && spec.step) v = +(Math.round((v - spec.min) / spec.step) * spec.step + spec.min).toFixed(6);
      if (v === prev || (typeof v === 'object' && JSON.stringify(v) === JSON.stringify(prev))) return false;
      load()[id] = v; flush(); tell(id, v, prev);
      return true;
    },
    isDefault(id) { return !Object.hasOwn(load(), id); },
    // back to the defaults: one setting, one group, or (no argument) everything
    reset(what) {
      const d = load();
      const ids = what == null ? Object.keys(d) : defs.has(what) || Object.hasOwn(d, what) ? [what] : [...defs.values()].filter((x) => x.group === what).map((x) => x.id);
      for (const id of ids) {
        if (!Object.hasOwn(d, id)) continue;
        const prev = s.get(id); delete d[id];
        const now = s.get(id);
        if (now !== prev) tell(id, now, prev);
      }
      flush();
    },
    on(id, fn) {
      if (typeof id === 'function') { any.push(id); return () => { const i = any.indexOf(id); if (i >= 0) any.splice(i, 1); }; }
      let l = subs.get(id); if (!l) subs.set(id, (l = []));
      l.push(fn);
      return () => { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); };
    },
    // step a setting the way the menu's left / right does: dir -1 | +1. Returns the new value.
    nudge(id, dir) {
      const spec = defs.get(id); if (!spec) return undefined;
      const v = s.get(id);
      if (spec.kind === 'toggle') s.set(id, !v);
      else if (spec.kind === 'range') s.set(id, v + dir * (spec.step || (spec.max - spec.min) / 20));
      else if (spec.kind === 'choice') {
        const i = spec.options.findIndex((o) => o[0] === v), n = spec.options.length;
        s.set(id, spec.options[((i < 0 ? 0 : i) + dir + n) % n][0]);
      }
      return s.get(id);
    },
    // how the menu prints a value
    show(id) {
      const spec = defs.get(id), v = s.get(id);
      if (!spec) return String(v);
      if (spec.kind === 'toggle') return v ? 'ON' : 'OFF';
      if (spec.kind === 'choice') return (spec.options.find((o) => o[0] === v) || [0, String(v)])[1];
      if (spec.kind === 'range') {
        if (typeof spec.fmt === 'function') return spec.fmt(v);
        if (spec.fmt === 'pct') return Math.round(v * 100) + '%';
        if (spec.fmt === 'deg') return Math.round(v) + '°';
        if (spec.fmt === 'x') return v.toFixed(2).replace(/0$/, '') + 'x';
        return String(+v.toFixed(2));
      }
      return String(v);
    },
    all() { const o = {}; for (const id of defs.keys()) o[id] = s.get(id); return o; },
  };
  return s;
}

// The core's own settings. (Features add theirs with ctx.settings.define in init.)
export function defineCoreSettings(s, { reduceMotion = false } = {}) {
  const preset = [['auto', 'AUTO'], ['low', 'LOW'], ['medium', 'MEDIUM'], ['high', 'HIGH'], ['ultra', 'ULTRA']];
  // ---- graphics
  s.define('gfx.preset', { group: 'graphics', label: 'QUALITY', kind: 'choice', def: 'auto', options: preset, hint: 'AUTO picks a preset for this GPU. Light density changes on the next load.' });
  s.define('gfx.dynres', { group: 'graphics', label: 'DYNAMIC RESOLUTION', kind: 'toggle', def: true, hint: 'Lowers the render resolution when frames run long, raises it when there is room.' });
  s.define('gfx.scale', { group: 'graphics', label: 'RENDER SCALE', kind: 'choice', def: 'preset', options: [['preset', 'PRESET'], [0.5, '50%'], [0.6, '60%'], [0.7, '70%'], [0.8, '80%'], [0.9, '90%'], [1, '100%']], hint: 'A fixed scale switches dynamic resolution off.' });
  s.define('gfx.msaa', { group: 'graphics', label: 'ANTI-ALIASING', kind: 'choice', def: 'preset', options: [['preset', 'PRESET'], [0, 'OFF'], [2, '2x MSAA'], [4, '4x MSAA']] });
  s.define('gfx.shadow', { group: 'graphics', label: 'SUN SHADOWS', kind: 'choice', def: 'preset', options: [['preset', 'PRESET'], [1024, 'LOW'], [2048, 'MEDIUM'], [4096, 'HIGH']] });
  s.define('gfx.fog', { group: 'graphics', label: 'LIGHT SHAFTS', kind: 'choice', def: 'preset', options: [['preset', 'PRESET'], ['low', 'LOW'], ['medium', 'MEDIUM'], ['high', 'HIGH'], ['ultra', 'ULTRA']] });
  s.define('gfx.fps', { group: 'graphics', label: 'SHOW FRAME RATE', kind: 'toggle', def: true });
  // ---- camera
  s.define('cam.fov', { group: 'camera', label: 'FIELD OF VIEW', kind: 'range', def: 74, min: 55, max: 100, step: 1, fmt: 'deg' });
  s.define('cam.bodycam', { group: 'camera', label: 'BODYCAM LENS', kind: 'range', def: 1, min: 0, max: 1.5, step: 0.05, fmt: 'pct', hint: 'Barrel distortion, colour fringe, vignette and sensor grain.' });
  s.define('cam.sway', { group: 'camera', label: 'CAMERA SWAY', kind: 'range', def: 1, min: 0, max: 1.5, step: 0.05, fmt: 'pct', hint: 'Head bob and the lag and roll of the bodycam as you turn.' });
  s.define('cam.mblur', { group: 'camera', label: 'MOTION BLUR', kind: 'range', def: 0, min: 0, max: 1, step: 0.05, fmt: 'pct' });
  s.define('cam.shoulder', { group: 'camera', label: 'THIRD-PERSON SHOULDER', kind: 'choice', def: 'right', options: [['right', 'RIGHT'], ['left', 'LEFT']] });
  s.define('cam.brightness', { group: 'camera', label: 'BRIGHTNESS', kind: 'range', def: 0, min: -1, max: 1, step: 0.1, fmt: (v) => (v > 0 ? '+' : '') + v.toFixed(1) + ' EV' });
  // ---- audio
  s.define('audio.master', { group: 'audio', label: 'MASTER VOLUME', kind: 'range', def: 1, min: 0, max: 1, step: 0.05, fmt: 'pct' });
  s.define('audio.ambience', { group: 'audio', label: 'AMBIENCE', kind: 'range', def: 1, min: 0, max: 1, step: 0.05, fmt: 'pct', hint: 'Wind through the broken glass and the drones far off.' });
  s.define('audio.focus', { group: 'audio', label: 'MUTE WHEN IN THE BACKGROUND', kind: 'toggle', def: true });
  // ---- controls (the bindings themselves are 'input.keys' / 'input.pad', drawn by the menu's own rebind list)
  s.define('input.sens', { group: 'controls', label: 'MOUSE SENSITIVITY', kind: 'range', def: 1, min: 0.2, max: 3, step: 0.05, fmt: 'x' });
  s.define('input.invertY', { group: 'controls', label: 'INVERT MOUSE Y', kind: 'toggle', def: false });
  s.define('input.padSens', { group: 'controls', label: 'STICK SENSITIVITY', kind: 'range', def: 1, min: 0.3, max: 3, step: 0.05, fmt: 'x' });
  s.define('input.padInvertY', { group: 'controls', label: 'INVERT STICK Y', kind: 'toggle', def: false });
  s.define('input.deadzone', { group: 'controls', label: 'STICK DEAD ZONE', kind: 'range', def: 0.15, min: 0.05, max: 0.4, step: 0.01, fmt: 'pct' });
  s.define('input.southpaw', { group: 'controls', label: 'SWAP STICKS', kind: 'toggle', def: false });
  s.define('input.rumble', { group: 'controls', label: 'VIBRATION', kind: 'toggle', def: true });
  s.define('input.glyphs', { group: 'controls', label: 'BUTTON GLYPHS', kind: 'choice', def: 'auto', options: [['auto', 'AUTO'], ['letters', 'A B X Y'], ['shapes', '✕ ○ □ △'], ['swapped', 'B A Y X']] });
  s.define('input.keys', { kind: 'value', def: {} });      // { canonical code: physical code } where it differs
  s.define('input.pad', { kind: 'value', def: {} });
  // ---- accessibility
  s.define('comfort.reduceMotion', { group: 'comfort', label: 'REDUCE MOTION', kind: 'toggle', def: !!reduceMotion, hint: 'No head bob, camera sway, motion blur, lens distortion or blinking HUD.' });
  s.define('comfort.subtitles', { group: 'comfort', label: 'SUBTITLES', kind: 'toggle', def: true });
  s.define('comfort.subSize', { group: 'comfort', label: 'SUBTITLE SIZE', kind: 'choice', def: 'm', options: [['s', 'SMALL'], ['m', 'MEDIUM'], ['l', 'LARGE'], ['xl', 'EXTRA LARGE']] });
  s.define('comfort.subBack', { group: 'comfort', label: 'SUBTITLE BACKGROUND', kind: 'toggle', def: true });
  s.define('comfort.speaker', { group: 'comfort', label: 'SPEAKER NAMES', kind: 'toggle', def: true });
  s.define('comfort.hudScale', { group: 'comfort', label: 'HUD SIZE', kind: 'range', def: 1, min: 0.8, max: 1.6, step: 0.05, fmt: 'pct' });
  s.define('comfort.holdCrouch', { group: 'comfort', label: 'CROUCH', kind: 'choice', def: 'hold', options: [['hold', 'HOLD'], ['toggle', 'TOGGLE']] });
  return s;
}
