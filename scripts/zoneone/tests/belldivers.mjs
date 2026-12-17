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
const { patrol } =
  await import('../../../public/zoneone/js/features/port/patrol.js');
const { portPoint, portCoords } =
  await import('../../../public/zoneone/js/features/port/path.js');
const { Group, Matrix4, Vector3 } = await import('three');

test('Quay patrol tracks wanted players and releases its batches', () => {
  const group = new Group();
  const state = { port: { inside: true }, wanted: 0 };
  const bots = patrol({ state, player: { pos: portPoint(33) } }, group);
  const [body, arms] = group.children;
  function station() {
    const m = new Matrix4();
    body.getMatrixAt(0, m);
    return portCoords(new Vector3().setFromMatrixPosition(m)).s;
  }
  bots.update(0.05, 0, 33);
  assert.ok(body.count > 0 && arms.count === 2 * body.count);
  assert.ok(arms.instanceMatrix.array.every(Number.isFinite));
  const start = station();
  bots.update(0.05, 0.05, 33);
  assert.ok(station() < start);
  state.wanted = 2;
  for (let i = 0; i < 30; i++) bots.update(0.05, 0.1 + i * 0.05, 33);
  assert.ok(station() > start + 9);
  bots.dispose();
  assert.equal(group.children.length, 0);
});
