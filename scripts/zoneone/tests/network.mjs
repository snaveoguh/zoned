import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Mirror index.html's import map without installing another Three build.
const base = new URL('../../../public/zoneone/vendor/', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`
  export function resolve(id,ctx,next){
    if(id==='three')return next('${base}three.module.min.js',ctx);
    if(id.startsWith('three/addons/'))return next('${base}'+id.slice(6),ctx);
    return next(id,ctx);
  }
`),
);
const { fork, east, extent } =
  await import('../../../public/zoneone/js/features/outback/east.js');
const { networkStep, networkPosition } =
  await import('../../../public/zoneone/js/features/driving/network.js');
const { createFleet } =
  await import('../../../public/zoneone/js/features/night/traffic.js');
const main = (s, x) => ({ s, x });
const make = (x, s, yaw, network = 'fold') => ({
  x,
  s,
  yaw,
  network,
  steer: 0,
  roll: 0,
  speed: 18,
  slip: 0,
});
const fleet = createFleet(true);
const drive = (car, turn = 0) =>
  networkStep(car, { gas: 1, turn }, 0.04, main, fleet);
// Test-only steering. Aim down the bend, compensating for rack inertia.
function pilot(c, sign) {
  const from =
    c.network === 'fold'
      ? networkPosition(c)
      : east(c.network ? c.s : c.s - fork, c.x);
  const target =
    c.network === 'fold'
      ? { x: c.x + sign * 12, z: 110 }
      : east((c.network ? c.s : c.s - fork) + sign * 12, c.network ? 0 : -1.2);
  const error =
    Math.atan2(target.x - from.x, target.z - from.z) - (from.yaw + c.yaw);
  const turn =
    2.6 *
    (Math.atan2(Math.sin(error), Math.cos(error)) - 0.13 * (c.yawRate || 0));
  networkStep(c, { gas: c.speed < 15 ? 1 : 0, turn }, 0.04, main, fleet);
}
test('Sun Gate fork to the three towns turn through live market bounds', () => {
  const c = make(0, fork - 20, 0, null);
  let last = east(-20);
  for (let n = 0; n < 3800; n++) {
    pilot(c, 1);
    const p = c.network ? networkPosition(c) : east(c.s - fork, c.x);
    assert.ok(p.distanceTo(last) < 1.02);
    last = p;
    if (c.network === 'fold' && c.x > 1792) break;
  }
  assert.equal(c.network, 'fold');
  assert.ok(c.x > 1792);
  assert.ok(Math.abs(c.s - 110) < 0.1);
});
test('westbound continuous return through the ramp merge', () => {
  const c = make(1210, 110, -Math.PI / 2);
  let last = networkPosition(c);
  for (let n = 0; n < 3400; n++) {
    pilot(c, -1);
    const p = c.network ? networkPosition(c) : east(c.s - fork, c.x);
    assert.ok(p.distanceTo(last) < 1.02);
    last = p;
    if (!c.network) break;
  }
  assert.equal(c.network, null);
  assert.ok(c.s < fork);
  assert.ok(extent > 1400);
});
test('passable signed streets in both directions', () => {
  for (const [x, z, a, b] of [
    [1792, 110, 1792, 2430],
    [1792, 1226, 2240, 1226],
    [1792, 1622, 2600, 1622],
    [1792, 650, 1001, 650],
    [1180, 110, 1180, 650],
  ]) {
    for (const reverse of [false, true]) {
      const c = reverse
        ? make(a, b, Math.atan2(x - a, z - b), a < 1180 ? 'quay' : 'fold')
        : make(x, z, Math.atan2(a - x, b - z));
      const d = () =>
        Math.hypot(c.x - (reverse ? x : a), c.s - (reverse ? z : b));
      for (let i = 0; i < 3000 && d() > 1; i++) drive(c);
      assert.ok(d() <= 1, JSON.stringify(c));
    }
  }
});
test('three point turn can reverse direction on the span', () => {
  const c = make(0, fork - 18, Math.PI, null);
  c.speed = 4;
  const limit = (s, x) => ({ s, x: Math.min(2.55, Math.max(-2.55, x)) });
  let direction = 1;
  for (let i = 0; i < 300 && Math.cos(c.yaw) < 0.985; i++) {
    if (c.x < -1.85) direction = -1;
    if (c.x > 1.85) direction = 1;
    networkStep(c, { turn: Math.sign(c.speed), gas: direction }, 0.04, limit);
  }
  for (let i = 0; i < 110; i++)
    networkStep(
      c,
      {
        turn: -3 * Math.sin(c.yaw) + 0.36 * (1.55 - c.x) - 0.5 * c.yawRate,
        gas: 1,
      },
      0.04,
      limit,
    );
  assert.ok(c.s > fork && !c.network, JSON.stringify(c));
});
test('taking a market car keeps both poses and paint, and leaves the previous car parked', async () => {
  const { takeWheel } =
    await import('../../../public/zoneone/js/features/driving/network.js');
  const { Color } = await import('three');
  const enamel = new Color(0x354255);
  const a = make(1602, 110, Math.PI / 2);
  const b = { ...createFleet(true)[4], paint: 0xff3105 };
  const original = { ...b };
  takeWheel(a, b, enamel);
  assert.equal(a.x, 1576 + original.x);
  assert.equal(a.s, 110 + original.z);
  assert.equal(a.speed, original.speed);
  assert.equal(enamel.getHex(), 0xff3105);
  assert.equal(b.paint, 0x354255);
  assert.equal(b.auto, false);
  assert.equal(b.x, 26);
  assert.equal(b.z, 0);
});
test('a small diagonal heading is never snapped to market streets', () => {
  const c = make(1792, 1226, 0.11);
  drive(c);
  assert.equal(c.yaw, 0.11);
});
