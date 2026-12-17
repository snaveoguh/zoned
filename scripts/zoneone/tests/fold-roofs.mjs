import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL(
  '../../../public/zoneone/vendor/three.module.min.js',
  import.meta.url,
).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `export function resolve(id,ctx,next){return next(id==='three'?'${three}':id,ctx)}`,
    ),
);
const T = await import('three');
const { roofBoxes, rooftopGround } =
  await import('../../../public/zoneone/js/features/wilds/roofs.js');
const { buildings } =
  await import('../../../public/zoneone/js/features/catalog/buildings.js');
const { Player } = await import('../../../public/zoneone/js/player.js');
const base = new T.Vector3(5000, 3, 5000);
const plot = { x: 18, z: 18, w: 16, d: 16, h: 25 };
const tile = {
  near: true,
  group: { position: new T.Vector3() },
  plots: [plot],
  buildings: [],
};

test('Each Fold kit has a solid podium and supported roofs at the modelled heights', () => {
  for (const kit of buildings) {
    const sample = { ...tile, buildings: [kit] };
    const boxes = roofBoxes([sample, { ...sample, near: false }], base);
    assert.equal(boxes.length, 1 + kit.parts.length);
    assert.ok(boxes.every((b) => b.mantle));
    const [a, b] = kit.parts.find((p) => p[4] === 1);
    const at = base
      .clone()
      .add(new T.Vector3(plot.x + a * plot.w, 0, plot.z + b * plot.d));
    assert.equal(rooftopGround(boxes, at, 3, 3), 3);
    assert.equal(rooftopGround(boxes, at, 29, 3), 28.105);
    assert.equal(rooftopGround(boxes, at, 7, 3), 6.92);
    assert.equal(rooftopGround(boxes, base, 29, 3), 3);
  }
});

test('Third-storey collision, landing and running off a wing onto the lower roof', () => {
  globalThis.addEventListener = () => {};
  const b = { ...tile, buildings: [{ parts: [[0, 0, 0.5, 0.5, 1]] }] };
  const boxes = roofBoxes([b], base);
  const p = new Player(new T.Scene(), new T.PerspectiveCamera(), {
    colliders: boxes,
  });
  p.portGround = (q, from) => rooftopGround(boxes, q, from, 3);
  const q = base.clone().add(new T.Vector3(18, 10, 21.98));
  p._blocked(q, q.y, q.y + 1.75);
  assert.ok(q.z >= 5022.259);
  p.enabled = true;
  p.pos.copy(base).add(new T.Vector3(18, 28, 18));
  p.vel.y = -8;
  for (let i = 0; i < 50; i++) p.update(1 / 60);
  assert.equal(p.pos.y, 28.105);
  assert.ok(p.grounded);
  p.pos.z += 5;
  for (let i = 0; i < 160; i++) p.update(1 / 60);
  assert.equal(p.pos.y, 6.92);
  assert.ok(p.grounded);
});

test('Night Swim tower and raised gangway stay in world space across tile changes', () => {
  const layers = [
    [9, 8, 13, 5, 4.5, 37],
    [34, 0, 2.45, 16, 11.795, 12.205],
    [108, 8, 5, 5, 0, 80],
  ];
  const a = roofBoxes([], base, 11, -2, layers);
  const b = roofBoxes(
    [],
    base.clone().add(new T.Vector3(36, 0, 0)),
    12,
    -2,
    layers,
  );
  assert.equal(a.length, 2);
  assert.ok(a[0].equals(b[0]));
  const pt = base.clone().add(new T.Vector3(34, 0, 0));
  assert.equal(rooftopGround(a, pt, 3, 3), 3);
  assert.equal(rooftopGround(a, pt, 16, 3), 15.205);
});
