module.exports = async ({ page, expect }) => {
  await page.waitForFunction(() => __z1.ctx.state.worker?.ready, null, {
    timeout: 180000,
  });
  const result = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point, coords } = await import('./js/features/route/path.js');
    const axis = point(1).sub(point(0));
    const bike = ctx.systems.get('bicycle'),
      runner = ctx.systems.get('player');
    const mount = () => bike.onKey(ctx, { code: 'KeyB' });
    p.mode = 'tp';
    p.yaw = Math.atan2(-axis.x, -axis.z);
    p.pos.copy(point(34));
    p.grounded = true;
    mount();
    p.keys.KeyW = true;
    for (let i = 0; i < 100; i++) {
      p.update(0.05);
      bike.update(ctx, 0.05, i * 0.05);
      runner.update(ctx, 0.05, i * 0.05);
    }
    const distance = coords(p.pos).s - 34;
    const riding =
      ctx.state.worker.action === 'ride' &&
      ctx.state.bicycle.riding &&
      scene.getObjectByName('Salt courier')?.visible;
    p.keys.KeyW = false;
    p.keys.Space = true;
    for (let i = 0; i < 20; i++) p.update(0.05);
    const stopped = p.speed === 0 && p.grounded;
    p.keys.Space = false;
    mount();
    return {
      distance,
      riding,
      stopped,
      dismounted: !p.bicycle && !ctx.state.bicycle.riding,
    };
  });
  expect(
    result.distance > 25 &&
      result.riding &&
      result.stopped &&
      result.dismounted,
    'bicycle, rider, brake and dismount ' + JSON.stringify(result),
  );
};
module.exports.system = 'bicycle';
