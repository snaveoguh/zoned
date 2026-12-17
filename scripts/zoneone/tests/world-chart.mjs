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
const { worldChart, worldFrame, worldPosition } =
  await import('../../../public/zoneone/js/features/route/world-chart.js');
const { village, gate, join, position } =
  await import('../../../public/zoneone/js/features/outback/viaduct.js');
const { length, gates } =
  await import('../../../public/zoneone/js/features/route/path.js');
test('Every metre of the Kilima to Lens drive fits the north-up overview and follows the player at local scales', () => {
  const frame = worldFrame(position(village), 0);
  for (let s = village; s <= length; s++) {
    const p = position(s);
    assert.ok(
      frame.x(p.x) > 0 &&
        frame.x(p.x) < 560 &&
        frame.z(p.z) > 0 &&
        frame.z(p.z) < 400,
    );
    for (const zoom of [1, 2, 3]) {
      const f = worldFrame(p, zoom);
      assert.equal(f.x(p.x), 280);
      assert.equal(f.z(p.z), 200);
    }
  }
});
test('Road markers, gate progress and remaining distance track the same drive', () => {
  const labels = [];
  const context = new Proxy(
    { fillText: (name) => labels.push(name) },
    { get: (o, k) => o[k] ?? (() => {}) },
  );
  const footer = {},
    canvas = { getContext: () => context };
  const draw = worldChart({
    querySelector: (t) =>
      t === 'canvas' ? canvas : t === 'figcaption' ? footer : {},
  });
  for (const s of [village, gate, join, ...gates, length]) {
    const paid = gates.filter((g) => g <= s).length;
    draw(
      {
        state: { driving: { spine: true, s }, route: { paid } },
        player: { pos: position(s), yaw: 0 },
        time: s - village,
      },
      0,
    );
    assert.ok(footer.textContent.includes(paid + '/4 gates'));
  }
  for (const n of [
    'KILIMA',
    'SUN GATE',
    'SALT QUAY',
    'NIGHT SWIM',
    'THE FOLD',
    'BRINEGLASS',
    'ROOTWAKE',
    'NIGHT LOOM',
    'FORK',
    'LENS',
    '01  ✓',
  ])
    assert.ok(labels.includes(n));
  assert.ok(footer.textContent.includes('Lens  0 m'));
});

test('East road and every Fold destination use scene metres even after a rebase', async () => {
  const { east, extent } =
    await import('../../../public/zoneone/js/features/outback/east.js');
  const { stops } =
    await import('../../../public/zoneone/js/features/towns/stops.js');
  const frame = worldFrame(position(village), 0);
  const visible = ({ x, z }) =>
    assert.ok(
      frame.x(x) > 0 && frame.x(x) < 560 && frame.z(z) > 0 && frame.z(z) < 400,
    );
  for (let i = 0; i <= extent; i++) visible(east(i));
  for (const { x, z } of [...stops, { x: 11, z: -2 }, { x: 0, z: 13 }]) {
    const base = { x: 5100, z: 5100 };
    const state = { wilds: { inside: true, x, z, base } };
    const pos = worldPosition(state, { x: 5118, z: 5130 });
    assert.deepEqual(pos, { x: 1180 + x * 36 + 18, z: 182 + z * 36 + 30 });
    visible(pos);
    state.driving = { network: 'fold' };
    assert.deepEqual(worldPosition(state, pos), pos);
  }
});
