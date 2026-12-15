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
const { Builder } = await import('../../../public/zoneone/js/build.js');
const { Player } = await import('../../../public/zoneone/js/player.js');
const { CITY_CENTRE } = await import('../../../public/zoneone/js/exterior.js');
const { point, coords, gates, length, buildPath } =
  await import('../../../public/zoneone/js/features/route/path.js');

function fixture() {
  const root = new T.Group();
  const builder = new Builder({}, new T.Vector3(0, 60, 0));
  const player = {
    pos: point(1),
    vel: new T.Vector3(),
    speed: 0,
    col: builder.colliders,
  };
  const path = buildPath(
    { builder, player, patchMaterial: (m) => m, layers: { EXTERIOR: 2 } },
    root,
  );
  return { builder, player, path, root };
}

test('projection and landmarks run from the west roof to the Lens', () => {
  const p = point(0);
  assert.ok(p.distanceTo(new T.Vector3(-0.3, 62.75, 7)) < 1e-6);
  for (const [i, s] of [...gates, length].entries()) {
    const v = point(s);
    assert.ok(
      Math.abs(
        Math.hypot(v.x - CITY_CENTRE.x, v.z - CITY_CENTRE.z) -
          [2580, 2060, 1540, 1020, 160][i],
      ) < 1e-6,
    );
    const q = coords(point(s, -0.72));
    assert.ok(Math.abs(q.s - s) + Math.abs(q.lateral + 0.72) < 1e-6);
  }
});

test('every diagonal slab supports both lanes with no seam in the rail path', () => {
  const { player, path, builder, root } = fixture();
  for (let s = 0.55; s < length; s += 0.31)
    for (const lateral of [-1, 0, 1]) {
      const v = point(s, lateral * (s > 23 ? 3.69 : 0.88));
      assert.equal(Player.prototype._ground.call(player, v, v.y + 0.01), v.y);
    }
  const jump = new T.Vector3(-2, 62.8, 4);
  assert.ok(Player.prototype._ground.call(player, jump, jump.y) < 60);
  path.dispose();
  assert.equal(builder.colliders.length, 0);
  assert.equal(root.children.length, 0);
});

test('the four closed gates arrest a sprint, passage is reversible and rails constrain corners', () => {
  const { player, path } = fixture();
  for (const [i, s] of [...gates, length].entries()) {
    player.pos.copy(point(s + 0.75, 4.05));
    player.vel.copy(point(14)).sub(point(0));
    path.update();
    const q = coords(player.pos);
    assert.ok(q.s < s - 0.3 && q.s > s - 0.6 && q.lateral <= 3.69001);
    if (i < 4) {
      path.setGate(i, true);
      player.pos.copy(point(s + 0.75));
      path.update();
      assert.ok(coords(player.pos).s > s + 0.7);
    }
  }
  player.pos.copy(point(-0.4));
  path.update();
  assert.ok(coords(player.pos).s < 0);
  path.dispose();
});

test('all five booths admit a pedestrian and restrain a sprint into each wall', () => {
  const { player, path } = fixture();
  for (const [i, base] of [94, ...gates].entries()) {
    const centre = base + 21;
    if (i) path.setGate(i - 1, true);
    for (let lateral = -3; lateral >= -8; lateral -= 0.5) {
      player.pos.copy(point(centre, lateral));
      path.update();
      assert.ok(
        Math.abs(coords(player.pos).lateral - Math.max(-7.15, lateral)) < 1e-6,
      );
      assert.equal(
        Player.prototype._ground.call(player, player.pos, player.pos.y),
        player.pos.y,
      );
    }
    for (const sign of [-1, 1]) {
      player.pos.copy(point(centre + sign * 2, -6));
      player.vel.copy(point(14 * sign)).sub(point(0));
      path.update();
      assert.ok(Math.abs(coords(player.pos).s - centre) < 1.21);
      assert.ok(player.speed < 0.001);
    }
    player.pos.copy(point(centre, -3));
    path.update();
    player.pos.copy(point(centre + 4, -4.5));
    path.update();
    assert.ok(coords(player.pos).lateral > -3.7);
  }
  path.dispose();
});

test('all five stockrooms have a supported floor, solid walls and a reversible door', () => {
  const { player, path } = fixture();
  for (const [i, base] of [94, ...gates].entries()) {
    if (i) path.setGate(i - 1, true);
    const s = base + 34;
    function step(x, z) {
      player.pos.copy(point(s + x, z));
      path.update();
      const a = coords(player.pos);
      assert.ok(
        Math.abs(
          player.pos.y -
            Player.prototype._ground.call(player, player.pos, player.pos.y),
        ) < 0.001,
      );
      return a;
    }
    for (let z = 3; z < 11.6; z += 0.25)
      assert.ok(Math.abs(step(0, z).lateral - z) < 0.01);
    assert.ok(step(0, 12).lateral < 11.66);
    for (const k of [-1, 1]) {
      assert.ok(Math.abs(step(3 * k, 8).s - s) < 2.51);
      assert.ok(step(k * 2, 6).lateral > 6.4);
    }
    for (let z = 7; z >= 3; z -= 0.25)
      assert.ok(Math.abs(step(0, z).lateral - z) < 0.01);
    assert.ok(step(2, 4).lateral < 3.7);
  }
  path.dispose();
});

test('each market supports a round trip through both back streets and return through the shop doors', async () => {
  const { quarters, quarterClamp, isQuarter, depots, parkStart, parkEnd } =
    await import('../../../public/zoneone/js/features/route/path.js');
  const { player, path, root } = fixture();
  const cases = [];
  for (let i = 0; i < 4; i++) path.setGate(i, true);
  for (const base of quarters) {
    assert.ok(isQuarter(base + 24));
    assert.ok(base + 76 < length);
    assert.ok(!depots.some((d) => base + 18 < d + 4 && base + 76 > d - 4));
    assert.ok(base + 76 <= parkStart || base + 18 >= parkEnd);
    for (const sign of [-1, 1]) {
      const original = [24, 0],
        cycle = [
          original,
          [24, 28],
          [46, 28],
          [46, 14],
          [35, 14],
          [35, 20],
          [35, 14],
          [58, 14],
          [58, 20],
          [58, 14],
          [70, 14],
          [70, 0],
        ];
      let last = original;
      for (const p of cycle) {
        const steps = Math.max(
          1,
          Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 0.55),
        );
        for (let i = 1; i <= steps; i++) {
          const along = base + last[0] + ((p[0] - last[0]) * i) / steps;
          const across = sign * (last[1] + ((p[1] - last[1]) * i) / steps);
          player.pos.copy(point(along, across));
          path.update();
          const out = coords(player.pos);
          assert.ok(
            Math.abs(out.lateral - across) + Math.abs(out.s - along) < 1e-5,
          );
          assert.equal(
            Player.prototype._ground.call(player, player.pos, player.pos.y),
            player.pos.y,
          );
        }
        last = p;
      }
      assert.ok(Math.abs(quarterClamp(base + 31, sign * 4.3).lateral) < 3.7);
      assert.ok(Math.abs(quarterClamp(base + 24, sign * 34).lateral) < 32);
      for (const z of [24, 46, 70]) {
        const parked = (z === 46 ? -1 : 1) === sign;
        assert.equal(
          quarterClamp(base + z, sign * 31.2).lateral,
          sign * (parked ? 29.72 : 31.2),
        );
      }
      assert.ok(Math.abs(quarterClamp(base + 35, sign * 21).lateral) < 20.3);
      assert.ok(Math.abs(quarterClamp(base + 42, sign * 16.3).lateral) < 15.7);
    }
    const fits = root.getObjectByName('Market quarters').children;
    assert.ok(fits.length <= 4 && fits.length >= 2);
    cases.push(base);
  }
  assert.equal(cases.length, 21);
  path.dispose();
});
