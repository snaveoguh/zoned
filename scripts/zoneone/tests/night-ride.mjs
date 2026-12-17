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
const T = await import('three');
const { ride } =
  await import('../../../public/zoneone/js/features/night/ride.js');
const { project, streetBounds } =
  await import('../../../public/zoneone/js/features/night/circuit.js');
const { drive } =
  await import('../../../public/zoneone/js/features/night/handling.js');
test('Walk up to every Night Swim car, take over, stop and re-enter across shifted parcels', () => {
  const scene = new T.Scene(),
    parent = new T.Group(),
    root = new T.Group();
  scene.add(parent);
  parent.add(root);
  const p = {
    pos: new T.Vector3(),
    enabled: true,
    grounded: true,
    keys: {},
    vel: new T.Vector3(),
    camOff: new T.Vector3(),
    mode: 'fp',
    placeCamera() {},
  };
  const ctx = {
    scene,
    player: p,
    layers: { EXTERIOR: 1 },
    state: {},
    camera: new T.PerspectiveCamera(),
    hud: { toast() {} },
    run: { active: true },
  };
  const r = ride(ctx, root);
  for (const [i, car] of r.fleet.entries()) {
    parent.position.set(5100 + 36 * i, 3, 5100);
    root.position.x = -36 * i;
    p.pos.set(5100 + car.x, 3, 5100 + car.z + Math.sign(car.z) * 1.5);
    r.step(0);
    assert.equal(r.candidate(), car);
    assert.ok(r.toggle());
    assert.equal(r.driver, car);
    assert.equal(car.auto, false);
    assert.equal(p.mode, 'tp');
    const start = p.pos.clone();
    p.keys.KeyW = true;
    for (let j = 0; j < 18; j++) p.vehicle.tick(0.016);
    assert.ok(start.distanceTo(p.pos) > 0.12);
    r.toggle();
    assert.equal(r.driver, car);
    p.keys.KeyW = false;
    p.keys.Space = true;
    for (let j = 0; j < 110; j++) p.vehicle.tick(0.016);
    p.keys.Space = false;
    assert.equal(car.speed, 0);
    assert.ok(r.toggle());
    assert.equal(r.driver, null);
    assert.equal(p.mode, 'fp');
    assert.ok(!p.vehicle);
    assert.equal(r.candidate(), car);
    r.toggle();
    assert.equal(r.driver, car);
    r.toggle();
  }
  r.dispose();
  assert.equal(root.children.length, 0);
});
test('Circuit allows a full lap with the wet tyre model under steering and throttle', () => {
  const car = { x: 4, z: 0, yaw: Math.PI / 2, speed: 0 };
  const seen = new Set();
  for (let i = 0; i < 5400; i++) {
    const { nx, nz, offset } = project(car.x, car.z);
    const ahead = project(car.x + 5 * nz, car.z - 5 * nx);
    const yaw = Math.atan2(
      ahead.nz - offset * 0.28 * nx,
      -ahead.nx - offset * 0.28 * nz,
    );
    const err = car.yaw - yaw;
    drive(
      car,
      {
        gas: car.speed < 5.6 ? 1 : 0,
        steer: Math.atan2(Math.sin(err), Math.cos(err)) * 1.3,
      },
      1 / 60,
    );
    streetBounds(car);
    if (car.x > 136) seen.add('east');
    if (car.z < -32) seen.add('north');
    if (car.x < -28) seen.add('west');
    if (seen.size === 3 && car.x >= 4 && car.z > -2) return;
  }
  assert.fail(JSON.stringify([car, [...seen]]));
});
test('Drive past either circuit end and up a cross street without snapping to the loop', () => {
  const car = { speed: 15, slip: 0, yaw: Math.PI / 2, z: 0 };
  for (let x = -1080; x <= 1080; x++) {
    car.x = x;
    streetBounds(car);
    assert.equal(car.x, x);
    assert.equal(car.z, 0);
  }
  car.yaw = Math.PI;
  car.x = 180;
  for (let z = 0; z >= -900; z--) {
    car.z = z;
    streetBounds(car);
    assert.equal(car.z, z);
    assert.equal(car.x, 180);
  }
  car.x = 15;
  car.z = -2.3;
  streetBounds(car);
  assert.ok(car.z > -2.3);
  assert.equal(car.speed, 0);
});
