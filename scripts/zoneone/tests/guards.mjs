// ZONE ONE · guards, without a browser: the threat model (ctx.threat), the nav grid and the gait planner.
//
//   node --test scripts/zoneone/tests/guards.mjs      (smoke.cjs runs it too)
import test from 'node:test';
import assert from 'node:assert/strict';

const G = '../../../public/zoneone/js/features/guards/';
const { createThreat, ZONES, HEAT, STATES, TUNE, visibility, stepNoise } = await import(`${G}threat.js`);

// a model with a recorded event log, a switchable wall and a guard at the origin looking along -z
function rig({ zone = 5, wall = false } = {}) {
  const log = [];
  const w = { on: wall, zone };
  const T = createThreat({ emit: (...a) => { log.push(a); return 1; }, los: () => !w.on, zone: () => w.zone });
  const dog = T.addPerceiver({ id: 'dog', kind: 'dog', pos: { x: 0, y: 0.7, z: 0 }, dir: { x: 0, y: 0, z: -1 } });
  Object.assign(T.target, { x: 0, y: 0, z: -5, eye: 1.66, vis: 1, speed: 1, present: true });
  let t = 0;
  const run = (seconds, dt = 1 / 30) => { for (let k = Math.round(seconds / dt); k > 0; k--) { t += dt; T.step(dt, t); } };
  const ev = (type) => log.filter((e) => e[0] === type);
  return { T, dog, log, w, run, ev, get t() { return t; } };
}

test('the difficulty table: every ring is harder than the one outside it', () => {
  assert.deepEqual(Object.keys(ZONES).sort(), ['1', '2', '3', '4', '5']);
  for (let z = 5; z > 1; z--) {
    const a = ZONES[z], b = ZONES[z - 1];
    for (const k of ['sight', 'fov', 'hearing', 'memory', 'search', 'cool', 'walk', 'hunt', 'stunRange', 'near', 'units']) assert.ok(b[k] >= a[k], `zone ${z - 1} ${k} >= zone ${z}`);
    for (const k of ['react', 'charge', 'relay']) assert.ok(b[k] < a[k], `zone ${z - 1} ${k} < zone ${z}`);
  }
  assert.ok(ZONES[5].hunt < 4.4, 'in the outer ring you can still outrun a dog');
  assert.ok(ZONES[2].hunt > 4.4, 'further in you cannot');
  assert.equal(HEAT.length, 6);
  for (let i = 1; i < 6; i++) { assert.ok(HEAT[i].sight >= HEAT[i - 1].sight); assert.ok(HEAT[i].react <= HEAT[i - 1].react); assert.ok(HEAT[i].units >= HEAT[i - 1].units); assert.equal(HEAT[i].level, i); }
  assert.deepEqual([...STATES], ['idle', 'suspicious', 'alert', 'hunting']);
  assert.throws(() => { ZONES[5].sight = 99; }, TypeError, 'the tables are frozen');
});

test('in the cone, in range, in the clear: noticed, then spotted (and how long that takes)', () => {
  const r = rig();
  r.run(0.5);
  assert.equal(r.dog.sees, true);
  assert.equal(r.T.seen, true);
  assert.ok(r.dog.awareness > 0 && r.dog.awareness < 1);
  r.run(0.6);
  assert.equal(r.T.status, 'suspicious');
  assert.equal(r.T.level, 1, 'being noticed is heat 1');
  assert.deepEqual(r.ev('heat:changed')[0].slice(1, 3), [1, 0]);
  assert.equal(r.ev('alert:raised').length, 0);
  r.run(3);
  assert.equal(r.T.status, 'hunting');
  assert.equal(r.dog.stateName, 'hunting');
  assert.equal(r.T.level, 2, 'being spotted is heat 2');
  const raised = r.ev('alert:raised');
  assert.equal(raised.length, 1);
  assert.equal(raised[0][1], r.dog);
  assert.equal(raised[0][2], r.T.lastKnown);
  assert.equal(r.T.lastKnown.valid, true);
  assert.equal(r.T.lastKnown.z, -5);
  assert.equal(r.T.incident, true);
  // at 5 m of 11 the rate is (1.9 - 1.45 * 5/11) / 2.6 a second: spotted after about 2.1 s
  const t = 1 / ((1.9 - 1.45 * (Math.hypot(5, 0.7 - 1.66 * 0.62) / 11)) / ZONES[5].react);
  assert.ok(t > 1.8 && t < 2.5, `about two seconds (${t.toFixed(2)})`);
});

test('nearer is faster, the edge of sight is slow', () => {
  const near = rig(), far = rig();
  near.T.target.z = -2.5; far.T.target.z = -10;
  near.run(0.8); far.run(0.8);
  assert.ok(near.dog.awareness > far.dog.awareness * 2.5);
  far.run(8);
  assert.equal(far.T.status, 'hunting', 'but it does get there');
});

test('not seen: behind a wall, outside the cone, out of range, asleep', () => {
  const wall = rig({ wall: true }); wall.run(4);
  assert.equal(wall.dog.awareness, 0); assert.equal(wall.T.status, 'idle'); assert.equal(wall.T.level, 0);
  const side = rig(); Object.assign(side.T.target, { x: 5, z: 0 }); side.run(4);          // 90 degrees off the lamp
  assert.equal(side.dog.awareness, 0);
  const edge = rig(); Object.assign(edge.T.target, { x: Math.sin(0.5) * 5, z: -Math.cos(0.5) * 5 }); edge.run(4);   // 28.6 deg > 22
  assert.equal(edge.dog.awareness, 0);
  const inside = rig(); Object.assign(inside.T.target, { x: Math.sin(0.3) * 5, z: -Math.cos(0.3) * 5 }); inside.run(0.5);   // 17 deg
  assert.ok(inside.dog.awareness > 0);
  const out = rig(); out.T.target.z = -11.5; out.run(4);
  assert.equal(out.dog.awareness, 0);
  const asleep = rig(); asleep.T.target.present = false; asleep.run(4);
  assert.equal(asleep.dog.awareness, 0, 'nobody is looked for before they wake');
  const offUnit = rig(); offUnit.dog.on = false; offUnit.run(4);
  assert.equal(offUnit.dog.awareness, 0);
});

test('up close it notices you whatever way it faces, but not through a wall', () => {
  const r = rig(); Object.assign(r.T.target, { x: 0, z: 1.2 });       // right behind it
  r.run(1);
  assert.ok(r.dog.awareness > 0.28);
  const w = rig({ wall: true }); Object.assign(w.T.target, { x: 0, z: 1.2 }); w.run(1);
  assert.equal(w.dog.awareness, 0);
});

test('crouching, standing still and a disguise shorten their sight; a torch and running lengthen it', () => {
  assert.ok(visibility(1, 1, false) < visibility(0, 1, false));
  assert.ok(visibility(0, 0, false) < visibility(0, 1, false));
  assert.ok(visibility(0, 4, false) > visibility(0, 1, false));
  assert.ok(visibility(0, 1, true) > visibility(0, 1, false));
  const r = rig(); r.T.target.z = -9; r.T.target.vis = visibility(1, 1, false);            // crouched: 11 * 0.68 = 7.5 m
  r.run(4); assert.equal(r.dog.awareness, 0);
  const d = rig(); d.T.target.z = -8; d.T.setModifier('disguise', { sight: 0.5 });
  d.run(4); assert.equal(d.dog.awareness, 0);
  d.T.setModifier('disguise', null); d.run(1); assert.ok(d.dog.awareness > 0);
});

test('losing them: hunting -> (memory) -> searching -> suspicious -> idle, and the heat drains', () => {
  const r = rig(); r.run(4);
  assert.equal(r.T.status, 'hunting');
  r.w.on = true;                                                       // duck behind a wall
  r.run(ZONES[5].memory - 1);
  assert.equal(r.T.status, 'hunting', 'it remembers for `memory` seconds');
  assert.equal(r.T.seen, false);
  r.run(2);
  assert.equal(r.T.status, 'alert', 'then it searches');
  assert.equal(r.dog.interest.kind, 'lost');
  assert.equal(r.dog.interest.z, -5, 'where it last saw you');
  assert.equal(r.T.incident, true);
  r.run(ZONES[5].search + 0.5);
  assert.equal(r.T.status, 'suspicious');
  assert.equal(r.ev('alert:cleared').length, 1);
  assert.equal(r.T.incident, false);
  r.run(12);
  assert.equal(r.T.status, 'idle');
  assert.deepEqual(r.ev('threat:state').map((e) => e[1]), ['suspicious', 'hunting', 'alert', 'suspicious', 'idle']);
  assert.equal(r.T.level, 2);
  r.run(TUNE.coolAfter + ZONES[5].cool * 2 + 2);
  assert.equal(r.T.level, 0, 'two levels of heat take 2 x cool seconds to go');
  assert.equal(r.T.heat, 0);
  assert.deepEqual(r.ev('heat:changed').map((e) => e[1]), [1, 2, 1, 0]);
});

test('a searching guard that sees you again is on you at once; a second incident costs more heat', () => {
  const r = rig(); r.run(4); r.w.on = true; r.run(ZONES[5].memory + 1);
  assert.equal(r.T.status, 'alert');
  r.w.on = false; r.run(0.7);
  assert.equal(r.T.status, 'hunting', 're-acquired in well under a second');
  assert.equal(r.ev('alert:raised').length, 1, 'same incident: the alarm is not raised twice');
  r.w.on = true; r.run(ZONES[5].memory + ZONES[5].search + 20);
  assert.equal(r.T.status, 'idle');
  r.w.on = false; r.run(5);
  assert.equal(r.ev('alert:raised').length, 2);
  assert.ok(r.T.heat >= 2.4, 'spotted again: half a level on top');
});

test('a long hunt climbs the heat to 5 and no further', () => {
  const r = rig(); r.run(4);
  r.run(TUNE.huntHeat * 4);
  assert.equal(r.T.level, 5);
  assert.equal(r.T.heatRow.name, 'PURGE');
  assert.equal(r.T.heatRow.sprayer, true);
  r.T.addHeat(3); assert.equal(r.T.heat, 5);
  r.T.calm(2); assert.equal(r.T.level, 3);
  r.T.setHeat(-4); assert.equal(r.T.heat, 0);
});

test('hearing: a footstep makes them look, never spots you; loud puts them on alert', () => {
  const r = rig({ wall: true });
  assert.equal(stepNoise(0, 1.6, false), TUNE.stepWalk);
  assert.ok(stepNoise(0, 4.4, false) > stepNoise(0, 1.6, false));
  assert.ok(stepNoise(1, 1.2, false) < stepNoise(0, 1.6, false));
  assert.ok(stepNoise(0, 1.6, true) > stepNoise(0, 1.6, false));
  r.run(0.2);
  assert.equal(r.T.noise({ x: 0, y: 0, z: -9 }, TUNE.stepWalk), 0, 'a walk 9 m off is not heard (4.5 m x 0.8)');
  assert.equal(r.T.noise({ x: 0, y: 0, z: -3 }, TUNE.stepWalk), 1);
  assert.equal(r.dog.stateName, 'suspicious');
  assert.equal(r.dog.interest.kind, 'noise');
  assert.equal(r.dog.interest.z, -3);
  assert.ok(r.dog.awareness <= TUNE.hearCap);
  for (let i = 0; i < 20; i++) { r.T.noise({ x: 0, y: 0, z: -3 }, TUNE.stepRun, 'step'); r.run(0.3); }
  assert.notEqual(r.T.status, 'hunting', 'noise alone never spots you');
  assert.equal(r.ev('alert:raised').length, 0);
  r.T.noise({ x: 0, y: 0, z: -10 }, 40, 'loud');
  assert.equal(r.dog.stateName, 'alert');
  // further in they hear further
  const z1 = rig({ zone: 1, wall: true }); z1.run(0.2);
  assert.equal(z1.T.noise({ x: 0, y: 0, z: -6 }, TUNE.stepWalk), 1, '6 m is in earshot in zone 1 (4.5 x 1.5)');
});

test('distract pulls a guard that has not seen you; report alerts them all', () => {
  const r = rig({ wall: true }); r.run(0.2);
  assert.equal(r.T.distract({ x: 4, y: 0, z: 4 }, 10), 1);
  assert.equal(r.dog.interest.kind, 'distract');
  assert.equal(r.dog.stateName, 'suspicious');
  assert.equal(r.T.distract({ x: 40, y: 0, z: 40 }, 10), 0, 'too far to care');
  r.w.on = false; r.run(5);
  assert.equal(r.T.status, 'hunting');
  assert.equal(r.T.distract({ x: 4, y: 0, z: 4 }, 10), 0, 'not while it has you in sight');
  const q = rig({ wall: true }); q.run(0.2);
  q.T.report({ x: 3, y: 0, z: 3 });
  assert.equal(q.dog.stateName, 'alert');
  assert.equal(q.T.lastKnown.x, 3);
  assert.equal(q.ev('alert:raised').length, 1);
  assert.equal(q.T.level, 2);
});

test('the radio: what one sees, the others are told `relay` seconds later', () => {
  const r = rig();
  const far = r.T.addPerceiver({ id: 'far', kind: 'dog', pos: { x: 60, y: 0.7, z: 60 }, dir: { x: 1, y: 0, z: 0 } });
  r.run(2.4);
  assert.equal(r.dog.stateName, 'hunting');
  assert.equal(far.stateName, 'idle', 'not yet');
  r.run(ZONES[5].relay + 0.5);
  assert.equal(far.stateName, 'alert');
  assert.equal(far.interest.kind, 'relay');
  assert.equal(far.interest.z, -5);
  r.run(ZONES[5].search + 5);
  assert.equal(far.stateName, 'alert', 'and it keeps searching for as long as somebody has you');
  // zone 1 tells them almost at once
  const z = rig({ zone: 1 });
  const b = z.T.addPerceiver({ pos: { x: 60, y: 0, z: 60 } });
  z.run(1.6);
  assert.equal(z.dog.stateName, 'hunting');
  assert.equal(b.stateName, 'alert');
});

test('threat:near fires when a guard comes close, whether or not it noticed anything', () => {
  const r = rig({ wall: true }); r.T.target.z = -20;
  r.run(1);
  assert.equal(r.ev('threat:near').length, 0);
  assert.equal(r.T.near, null);
  r.T.target.z = -6; r.run(0.5);
  const near = r.ev('threat:near');
  assert.equal(near.length, 1);
  assert.equal(near[0][1], 'dog');
  assert.ok(Math.abs(near[0][2] - Math.hypot(6, 0.7 - 1.66 * 0.62)) < 0.01);
  assert.equal(near[0][3], r.dog);
  assert.equal(r.T.near, r.dog);
  r.run(TUNE.nearAgain + 1);
  assert.equal(r.ev('threat:near').length, 2, 'repeated while it stays close, but not every frame');
  r.T.target.z = -30; r.run(0.5);
  assert.equal(r.T.near, null);
  assert.equal(r.ev('threat:clear').length, 1);
  assert.equal(r.T.status, 'idle');
});

test('stun (an EMP) blinds them for a while; reset makes everyone forget', () => {
  const r = rig(); r.run(4);
  assert.equal(r.T.status, 'hunting');
  assert.equal(r.T.stun({ x: 0, y: 0, z: -1 }, 6, 5), 1);
  assert.equal(r.ev('threat:stunned')[0][1], 1);
  r.run(2);
  assert.equal(r.dog.sees, false);
  assert.equal(r.dog.stateName, 'idle');
  r.run(4);
  assert.equal(r.dog.sees, true, 'back on after 5 s');
  r.run(4);
  assert.equal(r.T.status, 'hunting');
  r.T.reset();
  assert.equal(r.T.status, 'idle'); assert.equal(r.T.heat, 0); assert.equal(r.T.incident, false); assert.equal(r.dog.awareness, 0);
  assert.equal(r.T.lastKnown.valid, false);
  assert.equal(r.T.incidents, 0, 'a new run: they do not know your face');
});

test('a paused game (dt 0) changes nothing; it runs the same at 20 and 60 fps', () => {
  const r = rig(); r.run(1);
  const a = r.dog.awareness;
  for (let i = 0; i < 100; i++) r.T.step(0, r.t);
  assert.equal(r.dog.awareness, a);
  const spot = (dt) => { const q = rig(); let t = 0; while (q.T.status !== 'hunting' && t < 20) { q.run(dt, dt); t += dt; } return t; };
  assert.ok(Math.abs(spot(1 / 20) - spot(1 / 60)) < 0.16, 'spotted at the same moment (within one look)');
});

test('perceivers come and go; nearest() finds one', () => {
  const r = rig();
  const drone = r.T.addPerceiver({ kind: 'drone', pos: { x: 0, y: 30, z: 0 } });
  assert.equal(r.T.perceivers.length, 2);
  assert.equal(r.T.nearest({ x: 0, y: 29, z: 0 }).perceiver, drone);
  assert.equal(r.T.nearest({ x: 0, y: 29, z: 0 }, 'dog').perceiver, r.dog);
  assert.ok(Math.abs(r.T.nearest({ x: 3, y: 0.7, z: 4 }, 'dog').dist - 5) < 1e-9);
  assert.equal(r.T.removePerceiver(drone), true);
  assert.equal(r.T.removePerceiver(drone), false);
  assert.equal(r.T.nearest({ x: 0, y: 0, z: 0 }, 'drone'), null);
});
