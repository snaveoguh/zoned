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
const { market, marketBlocks } =
  await import('../../../public/zoneone/js/features/port/market.js');
const { portCoords, circumference, inlandLimit } =
  await import('../../../public/zoneone/js/features/port/path.js');
test('salt quay stalls follow the inland edge and stream across the seam', () => {
  const group = new T.Group();
  const bazaar = market({ state: {}, layers: { EXTERIOR: 2 } }, group);
  const root = group.children[0];
  assert.deepEqual(marketBlocks(0), marketBlocks(circumference));
  assert.deepEqual(marketBlocks(-1), marketBlocks(circumference - 1));
  for (const s of [0, 48, 1093, 2248, 0]) {
    bazaar.update(0.01, s, s);
    assert.equal(root.children.length, 6);
    let sheets = 0,
      fruit = 0;
    for (const piece of root.children.slice(1)) {
      for (const m of piece.children) {
        assert.ok(m.instanceMatrix.array.every(Number.isFinite));
        const detail = m.geometry.getAttribute('detail');
        for (let i = 0; i < m.count; i++) {
          if (detail.getX(i) === 3) sheets++;
          if (detail.getX(i) !== 6) continue;
          const pivot = new T.Matrix4();
          m.getMatrixAt(i, pivot);
          const { s: at, lateral } = portCoords(
            new T.Vector3().setFromMatrixPosition(pivot),
          );
          assert.equal(inlandLimit(at), 7.7);
          assert.ok(lateral > 7.7 && lateral < 8.65);
          fruit++;
        }
      }
    }
    assert.ok(sheets > 120);
    const repair = marketBlocks(s).includes(0);
    assert.equal(fruit, (15 - Number(repair)) * 5 * 21);
    const bench = group.getObjectByName('Salt Quay · night shift');
    assert.equal(Boolean(bench), repair);
    if (bench)
      assert.ok(
        bench.geometry.attributes.position.array.every(Number.isFinite),
      );
  }
  bazaar.dispose();
  assert.equal(group.children.length, 0);
});
