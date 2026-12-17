import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL(
  '../../../public/zoneone/vendor/three.module.min.js',
  import.meta.url,
).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `export function resolve(id,ctx,next){return next(id==='three'?'${three}':id,ctx)}`,
    ),
);
const { Vector3 } = await import('three');
const { ascent } =
  await import('../../../public/zoneone/js/features/wilds/climb.js');
const { buildings } =
  await import('../../../public/zoneone/js/features/catalog/buildings.js');
test('climb both ways on the tree and on every building kit, then restore free movement', () => {
  for (const kit of [null, ...buildings]) {
    const base = new Vector3(40, 3, 40);
    const plot = { x: 18, z: 18, w: 10, d: 10, h: 23 };
    const w = {
      base,
      parcel: { village: !kit, plots: kit ? [plot] : [], buildings: [kit] },
    };
    const walk = () => false;
    const player = {
      enabled: true,
      pos: base.clone().add(new Vector3(18, 0, kit ? 23.7 : 21.65)),
      grounded: true,
      vel: new Vector3(),
      keys: { KeyW: true },
      traverse: walk,
    };
    const climb = ascent({ player, state: {} }, w);
    climb.reset();
    assert.ok(climb.prompt());
    assert.ok(climb.toggle());
    for (let i = 0; i < 120; i++) player.traverse(0.05);
    assert.equal(w.deck, kit ? 23.105 : 24);
    assert.equal(player.traverse, walk);
    const landing = player.pos.clone().sub(base);
    climb.constrain(landing);
    assert.ok(landing.toArray().every(Number.isFinite));
    player.keys = { KeyS: true };
    assert.ok(climb.toggle());
    for (let i = 0; i < 120; i++) player.traverse(0.05);
    assert.equal(player.traverse, walk);
    assert.equal(w.deck, 0);
    assert.equal(player.pos.y, 3);
  }
});
