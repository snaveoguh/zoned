module.exports = async ({ page, expect }) => {
  const test = await page.evaluate(() => {
    const { player: p, ctx } = __z1;
    const parkour = ctx.systems.get('parkour'),
      flood = ctx.systems.get('flood');
    const dt = 1 / 60;
    function ticks(n) {
      for (let i = 0; i < n; i++) {
        p.update(dt);
        parkour.update(ctx, dt, ctx.time);
        flood.update(ctx, dt, ctx.time + i * dt);
      }
    }
    __z1.setView(1.1, 2.75, 4, Math.PI / 2, 0);
    ticks(6);
    p.keys.KeyW = p.keys.Space = true;
    ticks(300);
    const swimming = ctx.state.parkour.swimming && p.cam.position.y > 1.4;
    const x = p.pos.x;
    ticks(60);
    const moved = p.pos.x < x - 0.3;
    p.keys.KeyW = p.keys.Space = false;
    p.pos.set(-1.2, 0.34, 2.7);
    ticks(1);
    const ride = flood.onInteract(ctx);
    ticks(342);
    return {
      swimming,
      moved,
      ride,
      splashes: ctx.state.flood.splashes,
      roof: p.pos.y,
      active: ctx.run.active,
    };
  });
  expect(
    test.swimming &&
      test.moved &&
      test.ride &&
      test.splashes === 1 &&
      test.active &&
      Math.abs(test.roof - 62.75) < 0.05,
    'swim and winch back to roof ' + JSON.stringify(test),
  );
};
module.exports.system = 'flood';
