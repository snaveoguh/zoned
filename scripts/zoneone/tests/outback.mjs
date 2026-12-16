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
const { paths } =
  await import('../../../public/zoneone/js/features/outback/trail.js');
test('Kilima has wide alternate paths with shared meeting points', () => {
  for (const s of [23, 130, 138, 243, 260])
    assert.deepEqual(paths(s), [5, 5, 5]);
  for (const s of [78, 191]) {
    const [a, b, c] = paths(s);
    assert.ok(b - a > 23 && c - b > 23);
  }
  for (let s = 0; s <= 263; s++) {
    const [a, b, c] = paths(s);
    assert.ok(-69 < a && a <= b && b <= c && c < 79);
  }
});
