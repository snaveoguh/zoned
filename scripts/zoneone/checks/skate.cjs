module.exports = async ({ page, expect }) => {
  await page.waitForFunction(() => __z1.ctx.state.worker?.ready, null, {
    timeout: 90000,
  });
  const result = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point, coords } = await import('./js/features/route/path.js');
    const skate = ctx.systems.get('skate'),
      route = ctx.systems.get('route');
    p.pos.copy(point(12));
    p.vel.set(0, 0, 0);
    p.grounded = true;
    p.mode = 'tp';
    p.yaw = 1.925;
    const key = () => skate.onKey(ctx, { code: 'KeyN' });
    function run(n) {
      for (let i = 0; i < n; i++) {
        p.update(1 / 60);
        skate.update(ctx, 1 / 60, ctx.time);
        route.update(ctx, 1 / 60, ctx.time);
      }
    }
    key();
    p.keys.KeyW = true;
    run(60);
    p.keys.KeyW = false;
    p.keys.Space = true;
    run(25);
    p.keys.Space = false;
    p.keys.KeyD = true;
    run(1);
    p.keys.KeyD = false;
    run(12);
    ctx.systems.get('player').update(ctx, 0.016, ctx.time);
    const pop =
      !p.grounded &&
      scene.getObjectByName('Undertow')?.visible &&
      ctx.state.worker.action === 'skate';
    run(65);
    const distance = coords(p.pos).s - 12;
    key();
    return { pop, distance, score: ctx.state.skate.total, off: !p.skate };
  });
  expect(
    result.pop && result.distance > 3 && result.score > 0 && result.off,
    'Carve, pop and land ' + JSON.stringify(result),
  );
};
module.exports.system = 'skate';
