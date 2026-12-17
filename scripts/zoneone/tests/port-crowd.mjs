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
const { population, crowd, marketLedger } =
  await import('../../../public/zoneone/js/features/port/crowd.js');
const { portPoint, circumference } =
  await import('../../../public/zoneone/js/features/port/path.js');

test('quay has seated sellers, moving lanes and a stable population', () => {
  const all = population();
  assert.equal(all.length, 1551);
  const visitors=all.filter(a=>!a.vendor&&Math.abs(a.s-24)>6&&a.s>5);
  assert.equal(new Set(visitors.map(a=>a.profile.id)).size,500);
  assert.equal(all.filter((a) => a.vendor).length, 141);
  assert.equal(all.filter((a) => a.seated).length, 47);
  assert.equal(all.filter((a) => a.speed).length, 846);
  assert.deepEqual(all[1], population()[1]);
});

test('ice errands, witnesses and cleanup across the quay seam', () => {
  let restore,
    reset,
    reported = 0;
  const ctx = {
    state: {
      money: 0,
      route: {
        report() {
          reported++;
        },
      },
    },
    events: {
      on(name, handler) {
        assert.equal(name, 'run:started');
        reset = handler;
        return () => {};
      },
    },
    run: {
      active: true,
      persist(name, h) {
        assert.equal(name, 'portMarket');
        restore = h;
        return () => {};
      },
    },
    player: { enabled: true, pos: new T.Vector3(), yaw: 0 },
    hud: { toast() {} },
    sound: { burst() {} },
    layers: { EXTERIOR: 2 },
    patchMaterial: (m) => m,
  };
  const stop = marketLedger(ctx);
  const root = new T.Group();
  const model = crowd(ctx, root);
  function visit(s, lane = 6.9) {
    ctx.player.pos.copy(portPoint(s, lane));
    ctx.player.yaw = Math.PI / 2 - s / 360;
    model.update(0.03, 1, s);
    assert.equal(root.children.length, 5);
    for (const m of root.children) {
      assert.ok(m.isInstancedMesh);
      assert.ok(
        m.count < m.instanceMatrix.count || m.instanceMatrix.count === 1,
      );
      assert.ok(
        m.instanceMatrix.array.subarray(0, m.count * 16).every(Number.isFinite),
      );
    }
  }
  visit(circumference - 0.1);
  visit(40);
  assert.doesNotMatch(model.prompt(), /COLLECT/);
  for (const s of [8, 40, 56]) {
    visit(s);
    assert.match(model.prompt(), /ICE/);
    assert.equal(ctx.state.money, 0);
    assert.ok(model.interact());
  }
  assert.equal(ctx.state.money, 12);
  assert.equal(restore.get(), 3);
  model.interact();
  assert.equal(ctx.state.money, 12);
  visit(56, 7.5);
  assert.ok(model.strike(1, 'straight'));
  assert.equal(reported, 1);
  reset();
  assert.equal(ctx.state.portMarket.earned, 0);
  restore.set(3);
  assert.equal(ctx.state.portMarket.earned, 12);
  // A second job must survive resume and stack with ice without repaying it.
  visit(24);
  assert.match(model.prompt(), /MECHANIC/);
  assert.ok(model.interact());
  assert.equal(ctx.state.portMarket.greeting, 1);
  model.interact();
  assert.deepEqual(restore.get(), { stage: 3, repair: 1 });
  visit(55, 6.9);
  assert.doesNotMatch(model.prompt() || '', /RELAY/);
  visit(55, -8.2);
  assert.match(model.prompt(), /FIT RELAY/);
  assert.ok(model.interact());
  assert.equal(ctx.state.money, 12);
  const snapshot = restore.get();
  reset();
  assert.equal(ctx.state.portMarket.repair, 0);
  restore.set(snapshot);
  visit(24);
  assert.match(model.prompt(), /CLAIM/);
  assert.ok(model.interact());
  assert.equal(ctx.state.money, 21);
  model.interact();
  assert.equal(ctx.state.money, 21);
  restore.set(restore.get());
  assert.equal(ctx.state.portMarket.earned, 21);
  restore.set({ stage: '3', repair: 4 });
  assert.equal(ctx.state.portMarket.earned, 0);
  restore.set(-1);
  assert.equal(restore.get(), 0);
  model.dispose();
  stop();
  assert.equal(root.children.length, 0);
  assert.equal(ctx.state.portMarket, undefined);
});

test('all 500 named profiles appear on the quay with reproducible wardrobes', async () => {
  const { character, characters } =
    await import('../../../public/zoneone/js/features/catalog/people.js');
  assert.equal(characters.length, 500);
  assert.equal(
    new Set(
      population()
        .filter((a) => !a.mechanic)
        .map((a) => a.profile),
    ).size,
    500,
  );
  for (const field of ['name', 'history'])
    assert.equal(new Set(characters.map((p) => p[field])).size, 500);
  for (const [field, n] of Object.entries({
    occupation: 20,
    face: 4,
    headwear: 7,
    garment: 6,
    pattern: 4,
  }))
    assert.equal(new Set(characters.map((p) => p[field])).size, n);
  for (const p of characters) {
    assert.equal(p, character(p.id + 500));
    assert.equal(p, character(p.id - 500));
    for (const color of [p.skin, p.cloth, p.trim, p.trousers, p.hair])
      assert.ok(Number.isInteger(color) && color > 0 && color <= 0xffffff);
    assert.ok(
      p.width > 0.8 && p.width < 1.28 && p.height >= 0.9 && p.height < 1.12,
    );
  }
});
