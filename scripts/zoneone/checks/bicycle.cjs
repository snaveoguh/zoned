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
    p.pos.copy(point(190));
    p.grounded = true;
    runner.update(ctx, 0.05, 0);
    bike.update(ctx, 0.05, 0);
    const carrying = !scene.getObjectByName('Undertow')?.visible;

    mount();
    const pack = scene.getObjectByName('Undertow');
    let unfolding = false;
    p.keys.KeyW = true;
    for (let i = 0; i < 150; i++) {
      p.update(0.05);
      bike.update(ctx, 0.05, i * 0.05);
      runner.update(ctx, 0.05, i * 0.05);
      if (i === 4)
        unfolding =
          ctx.state.bicycle.stage === 'deploying' &&
          pack.parent === scene &&
          pack.getObjectByName('Ion rails').scale.z > 0 &&
          pack.getObjectByName('Ion rails').scale.z < 1;
    }
    const distance = coords(p.pos).s - 190;
    const riding =
      ctx.state.worker.action === 'ride' &&
      ctx.state.bicycle.riding &&
      scene.getObjectByName('Undertow')?.visible;
    p.keys.KeyW = false;
    p.keys.Space = true;
    for (let i = 0; i < 20; i++) p.update(0.05);
    const stopped = p.speed === 0 && p.grounded;
    p.keys.Space = false;
    const worker = scene.getObjectByName('Worker');
    let peak = 0,
      compression = 0;
    for (let frame = 0; frame < 102; frame++) {
      p.keys.KeyJ = frame < 34;
      p.update(1 / 60);
      bike.update(ctx, 1 / 60, frame / 60);
      runner.update(ctx, 1 / 60, frame / 60);
      peak = Math.max(peak, pack.position.y - p.pos.y - p.bicycle.hover);
      if (frame > 84) compression = Math.max(compression, p.bicycle.squash);
      if (Math.abs(pack.position.y - worker.position.y) > 0.001)
        return { detached: true };
    }
    const hop =
      peak > 0.83 && peak < 1 && compression > 0.22 && p.bicycle.lift < 0.05;
    mount();
    for (let i = 0; i < 38; i++) {
      p.update(0.05);
      bike.update(ctx, 0.05, i * 0.05);
      runner.update(ctx, 0.05, i * 0.05);
    }
    const repacked = !pack.visible && pack.parent === scene;
    p.mode = 'fp';
    bike.update(ctx, 0.05, 2);
    return {
      carrying,
      unfolding,
      repacked,
      hidden: !pack.visible,
      distance,
      riding,
      stopped,
      hop,
      peak,
      compression,
      dismounted: !p.bicycle && !ctx.state.bicycle.riding,
    };
  });
  expect(
    result.distance > 25 &&
      result.carrying &&
      result.unfolding &&
      result.repacked &&
      result.hidden &&
      result.riding &&
      result.stopped &&
      result.hop &&
      result.dismounted,
    'hoverboard, rider, brake and dismount ' + JSON.stringify(result),
  );
};
module.exports.system = 'bicycle';
