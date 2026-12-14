// Drive the real motor and worker synchronously so the sample phase is repeatable.
module.exports = async ({ page, expect }) => {
  await page.waitForFunction(() => __z1.ctx.state.worker?.ready, null, {
    timeout: 90000,
  });
  const result = await page.evaluate(() => {
    const { scene, ctx, player: p } = __z1;
    const worker = ctx.systems.get('player'),
      rig = scene.getObjectByName('Worker');
    p.mode = 'tp';
    __z1.setView(3.8, 0, 5.5, Math.PI, -0.05);
    let roll = 0;
    const step = (i) => {
      p.update(1 / 60);
      worker.update(ctx, 1 / 60, i / 60);
    };
    for (let i = 0; i < 35; i++) {
      p.keys.KeyD = i > 8;
      step(i);
      roll = Math.max(roll, Math.abs(rig.getObjectByName('RHip').rotation.z));
    }
    const yaw = rig.getObjectByName('Pelvis').rotation.y;
    p.keys.KeyD = false;
    for (let i = 35; i < 125; i++) step(i);
    return { yaw, roll, action: ctx.state.worker.action };
  });
  expect(
    Math.abs(result.yaw) > 0.25 && result.roll > 0.05,
    'Strafing turns the pelvis and steps laterally',
  );
  expect(result.action === 'idle', 'Braking settles to idle');
};
module.exports.system = 'player';
