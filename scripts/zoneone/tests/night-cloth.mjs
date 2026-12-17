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
const { trainPoint } =
  await import('../../../public/zoneone/js/features/lens-lobby/sail.js');

test('Rain cape pleats run continuously downhill and spread without folding back through a neighbour', () => {
  for (let j = 0; j <= 100; j++) {
    const t = j / 100;
    let lastAngle = -Infinity;
    for (let i = -12; i <= 12; i++) {
      const [x, y, z] = trainPoint(i, t);
      const angle = Math.atan2(x, -z);
      assert.ok(angle > lastAngle, 'pleats overlap at ' + [i, t]);
      lastAngle = angle;
      if (j) assert.ok(y < trainPoint(i, t - 0.01)[1]);
      if (i === 0) assert.ok(z < -0.19);
    }
  }
});
