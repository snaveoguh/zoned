// ZONE ONE · guards · the threat model (what ctx.threat is).
//
// Who can see you, who heard you, how sure they are, and how hard the Programme is looking: one model that
// every guard (robot dog, drone, later a human warden or a camera) plugs a "perceiver" into, and that every
// other feature reads. It is pure: no three.js, no DOM, no clock of its own. The `guards` system feeds it the
// player and a line-of-sight test; scripts/zoneone/tests/guards.mjs runs it in node.
//
//   states   idle -> suspicious -> hunting -> alert (searching) -> suspicious -> idle      (per perceiver)
//            the model's `status` is the highest state any perceiver is in
//   heat     0 … 5, a float; `level` is it rounded up (heat 2.5 is level 3). It rises when you are noticed (1),
//            spotted (2), spotted again (+0.5 each time: they remember your face for the whole run) and the
//            longer a hunt goes on; it cools, one level per `cool` seconds, once everyone is back to idle.
//            HEAT[level] says what that buys.
//   zones    ZONES[5] (the outer ring, where the flat is) … ZONES[1] (the centre): the difficulty table
//   events   threat:near · alert:raised · alert:cleared · heat:changed · threat:state · threat:stunned
//
// Docs: docs/zoneone/guards.md.

export const STATES = Object.freeze(['idle', 'suspicious', 'alert', 'hunting']);
export const IDLE = 0, SUSPICIOUS = 1, ALERT = 2, HUNTING = 3;

const D2R = Math.PI / 180;
const zoneRow = (zone, o) => Object.freeze({ zone, ...o, fov: o.fov * D2R });

// The difficulty table: one row per ring. Everything a guard does reads its numbers from the row of the ring
// it is in, so a ring gets harder by changing a line here.
//   sight      how far a guard's lamp sees a standing, moving adult (metres)
//   fov        half-angle of that lamp's cone (degrees here, radians in the table)
//   react      seconds of clear sight at mid range before "seen" becomes "spotted"
//   hearing    multiplier on every noise radius
//   memory     seconds a guard keeps hunting after it lost sight
//   search     seconds of searching after that
//   cool       seconds for one level of heat to drain once everyone is idle
//   walk/hunt  patrol and pursuit speed of a dog (m/s). You walk 1.6, run 4.4
//   stunRange  how close a dog must be to stun you (metres); charge: seconds it takes to fire
//   near       the radius of 'threat:near' (metres)
//   relay      seconds before one guard's sighting reaches the others
//   units      dogs that come for you once you are spotted (HEAT can ask for more)
export const ZONES = Object.freeze({
  5: zoneRow(5, { sight: 11, fov: 22, react: 2.6, hearing: 0.8, memory: 9, search: 16, cool: 40, walk: 0.85, hunt: 3.6, stunRange: 3.0, charge: 1.2, near: 8, relay: 3.0, units: 1 }),
  4: zoneRow(4, { sight: 14, fov: 25, react: 2.0, hearing: 1.0, memory: 13, search: 24, cool: 65, walk: 0.95, hunt: 4.1, stunRange: 3.4, charge: 1.0, near: 10, relay: 2.0, units: 2 }),
  3: zoneRow(3, { sight: 17, fov: 28, react: 1.5, hearing: 1.15, memory: 18, search: 34, cool: 100, walk: 1.05, hunt: 4.6, stunRange: 3.8, charge: 0.85, near: 12, relay: 1.2, units: 2 }),
  2: zoneRow(2, { sight: 21, fov: 32, react: 1.1, hearing: 1.3, memory: 24, search: 46, cool: 150, walk: 1.15, hunt: 5.2, stunRange: 4.3, charge: 0.7, near: 14, relay: 0.6, units: 3 }),
  1: zoneRow(1, { sight: 26, fov: 36, react: 0.7, hearing: 1.5, memory: 32, search: 60, cool: 240, walk: 1.25, hunt: 5.9, stunRange: 4.8, charge: 0.55, near: 16, relay: 0.2, units: 4 }),
});

// What each level of heat buys the Programme. sight / react / speed multiply the zone row; `units` is how many
// dogs may come for you; `drone` is what the searchlight drone does; `sprayer` diverts the Haze sprayer.
export const HEAT = Object.freeze([
  { level: 0, name: 'UNSEEN', sight: 1.0, react: 1.0, speed: 1.0, units: 0, drone: 'patrol', sprayer: false },
  { level: 1, name: 'NOTICED', sight: 1.05, react: 0.9, speed: 1.0, units: 1, drone: 'patrol', sprayer: false },
  { level: 2, name: 'WANTED', sight: 1.1, react: 0.8, speed: 1.05, units: 1, drone: 'assist', sprayer: false },
  { level: 3, name: 'HUNTED', sight: 1.2, react: 0.7, speed: 1.1, units: 2, drone: 'track', sprayer: false },
  { level: 4, name: 'LOCKDOWN', sight: 1.3, react: 0.55, speed: 1.15, units: 3, drone: 'track', sprayer: false },
  { level: 5, name: 'PURGE', sight: 1.4, react: 0.45, speed: 1.2, units: 4, drone: 'track', sprayer: true },
].map(Object.freeze));

// tuning that is the same in every ring
export const TUNE = Object.freeze({
  senseEvery: 0.1,      // seconds between one perceiver's looks (they are staggered)
  proximity: 1.7,       // closer than this a guard notices you whatever way it faces (if nothing is between)
  notice: 0.28,         // awareness at which idle becomes suspicious
  forget: 5,            // seconds for awareness to drain when it can't see you (idle / suspicious)
  huntHeat: 30,         // seconds of being seen while hunted for one more level of heat
  coolAfter: 6,         // seconds of everyone idle before heat starts to drain
  nearAgain: 6,         // 'threat:near' is not repeated sooner than this
  stepWalk: 4.5, stepRun: 9, stepCrouch: 1.4, stepWet: 1.3,   // footstep noise radii (m) and the wet-floor factor
  hearCap: 0.6,         // a noise alone never takes awareness past this: hearing makes them look, seeing spots you
});

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// createThreat({ emit, los, zone })
//   emit(type, a, b, c)                  where events go (ctx.events.emit)
//   los(ax, ay, az, bx, by, bz) -> bool  true if nothing solid is between the two points
//   zone() -> 5 … 1                      the ring the player is in (ctx.state.zone)
export function createThreat({ emit = () => 0, los = () => true, zone = () => 5 } = {}) {
  const list = [];                       // perceivers, in the order they were added
  const mods = new Map();                // id -> { sight, hearing, react }
  const mod = { sight: 1, hearing: 1, react: 1 };
  let nextId = 1, relayAt = -1, relayFrom = null, coolT = 0, nearT = -1e9, huntT = 0;

  const T = {
    STATES, ZONES, HEAT, TUNE,
    time: 0,
    // ---- read these (the model writes them)
    heat: 0,                             // 0 … 5
    level: 0,                            // heat rounded up: 0 … 5
    status: 'idle',                      // the highest state of any perceiver
    rank: IDLE,                          // the same as a number (0 idle … 3 hunting)
    seen: false,                         // somebody has you in sight right now
    awareness: 0,                        // 0 … 1: how sure the most suspicious perceiver is
    watcher: null,                       // that perceiver (or null)
    near: null,                          // the perceiver inside ZONES[zone].near, or null
    nearDist: Infinity,                  // distance to the nearest perceiver that is on (metres)
    incident: false,                     // you have been spotted and they haven't given up yet
    incidents: 0,                        // how many times you have been spotted
    lastKnown: { x: 0, y: 0, z: 0, t: -1e9, valid: false },   // where they last saw you (shared by radio)
    // ---- the player, as the guards system reports them each frame
    target: { x: 0, y: 0, z: 0, eye: 1.66, vis: 1, speed: 0, present: false },

    get zone() { return ZONES[zone()] || ZONES[5]; },
    get heatRow() { return HEAT[T.level]; },
    get perceivers() { return list; },

    // A guard's senses. `pos` and `dir` are yours: keep them up to date (dir is unit length, the way the lamp
    // points). Returns the perceiver; read p.state / p.awareness / p.sees / p.interest from it to drive the body.
    addPerceiver(def = {}) {
      const p = {
        id: def.id || 'p' + nextId++,
        kind: def.kind || 'guard',
        pos: def.pos || { x: 0, y: 0, z: 0 },
        dir: def.dir || { x: 0, y: 0, z: -1 },
        sight: def.sight ?? 1,           // multipliers on the zone row
        fov: def.fov ?? 1,
        hearing: def.hearing ?? 1,
        on: def.on ?? true,              // false: blind and deaf (switched off, wrecked)
        owner: def.owner || null,        // whatever the body wants to find again
        // ---- written by the model
        state: IDLE, stateName: 'idle', stateT: 0,
        awareness: 0, sees: false, seenT: -1e9, dist: Infinity,
        last: { x: 0, y: 0, z: 0 },      // where this one last saw you
        interest: { x: 0, y: 0, z: 0, t: -1e9, until: -1e9, kind: '' },   // where it wants to look
        searchUntil: -1e9, stunnedUntil: -1e9,
        acc: (list.length % 4) * 0.025,  // stagger the looks
      };
      list.push(p);
      return p;
    },
    removePerceiver(p) { const i = list.indexOf(p); if (i >= 0) list.splice(i, 1); if (T.watcher === p) T.watcher = null; if (T.near === p) T.near = null; return i >= 0; },

    // A sound at `pos` that carries `radius` metres (before the ring's hearing). kind: 'step' | 'noise' | 'loud'.
    // 'loud' (a shot, a blast) puts everyone in earshot on alert. Returns how many heard it.
    noise(pos, radius = 6, kind = 'noise') {
      const z = T.zone; let n = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p.on || T.time < p.stunnedUntil) continue;
        const R = radius * z.hearing * p.hearing * mod.hearing;
        const d = Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y, p.pos.z - pos.z);
        if (d > R) continue;
        n++;
        if (p.state === HUNTING && p.sees) continue;            // it is looking straight at you already
        setInterest(p, pos.x, pos.y, pos.z, kind, 8);
        if (kind === 'loud') { if (p.state < ALERT) { p.awareness = Math.max(p.awareness, 0.6); p.searchUntil = T.time + z.search; setState(p, ALERT); } continue; }
        p.awareness = Math.max(p.awareness, Math.min(TUNE.hearCap, TUNE.notice + 0.04 + 0.3 * (1 - d / R)));
        if (p.state === IDLE) setState(p, SUSPICIOUS);
      }
      return n;
    },
    // Something worth a look at `pos` for `seconds` (a thrown bottle, a dog barking): guards within `radius`
    // that don't have you in sight go and look. Returns how many took the bait.
    distract(pos, seconds = 8, radius = 16) {
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p.on || T.time < p.stunnedUntil || p.sees) continue;
        if (Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y, p.pos.z - pos.z) > radius) continue;
        setInterest(p, pos.x, pos.y, pos.z, 'distract', seconds);
        if (p.state === IDLE) { p.awareness = Math.max(p.awareness, TUNE.notice + 0.02); setState(p, SUSPICIOUS); }
        n++;
      }
      return n;
    },
    // Tell the network where the player is (a camera, an informer): everyone who is on goes on alert there.
    report(pos, kind = 'report') {
      setLastKnown(pos.x, pos.y, pos.z);
      raise(null);
      const z = T.zone;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p.on || p.state >= ALERT) continue;
        setInterest(p, pos.x, pos.y, pos.z, kind, z.search);
        p.awareness = Math.max(p.awareness, 0.6); p.searchUntil = T.time + z.search; setState(p, ALERT);
      }
    },
    // Knock out every perceiver within `radius` of `pos` for `seconds` (an EMP). Returns how many.
    stun(pos, radius = 6, seconds = 6) {
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y, p.pos.z - pos.z) > radius) continue;
        p.stunnedUntil = Math.max(p.stunnedUntil, T.time + seconds);
        p.sees = false; p.awareness = Math.min(p.awareness, 0.2);
        if (p.state !== IDLE) setState(p, SUSPICIOUS);
        n++;
      }
      if (n) emit('threat:stunned', n, seconds, pos);
      return n;
    },
    addHeat(amount, why = '') { setHeat(T.heat + amount, why); coolT = 0; },
    calm(amount = 1) { setHeat(T.heat - amount, 'calm'); },
    setHeat(v, why = '') { setHeat(v, why); },
    // A named multiplier on what the guards can do: setModifier('disguise', { sight: 0.5 }). null removes it.
    setModifier(id, m) {
      if (m) mods.set(id, { sight: m.sight ?? 1, hearing: m.hearing ?? 1, react: m.react ?? 1 }); else mods.delete(id);
      mod.sight = mod.hearing = mod.react = 1;
      for (const v of mods.values()) { mod.sight *= v.sight; mod.hearing *= v.hearing; mod.react *= v.react; }
    },
    get modifier() { return mod; },
    // the nearest perceiver that is on (optionally of one kind) to a point, or null. Its distance is in `.dist` of the answer
    nearest(pos, kind = null) {
      let best = null, bd = Infinity;
      for (let i = 0; i < list.length; i++) {
        const p = list[i]; if (!p.on || (kind && p.kind !== kind)) continue;
        const d = Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y, p.pos.z - pos.z);
        if (d < bd) { bd = d; best = p; }
      }
      nearestOut.perceiver = best; nearestOut.dist = bd;
      return best ? nearestOut : null;
    },
    // Everyone forgets (a new run). Heat goes to `heat`.
    reset(heat = 0) {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.awareness = 0; p.sees = false; p.seenT = -1e9; p.interest.until = -1e9; p.searchUntil = -1e9;
        if (p.state !== IDLE) setState(p, IDLE);
      }
      T.lastKnown.valid = false; relayAt = -1; relayFrom = null; huntT = 0; coolT = 0; T.incidents = 0;
      if (T.incident) { T.incident = false; emit('alert:cleared'); }
      setHeat(heat, 'reset'); publish(IDLE, false, 0, null);
    },

    // Once a frame. dt in seconds (0 while paused: nothing moves), time in game seconds.
    step(dt, time) {
      T.time = time;
      if (!(dt > 0)) return;
      const z = T.zone, h = HEAT[T.level], tg = T.target;
      let top = IDLE, seen = false, aw = 0, watcher = null, nearD = Infinity, nearP = null, seer = null;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.acc += dt;
        if (p.acc >= TUNE.senseEvery) { sense(p, p.acc, z, h, tg); p.acc = 0; }
        if (p.state > top) top = p.state;
        if (p.sees) { seen = true; if (!seer || p.state > seer.state) seer = p; }
        if (p.awareness > aw || (!watcher && p.awareness > 0)) { aw = p.awareness; watcher = p; }
        if (p.on && time >= p.stunnedUntil && p.dist < nearD) { nearD = p.dist; nearP = p; }
      }
      // the radio: what one of them sees while hunting, the rest are told `relay` seconds later
      if (seer && seer.state === HUNTING) {
        setLastKnown(tg.x, tg.y, tg.z);
        huntT += dt;
        if (huntT >= TUNE.huntHeat) { huntT -= TUNE.huntHeat; setHeat(T.heat + 1, 'hunt'); }
        if (relayAt < 0 && relayFrom !== seer) { relayAt = time + z.relay; relayFrom = seer; }
        // the ones already told keep searching for as long as somebody still has you
        for (let i = 0; i < list.length; i++) { const p = list[i]; if (p.state === ALERT && p.searchUntil < time + z.search * 0.5) p.searchUntil = time + z.search * 0.5; }
      }
      if (relayAt >= 0 && time >= relayAt) {
        relayAt = -1;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          if (p === relayFrom || !p.on || time < p.stunnedUntil || p.state >= ALERT || !T.lastKnown.valid) continue;
          setInterest(p, T.lastKnown.x, T.lastKnown.y, T.lastKnown.z, 'relay', z.search);
          p.awareness = Math.max(p.awareness, 0.6); p.searchUntil = time + z.search; setState(p, ALERT);
          if (ALERT > top) top = ALERT;
        }
      }
      // heat cools once everyone has stood down
      if (top === IDLE) {
        coolT += dt;
        if (T.heat > 0 && coolT > TUNE.coolAfter) setHeat(T.heat - dt / z.cool, 'cool');
      } else coolT = 0;
      if (T.incident && top <= SUSPICIOUS) { T.incident = false; relayFrom = null; huntT = 0; emit('alert:cleared'); }
      // near: somebody is close, whether or not they have noticed anything
      T.nearDist = nearD;
      if (tg.present && nearP && nearD < z.near) {
        if (T.near !== nearP || time - nearT > TUNE.nearAgain) { nearT = time; T.near = nearP; emit('threat:near', nearP.kind, nearD, nearP); }
      } else if (T.near && (!nearP || nearD > z.near * 1.3 || !tg.present)) { T.near = null; emit('threat:clear'); }
      publish(top, seen, aw, watcher);
    },
  };
  const nearestOut = { perceiver: null, dist: Infinity };

  function publish(top, seen, aw, watcher) {
    T.seen = seen; T.awareness = aw; T.watcher = aw > 0 ? watcher : null;
    if (top !== T.rank) { const prev = T.status; T.rank = top; T.status = STATES[top]; emit('threat:state', T.status, prev); }
  }
  function setState(p, s) {
    if (p.state === s) return;
    p.state = s; p.stateName = STATES[s]; p.stateT = T.time;
    if (s === SUSPICIOUS && T.heat < 1) setHeat(1, 'noticed');
  }
  function setInterest(p, x, y, z, kind, seconds) {
    const it = p.interest; it.x = x; it.y = y; it.z = z; it.kind = kind; it.t = T.time; it.until = T.time + seconds;
  }
  function setLastKnown(x, y, z) { const k = T.lastKnown; k.x = x; k.y = y; k.z = z; k.t = T.time; k.valid = true; }
  function setHeat(v, why) {
    v = clamp(v, 0, 5);
    const level = Math.max(0, Math.min(5, Math.ceil(v - 1e-6)));
    T.heat = v;
    if (level !== T.level) { const prev = T.level; T.level = level; emit('heat:changed', level, prev, why); }
  }
  // you have been spotted: the first sighting of an incident raises the alarm (and the heat: to WANTED the
  // first time, half a level more for every incident after that, however much it had cooled in between)
  function raise(p) {
    if (T.incident) return;
    T.incident = true; T.incidents++;
    setHeat(Math.max(2 + 0.5 * (T.incidents - 1), T.heat + 0.5), 'spotted');
    emit('alert:raised', p, T.lastKnown, T.level);
  }

  // one perceiver's look at the target, covering the `dt` seconds since its last one
  function sense(p, dt, z, h, tg) {
    const time = T.time;
    const active = p.on && time >= p.stunnedUntil;
    const cx = tg.x, cy = tg.y + tg.eye * 0.62, cz = tg.z, hy = tg.y + tg.eye - 0.06;   // chest and head
    const dx = cx - p.pos.x, dy = cy - p.pos.y, dz = cz - p.pos.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    p.dist = d;
    let f = 0;
    const range = z.sight * h.sight * p.sight * mod.sight * tg.vis;
    if (active && tg.present && d <= range) {
      const cosF = Math.cos(Math.min(Math.PI, z.fov * p.fov));
      const prox = d <= TUNE.proximity;
      const inv = 1 / (d || 1e-6);
      if ((prox || (dx * p.dir.x + dy * p.dir.y + dz * p.dir.z) * inv >= cosF) && los(p.pos.x, p.pos.y, p.pos.z, cx, cy, cz)) f += 0.5;
      const ey = hy - p.pos.y, dh = Math.sqrt(dx * dx + ey * ey + dz * dz) || 1e-6;
      if ((prox || (dx * p.dir.x + ey * p.dir.y + dz * p.dir.z) / dh >= cosF) && los(p.pos.x, p.pos.y, p.pos.z, cx, hy, cz)) f += 0.5;
    }
    p.sees = f > 0;
    if (p.sees) {
      const k = d / range;                                   // 0 at the lamp, 1 at the edge of sight
      let rate = f * (1.9 - 1.45 * k) / (z.react * h.react * mod.react);
      if (p.state >= ALERT) rate *= 3;                       // it knows what it is looking for
      p.awareness = Math.min(1, p.awareness + rate * dt);
      p.seenT = time; p.last.x = tg.x; p.last.y = tg.y; p.last.z = tg.z;
      if (p.state < HUNTING) setInterest(p, tg.x, tg.y, tg.z, 'sight', 6);
    } else if (p.state < ALERT) p.awareness = Math.max(0, p.awareness - dt / TUNE.forget);

    if (!active) { if (p.state !== IDLE && time - p.stateT > 1) setState(p, IDLE); return; }
    switch (p.state) {
      case IDLE:
        if (p.awareness >= TUNE.notice) setState(p, SUSPICIOUS);
        break;
      case SUSPICIOUS:
        if (p.awareness >= 1) { setLastKnown(tg.x, tg.y, tg.z); setState(p, HUNTING); raise(p); }
        else if (p.awareness <= 0.02 && time - p.stateT > 3 && time > p.interest.until) setState(p, IDLE);
        break;
      case HUNTING:
        if (time - p.seenT > z.memory) { p.awareness = 0.6; p.searchUntil = time + z.search; setInterest(p, p.last.x, p.last.y, p.last.z, 'lost', z.search); setState(p, ALERT); }
        break;
      case ALERT:
        if (p.sees && p.awareness >= 1) { setLastKnown(tg.x, tg.y, tg.z); setState(p, HUNTING); raise(p); }
        else if (time > p.searchUntil) { p.awareness = 0.15; p.interest.until = time + 4; setState(p, SUSPICIOUS); }
        break;
    }
  }

  return T;
}

// How easy the player is to see: 1 is a standing adult walking. The guards system passes the result in target.vis.
//   crouch 0 … 1 · speed in m/s · torch on · `extra` multiplies (a disguise, deep shadow)
export function visibility(crouch, speed, torchOn, extra = 1) {
  let v = 1 - 0.32 * clamp(crouch, 0, 1);
  v *= speed < 0.2 ? 0.85 : speed > 3 ? 1.2 : 1;
  if (torchOn) v *= 1.3;
  return v * extra;
}

// The noise a footstep makes (a radius in metres, before the ring's hearing).
export function stepNoise(crouch, speed, wet) {
  const r = crouch > 0.5 ? TUNE.stepCrouch : speed > 3 ? TUNE.stepRun : TUNE.stepWalk;
  return wet ? r * TUNE.stepWet : r;
}
