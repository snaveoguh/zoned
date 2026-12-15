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
const { jobs, districts, ledger } =
  await import('../../../public/zoneone/js/features/neighbours/jobs.js');
const { street } =
  await import('../../../public/zoneone/js/features/neighbours/block.js');
const { gates, quarters } =
  await import('../../../public/zoneone/js/features/route/path.js');
const { projectBlock } =
  await import('../../../public/zoneone/js/features/route/quarter.js');
districts(gates);
test('every local job contact lies on a walkable side street, with at least one per ward', () => {
  const counts = [0, 0, 0, 0, 0];
  for (const job of jobs) {
    const base = quarters.find(
      (b) => job.at[0] >= b + 18 && job.at[0] <= b + 76,
    );
    assert.ok(Number.isFinite(base));
    counts[gates.filter((g) => g < job.at[0]).length]++;
    for (const [s, x] of [job.at, ...job.stops.map((n) => n.at)]) {
      const fit = projectBlock(s - base, x, 3.69);
      assert.ok(Math.abs(fit.s - (s - base)) < 1e-6);
      assert.ok(Math.abs(fit.lateral - x) < 1e-6);
    }
  }
  assert.deepEqual(counts, [4, 1, 1, 1, 1]);
});
test('neighbour mesh counts and transforms remain valid at all 8 doors and restore on teardown', () => {
  const scene = new T.Scene();
  const artists = street(
    { scene, patchMaterial: (m) => m, layers: { EXTERIOR: 2 } },
    ledger().info,
  );
  let t = 0;
  for (const job of jobs) {
    artists.update(++t, ...job.at);
    const group = scene.children[0];
    assert.ok(group.children.some((m) => m.count > 0));
    for (const mesh of group.children) {
      assert.ok(mesh.count <= mesh.instanceMatrix.count);
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    }
  }
  artists.dispose();
  assert.equal(scene.children.length, 0);
});
test('in-world E interactions, timeouts, J, HUD, reset and spending rewards use the same job state', async () => {
  const { point } =
    await import('../../../public/zoneone/js/features/route/path.js');
  await import('../../../public/zoneone/js/features/neighbours.js');
  const { getSystem } = await import('../../../public/zoneone/js/systems.js');
  const sys = getSystem('neighbours');
  const panel = { style: {}, remove() {} },
    player = { pos: point(24), enabled: true, yaw: 42 };
  let reset,
    clock = 0;
  const state = { money: 0 };
  const ctx = {
    player,
    state,
    layers: { EXTERIOR: 2 },
    scene: new T.Scene(),
    patchMaterial: (m) => m,
    sound: { burst() {} },
    events: {
      on(_, fn) {
        reset = fn;
        return () => {};
      },
      emit() {},
    },
    run: { active: true, persist: () => () => {} },
    hud: { addPanel: () => panel, toast() {} },
  };
  globalThis.document = { createElement: () => panel };
  try {
    sys.init(ctx);
    function move(pair) {
      player.pos.copy(point(...pair));
      sys.update(ctx, 0.05, (clock += 0.1));
      assert.ok(!panel.textContent?.includes('undefined'));
    }
    move([24, 0]);
    assert.equal(sys.prompt(ctx), null);
    move([24, -6.1]);
    assert.match(sys.prompt(ctx), /EDDA/);
    assert.ok(sys.onInteract(ctx));
    assert.ok(sys.onKey(ctx, { code: 'KeyJ' }));
    move(jobs[3].at);
    sys.onInteract(ctx);
    sys.update(ctx, 25, (clock += 25));
    assert.equal(state.neighbours.active, null);
    let credits = 0;
    for (const j of jobs) {
      move(j.at);
      assert.ok(sys.onInteract(ctx));
      assert.equal(state.neighbours.active, j.id);
      for (const n of j.sequence ?? j.stops.map((_, k) => k)) {
        move(j.stops[n].at);
        assert.ok(sys.onInteract(ctx));
        if (state.neighbours.ready) break;
      }
      move(j.at);
      assert.match(sys.prompt(ctx), /CLAIM/);
      sys.onInteract(ctx);
      credits += j.pay;
      assert.equal(state.money, credits);
    }
    assert.equal(state.money, 94);
    reset();
    assert.deepEqual(state.neighbours.done, []);
  } finally {
    sys.dispose();
    delete globalThis.document;
  }
});
