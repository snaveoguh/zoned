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
const {
  portPoint,
  portCoords,
  inlandLimit,
  swimLimit,
  portGround,
  circumference,
  quay,
} = await import('../../../public/zoneone/js/features/port/path.js');

test('the entire promenade is continuous on both sides of the seam', () => {
  const g = new T.Group(),
    dispose = quay(g);
  const slab = g.children[0].geometry.attributes.position;
  for (let j = 0; j < 3; j++)
    assert.ok(
      new T.Vector3()
        .fromBufferAttribute(slab, j)
        .distanceTo(
          new T.Vector3().fromBufferAttribute(slab, slab.count - 3 + j),
        ) < 0.001,
    );
  for (let s = -5; s <= circumference + 10; s += 0.5) {
    for (const x of [-9.99, -5, 0, 7.7, 10]) {
      const q = portPoint(s, x),
        c = portCoords(q);
      assert.ok(portPoint(c.s, c.lateral).distanceTo(q) < 1e-8);
      assert.equal(portGround(q, 3), 3);
    }
  }
  dispose();
});
test('stalls block the edge but leave openings between traders', () => {
  for (let i = 0; i < 141; i++) {
    assert.equal(inlandLimit(i * 16 + 8), 7.7);
    assert.equal(inlandLimit(i * 16 + 12), 10);
  }
  assert.equal(inlandLimit(2261.9), 10);
});
test('swimming remains offshore and cannot snap through the foundation', () => {
  for (const s of [0, 60, 1200, 2261]) {
    assert.ok(portGround(portPoint(s, -14), 3) < 0);
    assert.ok(portGround(portPoint(s, -9), 1.4) < 0);
    for (const x of [-90, -24, 0]) {
      const p = portPoint(s, x).setY(0.34);
      swimLimit(p);
      assert.equal(p.y, 0.34);
      assert.ok(
        Math.abs(portCoords(p).lateral - T.MathUtils.clamp(x, -80, -10.32)) <
          1e-8,
      );
    }
  }
});

test('shore stairs descend to the tide and allow a change of direction', () => {
  let y = 3;
  for (let j = 0; j <= 8; j++) {
    const step = portGround(portPoint(0, -10.16 - 0.33 * j), y);
    assert.ok(y > step && y - step < 0.21);
    y = step;
  }
  assert.ok(y < 1.4);
  for (let j = 7; j >= 0; j--)
    y = portGround(portPoint(0, -10.16 - 0.33 * j), y);
  assert.equal(portGround(portPoint(0, -9.9), y), 3);
});

test('coastal water stops at the foundation around the entire island', async () => {
  const { coastalWater } =
    await import('../../../public/zoneone/js/features/port/path.js');
  const mesh = new T.Mesh(coastalWater(), new T.MeshBasicMaterial());
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 1.4;
  mesh.updateMatrixWorld();
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  for (let s = 0; s < circumference; s += 37.6) {
    ray.ray.origin.copy(portPoint(s, -9.8));
    assert.equal(ray.intersectObject(mesh).length, 0);
    ray.ray.origin.copy(portPoint(s, -10.01));
    assert.ok(ray.intersectObject(mesh).length);
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('eastbound and westbound lanes meet the Fold at grade with clear headroom', async () => {
  const { harbourSpan } =
    await import('../../../public/zoneone/js/features/port/link.js');
  const group = new T.Group();
  const removeQuay = quay(group),
    removeSpan = harbourSpan(group);
  group.updateMatrixWorld();
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  for (const z of [646.4, 647.4, 650, 652.6, 653.6]) {
    for (let x = 1000; x < 1180; x += 0.75) {
      ray.ray.origin.set(x, 7, z);
      const [surface] = ray.intersectObject(group);
      assert.ok(
        surface && Math.abs(surface.point.y - 3) < 0.0001,
        'deck hole or obstruction at ' + x + ', ' + z,
      );
    }
  }
  removeSpan();
  removeQuay();
});

test('coastal Fold preserves each half of both road mouths and unloads inland parcels', async () => {
  const { streets } =
    await import('../../../public/zoneone/js/features/wilds/streets.js');
  const city = streets({ scene: new T.Scene(), layers: { EXTERIOR: 2 } });
  const ray = new T.Raycaster();
  ray.layers.set(2);
  ray.ray.direction.set(0, -1, 0);
  for (const row of [-2, 13]) {
    city.step(0, row, 0, true);
    city.root.updateMatrixWorld();
    assert.ok([...city.tiles.values()].every((t) => t.x >= 0));
    for (const side of [-1, 1]) {
      const tile = city.tiles.get('0,' + (row + (side < 0 ? -1 : 0)));
      for (const x of [-2.5, 2.5]) {
        ray.ray.origin.set(x, 1, side * 7);
        const [hit] = ray.intersectObject(tile.group);
        assert.ok(hit && Math.abs(hit.point.y) < 0.001);
      }
    }
  }
  city.step(0, 13, 0, false);
  assert.equal(city.tiles.size, 81);
  city.dispose();
});
