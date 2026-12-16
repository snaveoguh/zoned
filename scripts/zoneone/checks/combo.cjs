module.exports = async ({ page, expect }) => {
  await page.waitForFunction(() => __z1.ctx.state.worker?.ready, null, {
    timeout: 90000,
  });
  const out = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point } = await import('./js/features/route/path.js');
    const route = ctx.systems.get('route'),
      worker = ctx.systems.get('player');
    const press = () => route.onKey(ctx, { code: 'KeyQ' });
    p.pos.copy(point(16));
    p.grounded = true;
    p.mode = 'tp';
    p.viewPan = 1;
    p.yaw = 1.925;
    p.vel.set(0, 0, 0);
    const tick = (n) => {
      for (let i = 0; i < n; i++) {
        route.update(ctx, 0.02, ctx.time);
        worker.update(ctx, 0.02, ctx.time);
      }
    };
    tick(1);
    press();
    press();
    tick(21);
    const middle = ctx.state.route.combo.beat;
    press();
    tick(33);
    const third = ctx.state.route.combo.beat;
    const hip = scene.getObjectByName('Worker').getObjectByName('RHip')
      .rotation.x;
    tick(26);
    const done = ctx.state.route.combo.beat;
    // Walk into the first corrupt patrol's contact radius and counter before
    // the existing half-second theft window closes.
    const guard = ctx.state.route.hostiles[0];
    const axis = point(1).sub(point(0));
    p.yaw = Math.atan2(-axis.x, -axis.z);
    p.pos.copy(point(guard.home - 1.5, guard.street));
    tick(11);
    press();
    return { middle, third, hip, done, counter: guard.stun > 0 };
  });
  expect(
    out.middle === 2 &&
      out.third === 3 &&
      out.hip < -1.5 &&
      !out.done &&
      out.counter,
    'Q chain reaches the skinned body then releases ' + JSON.stringify(out),
  );
};
module.exports.system = 'route';
