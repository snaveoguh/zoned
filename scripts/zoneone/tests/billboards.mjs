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
const { displays, mounts } =
  await import('../../../public/zoneone/js/features/billboards.js');
const { quarters, coords, point } =
  await import('../../../public/zoneone/js/features/route/path.js');
const { signs } =
  await import('../../../public/zoneone/js/features/billboards/script.js');

test('Reed has thirteen distinct root forms and each meets the same joining line', () => {
  assert.equal(new Set(signs).size, 13);
  for (const stroke of signs) {
    assert.ok(stroke.startsWith('M0 63'));
    assert.ok(stroke.includes('66 63'));
  }
});
test('All market panels clear entrances and no span crosses a grapple row', () => {
  const cards = displays();
  assert.equal(cards.filter((c) => c.base === undefined).length, mounts.length);
  for (const base of quarters) {
    const local = cards.filter((c) => c.base === base);
    assert.equal(local.filter((c) => c.span).length, 1);
    for (const { at, id, w, span } of local) {
      const h = w * [2, 2, 3, 0.25][id];
      assert.ok(at.y - h / 2 - point(0).y > 3.4);
      const { s, lateral } = coords(at);
      if (span)
        assert.ok([24, 46, 70].every((c) => Math.abs(s - base - c) > 6));
      else assert.ok(Math.abs(lateral) - w / 2 > 4.3);
    }
  }
});
