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
const { planting, furniture } = await import(
  '../../../public/zoneone/js/features/greenway.js'
);
const { point, parkStart, parkEnd } = await import(
  '../../../public/zoneone/js/features/route/path.js'
);

test('Rain Gardens keeps the bike lane open and removes every collider on exit', () => {
  const layout = planting();
  assert.deepEqual(layout, planting());
  const boxes = new Set();
  const dispose = furniture({
    addCollider(box) {
      boxes.add(box);
      return box;
    },
    removeCollider: (box) => boxes.delete(box),
  }, layout);
  assert.equal(boxes.size, layout.trees.length + layout.seats.length);
  for (let s = parkStart; s <= parkEnd; s += 0.5) {
    const lane = new T.Sphere(point(s), 3.3);
    for (const box of boxes) assert.ok(!lane.intersectsBox(box));
  }
  for (const { x, z } of layout.seats) {
    const seat = point((parkStart + parkEnd) / 2 + z, x);
    seat.y += 0.63;
    assert.ok([...boxes].some((b) => b.containsPoint(seat)));
    seat.y += 0.05;
    assert.ok(![...boxes].some((b) => b.containsPoint(seat)));
  }
  dispose();
  assert.equal(boxes.size, 0);
});
