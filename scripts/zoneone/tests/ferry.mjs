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
const { ferry, crossing } =
  await import('../../../public/zoneone/js/features/port/ferry.js');
const { portPoint, portCoords } =
  await import('../../../public/zoneone/js/features/port/path.js');
function sample() {
  const player = {
    enabled: true,
    pos: portPoint(60, -8.7),
    vel: new T.Vector3(),
    grounded: true,
    yaw: -2,
    pitch: 0.14,
  };
  const group = new T.Group();
  const boat = ferry(
    {
      player,
      state: {},
      controls: {
        lock(id) {
          assert.equal(id, 'ferry');
          player.enabled = false;
        },
        unlock(id) {
          assert.equal(id, 'ferry');
          player.enabled = true;
        },
      },
    },
    group,
  );
  return { player, group, boat };
}
test('shuttle docks at rest and turns offshore', () => {
  for (const t of [-1, 0, 24, 25]) {
    const { x, z, speed } = crossing(t);
    assert.ok(
      Math.abs(speed) < 1e-6 && Math.abs(x - 8) < 1e-6 && Math.abs(z) < 1e-6,
    );
  }
  assert.ok(crossing(12).x > 50);
  assert.ok(crossing(6).speed > 0 && crossing(18).speed < 0);
});
test('passenger crosses, returns and regains controls', () => {
  const { player, boat, group } = sample();
  const pos = player.pos.clone();
  assert.match(boat.prompt(), /FERRY/);
  assert.equal(boat.interact(), true);
  assert.equal(boat.interact(), false);
  for (let i = 0; i < 580; i++) {
    boat.update(0.05, i * 0.05, portCoords(player.pos).s);
    assert.ok(player.pos.y > 2.99);
    if (i === 280) {
      assert.ok(portCoords(player.pos).lateral < -60);
      assert.equal(player.enabled, false);
    }
  }
  assert.equal(boat.riding, false);
  assert.ok(player.enabled && player.pos.equals(pos));
  assert.equal(player.yaw, -2);
  boat.dispose();
  assert.equal(group.children.length, 0);
});
test('boarding requires proximity, on foot, and a docked boat. Disposal releases passenger', () => {
  const { player, boat } = sample();
  player.bicycle = {};
  assert.equal(boat.interact(), false);
  player.bicycle = null;
  player.pos.copy(portPoint(0, -8.7));
  assert.equal(boat.interact(), false);
  player.pos.copy(portPoint(60, -8.7));
  boat.update(24, 24, 60);
  assert.equal(boat.interact(), false);
  boat.update(24, 48, 60);
  assert.equal(boat.interact(), true);
  boat.update(6, 54, 60);
  boat.dispose();
  assert.equal(player.enabled, true);
  assert.ok(player.pos.equals(portPoint(60, -8.7)));
});
