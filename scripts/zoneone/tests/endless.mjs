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
const { endlessFrame, lap } =
  await import('../../../public/zoneone/js/features/driving/orbit.js');
const { skyway } =
  await import('../../../public/zoneone/js/features/driving/skyway.js');

test('Halo bends and hills stay continuous in both directions past the old lap seam', () => {
  for (let sector = -24; sector < 480; sector++) {
    const s = (sector * lap) / 24;
    for (const x of [-13.5, 0, 13.5]) {
      const f = endlessFrame(s, x),
        next = endlessFrame(s + 0.01, x);
      assert.ok(Math.hypot(f.x - next.x, f.y - next.y, f.z - next.z) < 0.018);
      assert.ok(f.y > 155 && f.y < 218 && Math.abs(f.pitch) < 0.3);
      assert.ok(Math.abs(f.yaw - next.yaw) < 0.001);
    }
    assert.notEqual(endlessFrame(s).y, endlessFrame(s + lap).y);
  }
});
test('five sectors retained when travelling forward, jumping across laps or reversing', () => {
  const scene = new T.Scene();
  // The renderer normally supplies canvas sign textures.
  const c = new Proxy(
    {},
    {
      get() {
        return () => {};
      },
    },
  );
  globalThis.document = { createElement: () => ({ getContext: () => c }) };
  const route = skyway({ scene, layers: { EXTERIOR: 2 } });
  try {
    for (const i of [0, 1, 2, 10, 48, 475, -1, 0]) {
      route.update((i * lap) / 24, [], 0);
      const root = route.group;
      assert.equal(root.children.length, 6);
      assert.equal(root.children[0].children.length, 5);
      for (const piece of root.children.slice(1)) {
        assert.equal(piece.children[0].geometry.attributes.position.count, 194);
        assert.equal(piece.children[2].layers.mask, 4);
      }
    }
  } finally {
    route.dispose();
    delete globalThis.document;
  }
  assert.equal(scene.children.length, 0);
});
