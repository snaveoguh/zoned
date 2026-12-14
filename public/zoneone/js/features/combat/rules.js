// ZONE ONE · combat · the rules.
//
// Numbers and logic with no three.js and no DOM in them, so node can test every line
// (scripts/zoneone/tests/combat.mjs). Everything the rest of the combat feature decides, it decides here:
// what a bullet goes through, how a gun cycles, what you carry, how loud you are, what a uniform is worth.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

// a small repeatable random (mulberry32): shots and scatter replay the same in a test
export function makeRng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- surfaces
// What a bullet meets. `resist` is the energy a metre of it costs (a bullet has `power`, below); `sheet`
// is a flat cost for something with no thickness to measure (a pane, a tarp). `fx` is what flies off,
// `decal` the mark (a cell of the decal atlas, -1 none), `snd` the sound.
export const SURFACES = {
  concrete: { resist: 12, fx: 'dust', decal: 0, snd: 'thud' },
  plaster: { resist: 9, fx: 'dust', decal: 0, snd: 'thud' },
  tile: { resist: 14, fx: 'chip', decal: 0, snd: 'crack' },
  wood: { resist: 11, fx: 'splinter', decal: 1, snd: 'knock' },
  metal: { resist: 40, fx: 'spark', decal: 2, snd: 'ping' },
  tin: { resist: 5, fx: 'spark', decal: 2, snd: 'ping' },
  plastic: { resist: 6, fx: 'chip', decal: 1, snd: 'knock' },
  fabric: { resist: 3, fx: 'puff', decal: 3, snd: 'pat' },
  card: { resist: 2, fx: 'puff', decal: 3, snd: 'pat' },
  glass: { sheet: 0.04, fx: 'shard', decal: 4, snd: 'tink' },
  water: { resist: 4, fx: 'splash', decal: -1, snd: 'pat' },
  robot: { resist: 40, fx: 'spark', decal: 2, snd: 'ping' },
};

// the flat's own meshes are named after their material key (build.js): that name is the surface
const BY_KEY = {
  floorTile: 'tile', floorConc: 'concrete', floorWood: 'wood', wallPaint: 'plaster', wallPaper: 'plaster',
  wallTile: 'tile', wallPlaster: 'plaster', ceiling: 'plaster', facade: 'concrete', rust: 'metal',
  frame: 'plastic', darkFrame: 'metal', steel: 'metal', counter: 'wood', cupboard: 'wood', fabric: 'fabric',
  mattress: 'fabric', blanket: 'fabric', card: 'card', can: 'tin', debris: 'concrete', black: 'metal',
};
const GUESS = [
  [/glass|window|pane/, 'glass'], [/steel|metal|iron|rust|pipe|rail|grate|robot|drone/, 'metal'],
  [/wood|plank|door|crate|timber/, 'wood'], [/card|paper|box/, 'card'], [/cloth|fabric|tarp|canvas|curtain|mattress/, 'fabric'],
  [/tile|ceramic/, 'tile'], [/plastic|pvc|vinyl/, 'plastic'], [/water|puddle/, 'water'], [/plaster|paint|wall/, 'plaster'],
];
// `hint` is what a mesh says about itself (userData.surface); `name` its name; `metal` its metalness (> 0.5 reads as metal)
export function surfaceOf(name, hint, metal = 0) {
  if (hint && SURFACES[hint]) return hint;
  if (name) {
    if (BY_KEY[name]) return BY_KEY[name];
    const n = String(name).toLowerCase();
    for (let i = 0; i < GUESS.length; i++) if (GUESS[i][0].test(n)) return GUESS[i][1];
  }
  return metal > 0.5 ? 'metal' : 'concrete';
}

// ---------------------------------------------------------------- a shot through the world
// The ray caster (damage.js) hands over every face the ray crosses, near to far:
//   { t, front, id, surf, sheet, target, pass }
//     t       metres along the ray
//     front   the ray enters through this face (false: it leaves through it)
//     id      which solid the face belongs to (a number: one per mesh), so entries pair with exits
//     surf    a SURFACES key
//     sheet   it has no back to find (a pane, a one-sided wall that should let bullets by)
//     target  a damageable's handle, or null
//     pass    a target the bullet carries on through (a bottle)
// walkShot() spends the bullet's power along them and writes what happened:
//   out.list[k] = { kind: IN | OUT | STOP, i (index into hits), e (share of the power left, 0..1) }
// IN: went in (and came out again, or it's a sheet / a passing target); OUT: where it left a solid;
// STOP: where it stayed. out.stopT is how far it got (Infinity: it left the world).
export const IN = 1, OUT = 2, STOP = 3;
export function makeShotResult(max = 16) {
  const list = [];
  for (let i = 0; i < max; i++) list.push({ kind: 0, i: 0, e: 0 });
  return { list, n: 0, stopT: Infinity, energy: 0, max };
}
const SEAM = 2e-3;   // two boxes of one wall meet: an exit and an entry this close are the same solid going on
export function walkShot(hits, n, power, out) {
  out.n = 0; out.stopT = Infinity; out.energy = power;
  let e = power;
  const push = (kind, i) => { if (out.n < out.max) { const r = out.list[out.n++]; r.kind = kind; r.i = i; r.e = Math.max(0, e) / power; } };
  for (let i = 0; i < n; i++) hits[i].used = false;
  for (let i = 0; i < n; i++) {
    const h = hits[i];
    if (h.used) continue;
    if (h.target) {
      // one bullet hits one target once (its far side doesn't count again)
      let again = false;
      for (let k = 0; k < out.n; k++) if (hits[out.list[k].i].target === h.target) { again = true; break; }
      if (again) continue;
      if (h.pass) { push(IN, i); e -= 0.05; if (e <= 0) { out.stopT = h.t; break; } continue; }
      push(STOP, i); out.stopT = h.t; e = 0; break;
    }
    const S = SURFACES[h.surf] || SURFACES.concrete;
    if (h.sheet || S.sheet != null) {
      const cost = S.sheet != null ? S.sheet : 0.05;
      if (e <= cost) { push(STOP, i); out.stopT = h.t; e = 0; break; }
      e -= cost; push(IN, i);
      continue;
    }
    if (!h.front) continue;   // the back of something we never entered (the shot began inside it)
    // a solid: follow it to where it lets the bullet out (faces of the same mesh, counted in and out)
    let exit = -1, depth = 1;
    for (let j = i + 1; j < n; j++) {
      const g = hits[j];
      if (g.id !== h.id || g.used || g.target) continue;
      g.used = true;
      if (g.front) { depth++; continue; }
      if (--depth > 0) continue;
      let seam = false;
      for (let k = j + 1; k < n && hits[k].t - g.t < SEAM; k++) if (hits[k].id === h.id && hits[k].front && !hits[k].used) { seam = true; break; }
      if (!seam) { exit = j; break; }
    }
    if (exit < 0) { push(STOP, i); out.stopT = h.t; e = 0; break; }
    const cost = S.resist * Math.max(hits[exit].t - h.t, 0.003);
    if (cost >= e) { push(STOP, i); out.stopT = h.t; e = 0; break; }
    e -= cost;
    push(IN, i); push(OUT, exit);
  }
  out.energy = Math.max(0, e);
  return out;
}

// ---------------------------------------------------------------- weapons
// power: what it can go through (an interior wall of the flat costs about 1, a 30 cm outside wall 3.6).
// interval: seconds between shots (the rifle's includes working the bolt). spread in radians, hip and aimed.
// noise: how far the shot is heard, in metres. Everything fictional: no real maker, no real model.
export const WEAPONS = {
  pistol: {
    id: 'pistol', name: 'SUPPRESSED PISTOL', ammo: 'ammo_pistol', mag: 8, damage: 34, power: 0.55, range: 70,
    interval: 0.17, hip: 0.018, aim: 0.0035, bloom: 0.014, bloomMax: 0.06, recover: 0.11, moveK: 1.4,
    kick: 0.021, kickSide: 0.007, reload: 1.9, draw: 0.42, holster: 0.28, zoom: 1.22, aimTime: 0.16,
    noise: 9, silenced: true, flash: 0.3, tracer: 0.18, bolt: false,
  },
  rifle: {
    id: 'rifle', name: 'SCAVENGED RIFLE', ammo: 'ammo_rifle', mag: 5, damage: 96, power: 2.4, range: 320,
    interval: 1.12, hip: 0.034, aim: 0.0011, bloom: 0.03, bloomMax: 0.06, recover: 0.07, moveK: 2.2,
    kick: 0.062, kickSide: 0.018, reload: 2.9, draw: 0.62, holster: 0.4, zoom: 1.85, aimTime: 0.26,
    noise: 75, silenced: false, flash: 1, tracer: 1, bolt: true,
  },
};

// One gun's clock. Pure: pull() / startReload() / step(dt) and it tells you what happened.
//   state: 'away' (not in the hands) | 'draw' | 'idle' | 'fire' (until the next shot is possible) | 'dry' | 'reload' | 'holster'
export class Gun {
  constructor(def, mag = 0) {
    this.def = def; this.mag = mag; this.state = 'away'; this.t = 0; this.dur = 0;
    this.bloom = 0; this.shots = 0; this.sinceShot = 99; this.took = 0;
  }
  get ready() { return this.state === 'idle'; }
  get out() { return this.state !== 'away'; }
  // 0..1 through the state it is in (what the animation reads)
  get progress() { return this.dur > 0 ? clamp(1 - this.t / this.dur, 0, 1) : 1; }
  _go(state, dur) { this.state = state; this.t = this.dur = dur; }
  draw() { this._go('draw', this.def.draw); }
  holster() { if (this.state !== 'away') this._go('holster', this.def.holster); }
  stow() { this.state = 'away'; this.t = this.dur = 0; }
  // 'fire', 'dry' or null (not ready)
  pull() {
    if (this.state !== 'idle') return null;
    if (this.mag <= 0) { this._go('dry', 0.22); return 'dry'; }
    this.mag--; this.shots++; this.sinceShot = 0;
    this.bloom = Math.min(this.def.bloomMax, this.bloom + this.def.bloom);
    this._go('fire', this.def.interval);
    return 'fire';
  }
  // true if a reload began (there is room in the magazine and something in the pocket)
  startReload(reserve) {
    if (this.state !== 'idle' && this.state !== 'dry') return false;
    if (this.mag >= this.def.mag || reserve <= 0) return false;
    this._go('reload', this.def.reload);
    return true;
  }
  // null, or what just ended: 'drawn' | 'ready' | 'reloaded' (this.took rounds left the reserve) | 'holstered'
  step(dt, reserve = 0) {
    this.sinceShot += dt;
    if (this.bloom > 0) this.bloom = Math.max(0, this.bloom - this.def.recover * dt);
    if (this.state === 'idle' || this.state === 'away') return null;
    this.t -= dt;
    if (this.t > 0) return null;
    const was = this.state;
    this.state = 'idle'; this.t = this.dur = 0;
    if (was === 'reload') { this.took = Math.min(this.def.mag - this.mag, Math.max(0, reserve)); this.mag += this.took; return 'reloaded'; }
    if (was === 'holster') { this.state = 'away'; return 'holstered'; }
    return was === 'draw' ? 'drawn' : 'ready';
  }
}

// the cone a shot can land in, in radians. aim 0..1 (down the sights), speed in m/s, crouch 0..1
export function spreadOf(gun, aim, speed, crouch, airborne) {
  const d = gun.def;
  let s = lerp(d.hip, d.aim, aim) * (1 + Math.min(1, speed / 4.4) * d.moveK * lerp(1, 0.5, aim));
  if (crouch > 0.5) s *= 0.72;
  if (airborne) s *= 2.6;
  return s + gun.bloom * lerp(1, 0.35, aim);
}
// damage after distance and after what the bullet already went through (share of its power left, 0..1)
export function damageAt(def, dist, left = 1) {
  const far = clamp((dist - def.range * 0.35) / (def.range * 0.65), 0, 1);
  return def.damage * lerp(1, 0.5, far) * Math.sqrt(clamp(left, 0, 1));
}

// ---------------------------------------------------------------- what you carry
// kind: weapon | ammo | throwable | heal | outfit | item (anything another feature defines: a key, papers).
// slot: its place on the hotbar (1..5), if it has one. max: how many fit in the pockets.
export const ITEMS = {
  pistol: { name: 'SUPPRESSED PISTOL', kind: 'weapon', slot: 1, max: 1, note: 'Quiet. Eight rounds. Stops in walls.' },
  rifle: { name: 'SCAVENGED RIFLE', kind: 'weapon', slot: 2, max: 1, note: 'Bolt action. Goes through a wall. Everyone hears it.' },
  bottle: { name: 'GLASS BOTTLE', kind: 'throwable', slot: 3, max: 3, note: 'Throw it. Things turn to look at where it lands.' },
  emp: { name: 'EMP CHARGE', kind: 'throwable', slot: 4, max: 3, note: 'Blinds machines within a few metres, for a few seconds.' },
  bandage: { name: 'FIELD DRESSING', kind: 'heal', slot: 5, max: 3, note: 'Hold still and it gives back 45.' },
  ammo_pistol: { name: 'PISTOL ROUNDS', kind: 'ammo', max: 64 },
  ammo_rifle: { name: 'RIFLE ROUNDS', kind: 'ammo', max: 30 },
  outfit_utility: { name: 'GREY UTILITY UNIFORM', kind: 'outfit', max: 1, outfit: 'utility' },
  outfit_warden: { name: 'WARDEN COAT', kind: 'outfit', max: 1, outfit: 'warden' },
};
export const HOTBAR = ['pistol', 'rifle', 'bottle', 'emp', 'bandage'];

export class Inventory {
  constructor(defs = ITEMS) { this.defs = Object.assign(Object.create(null), defs); this.n = Object.create(null); this.onChange = null; }
  // another feature's own thing (a key, papers): ctx.inventory.define('gate_pass', { name: 'GATE PASS', kind: 'item', max: 1 })
  define(id, def) { if (typeof id !== 'string' || !def || typeof def.name !== 'string') throw new TypeError('[combat] inventory.define(id, { name, kind?, max? })'); if (!this.defs[id]) this.defs[id] = { kind: 'item', max: 99, ...def }; return this.defs[id]; }
  def(id) { return this.defs[id] || null; }
  count(id) { return this.n[id] | 0; }
  has(id, n = 1) { return this.count(id) >= n; }
  room(id) { const d = this.defs[id]; return d ? Math.max(0, (d.max ?? 99) - this.count(id)) : 0; }
  // how many went in (the pockets have a limit)
  add(id, n = 1) {
    const k = Math.min(this.room(id), Math.max(0, Math.floor(n)));
    if (k > 0) { this.n[id] = this.count(id) + k; if (this.onChange) this.onChange(id, k); }
    return k;
  }
  // how many came out
  remove(id, n = 1) {
    const k = Math.min(this.count(id), Math.max(0, Math.floor(n)));
    if (k > 0) { this.n[id] = this.count(id) - k; if (this.onChange) this.onChange(id, -k); }
    return k;
  }
  ids() { const out = []; for (const id in this.n) if (this.n[id] > 0) out.push(id); return out; }
  toJSON() { const o = {}; for (const id in this.n) if (this.n[id] > 0) o[id] = this.n[id]; return o; }
  load(o) {
    for (const id in this.n) this.n[id] = 0;
    if (o && typeof o === 'object') for (const id in o) if (this.defs[id]) this.n[id] = clamp(o[id] | 0, 0, this.defs[id].max ?? 99);
    if (this.onChange) this.onChange(null, 0);
  }
}
// the next hotbar slot that has something in it (dir +1 / -1), from `held` (an item id or null). null: nothing to hold
export function nextHeld(inv, held, dir = 1) {
  const n = HOTBAR.length, at = held ? HOTBAR.indexOf(held) : (dir > 0 ? -1 : n);
  for (let k = 1; k <= n; k++) {
    const id = HOTBAR[(((at + dir * k) % n) + n) % n];
    if (inv.has(id)) return id;
  }
  return null;
}

// ---------------------------------------------------------------- what you wear
// A clothing set is worth a number: how fast perception builds on you. 1 is a stranger in plain sight;
// below 1 eyes slide past, above 1 they stick. It depends on where you are (the zone, 5 the slums .. 1 the
// centre), and on what you do: a drawn weapon, running, creeping about in a uniform.
//   zone[z]: the multiplier in Zone z. armed: times this with a weapon in the hands (a warden carries one).
export const OUTFITS = {
  rags: { id: 'rags', name: 'ZONE 5 RAGS', zone: [0, 3.0, 2.4, 1.8, 1.3, 0.85], armed: 2.2, sneak: 0.9, note: 'Nobody in Zone 5 looks twice. Everybody further in does.' },
  utility: { id: 'utility', name: 'GREY UTILITY UNIFORM', zone: [0, 1.1, 0.8, 0.5, 0.5, 0.9], armed: 2.6, sneak: 1.3, note: 'Maintenance crews walk through checkpoints. They do not carry guns.' },
  warden: { id: 'warden', name: 'WARDEN COAT', zone: [0, 0.7, 0.4, 0.35, 0.4, 0.6], armed: 1, sneak: 1.5, note: 'Wardens are armed and unhurried. Run, and the coat stops working.' },
};
export const OUTFIT_IDS = ['rags', 'utility', 'warden'];
// f: { armed, sprint, crouch, blown }. The multiplier perception should use (ctx.player.suspicion).
export function suspicionOf(outfitId, zone, f) {
  const o = OUTFITS[outfitId] || OUTFITS.rags;
  const z = clamp(zone | 0 || 5, 1, 5);
  let s = o.zone[z];
  if (f) {
    if (f.blown) s = Math.max(s, OUTFITS.rags.zone[z] * 1.5);   // seen changing, or seen shooting in it
    if (f.armed) s *= o.armed;
    if (f.sprint) s *= o.id === 'rags' ? 1.3 : 1.7;
    if (f.crouch) s *= o.sneak;
  }
  return clamp(s, 0.1, 8);
}

// ---------------------------------------------------------------- how loud you are
// Radius in metres: something with ears hears you inside it (and may hear less through a wall: its call).
export const NOISE = {
  crouch: 1.2, walk: 4, sprint: 11, land: 7, glass: 1.9,   // glass: times this on broken glass, unless you creep
  dry: 2, reload: 2.5, takedown: 3, bottle: 14, emp: 22, cloth: 1.5,
};
// speed in m/s (the body walks at 1.6, runs at 4.4, creeps at 1.2), crouch 0..1
export function moveNoise(speed, crouch, grounded) {
  if (!grounded || speed < 0.2) return 0;
  if (crouch > 0.5) return NOISE.crouch * Math.min(1, speed / 1.2);
  if (speed <= 1.8) return NOISE.walk * Math.min(1, speed / 1.6);
  return lerp(NOISE.walk, NOISE.sprint, clamp((speed - 1.8) / 2.6, 0, 1));
}
// a loudness that jumps up at once and dies away (what state.stealth.noise holds between events)
export function decayNoise(level, heard, dt, half = 0.35) {
  const l = level * Math.pow(0.5, dt / half);
  return heard > l ? heard : (l < 0.05 ? 0 : l);
}

// ---------------------------------------------------------------- your body
export class Health {
  constructor(max = 100) { this.max = max; this.hp = max; this.alive = true; this.sinceHit = 99; }
  // how much it took
  hurt(n) {
    if (!this.alive || !(n > 0)) return 0;
    const d = Math.min(this.hp, n);
    this.hp -= d; this.sinceHit = 0;
    if (this.hp <= 0) { this.hp = 0; this.alive = false; }
    return d;
  }
  heal(n) { if (!this.alive || !(n > 0)) return 0; const d = Math.min(this.max - this.hp, n); this.hp += d; return d; }
  // left alone for a while, a bad wound closes a little: back to a third, never more
  step(dt) {
    this.sinceHit += dt;
    const floor = this.max * 0.34;
    if (this.alive && this.sinceHit > 7 && this.hp < floor) this.hp = Math.min(floor, this.hp + 3.5 * dt);
  }
  revive() { this.hp = this.max; this.alive = true; this.sinceHit = 99; }
}
export const BANDAGE = { heal: 45, time: 2.2 };

// ---------------------------------------------------------------- things that can be hurt
// The bookkeeping behind ctx.damageable (damage.js adds the ray casting). `obj` is anything with a
// `.parent` chain (a THREE.Object3D): a hit on a child finds the registered ancestor.
export class Damageables {
  constructor() { this.list = []; this.byObj = new Map(); this.seq = 0; this.version = 0; this.onHit = null; this.onKill = null; }
  register(obj, opts = {}) {
    if (!obj || typeof obj !== 'object') throw new TypeError('[combat] damageable.register(obj, opts): obj must be an object');
    const old = this.byObj.get(obj); if (old) this.unregister(old);
    const hp = opts.hp == null ? 100 : +opts.hp;
    const h = {
      id: ++this.seq, obj, hp, maxHp: hp, dead: false, disabled: 0,
      onHit: opts.onHit || null, onDeath: opts.onDeath || null, onEmp: opts.onEmp || null, onTakedown: opts.onTakedown || null,
      surface: opts.surface || 'robot', pass: !!opts.pass, shape: opts.shape || null, decals: opts.decals !== false,
      takedown: opts.takedown ?? !!opts.onTakedown, forward: opts.forward || null, centre: opts.centre || null,
      scale: opts.scale || null, tags: opts.tags || null, label: opts.label || null, data: opts.data ?? null,
    };
    h.remove = () => this.unregister(h);
    this.list.push(h); this.byObj.set(obj, h); this.version++;
    return h;
  }
  unregister(x) {
    const h = x && x.obj && x.id ? x : this.byObj.get(x);
    if (!h) return false;
    const i = this.list.indexOf(h); if (i < 0) return false;
    this.list.splice(i, 1); this.byObj.delete(h.obj); this.version++;
    return true;
  }
  // the handle for an object or any child of it (a hit mesh), or null
  find(obj) {
    for (let o = obj, n = 0; o && n < 12; o = o.parent, n++) { const h = this.byObj.get(o); if (h) return h; }
    return null;
  }
  // info: { damage, kind ('bullet' | 'melee' | 'blast' | 'throw' | 'emp'), ... }. Returns what it took.
  // A handle's own scale table trims kinds ({ bullet: 0.5, melee: 2 }); hp Infinity takes hits and never dies.
  damage(x, info) {
    const h = x && x.obj && x.id ? x : this.find(x);
    if (!h || h.dead) return 0;
    const k = h.scale && info.kind in h.scale ? h.scale[info.kind] : 1;
    const dealt = Math.min(h.hp, Math.max(0, info.damage * k));
    h.hp -= dealt;
    info.target = h.obj; info.handle = h; info.dealt = dealt; info.killed = h.hp <= 0;
    if (h.onHit) h.onHit(info, h);
    if (this.onHit) this.onHit(info, h);
    if (h.hp <= 0 && !h.dead) {
      h.dead = true;
      if (h.onDeath) h.onDeath(info, h);
      if (this.onKill) this.onKill(info, h);
    }
    return dealt;
  }
}

// ---------------------------------------------------------------- a takedown
// From behind: you are within `range` of it and inside the cone at its back. (fx, fz) is the way it faces,
// (px, pz) you, (tx, tz) it. All on the floor plane.
export const TAKEDOWN = { range: 1.55, cone: 0.3, time: 0.85 };
export function isBehind(px, pz, tx, tz, fx, fz, range = TAKEDOWN.range, cone = TAKEDOWN.cone) {
  const dx = px - tx, dz = pz - tz, d = Math.hypot(dx, dz);
  if (d > range || d < 1e-4) return false;
  const fl = Math.hypot(fx, fz) || 1;
  return (dx * fx + dz * fz) / (d * fl) < -cone;
}

// ---------------------------------------------------------------- things you throw
export const THROW = { speed: 11.5, lob: 0.2, gravity: 9.81, charge: 0.55, minSpeed: 5.5 };
export const EMP = { radius: 6.5, seconds: 7, fuse: 1.3 };
// held: seconds the throw was held (a longer hold throws further, up to `charge`)
export function throwSpeed(held) { return lerp(THROW.minSpeed, THROW.speed, smooth(held / THROW.charge)); }
