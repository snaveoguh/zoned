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
const { position, atlas } =
  await import('../../../public/zoneone/js/features/route/atlas.js');

test('Fold map keeps the same metre coordinates when the origin rebases', () => {
  const w = { x: 22, z: -2, base: { x: 5496, z: 5100 } };
  const pos = position(w, { x: 5498, z: 5112 });
  assert.deepEqual(pos, { x: 794, z: -60 });
  w.base.x = 5100;
  assert.deepEqual(position(w, { x: 5102, z: 5112 }), pos);
});

test('Street map draws road, nearby shops and real gates at every zoom, then switches to port', () => {
  const labels = [],
    ctx = new Proxy(
      {
        fillText(t) {
          labels.push(t);
        },
      },
      { get: (o, k) => o[k] ?? (() => {}) },
    );
  const canvas = { getContext: () => ctx },
    h2 = {},
    figcaption = {};
  const draw = atlas({ querySelector: (k) => ({ canvas, h2, figcaption })[k] });
  const w = { inside: true, x: 11, z: -2, base: { x: 5100, z: 5100 } };
  const player = { pos: { x: 5111, z: 5096 }, yaw: -1 };
  const state = { wilds: w, route: { paid: 0 } };
  for (let zoom = 0; zoom < 4; zoom++) {
    draw({ state, player, time: zoom }, zoom);
    assert.match(h2.textContent, /Night Swim/);
    assert.match(figcaption.textContent, /BLUE TIDE/);
  }
  w.x = w.z = 0;
  draw({ state, player, time: 4 }, 0);
  assert.ok(labels.includes('SALT QUAY'));
  assert.ok(labels.includes('ZONE 05'));
  draw({ state, player, time: 4.5 }, -1);
  assert.ok(labels.includes('NIGHT LOOM  /  TRAIN'));
  assert.ok(labels.includes('ZONE 01'));
  w.inside = false;
  player.pos = { x: 1000, z: 650 };
  draw({ state, player, time: 5 }, 1);
  assert.equal(h2.textContent, 'Salt Quay');
  assert.ok(labels.includes('FERRY'));
});
