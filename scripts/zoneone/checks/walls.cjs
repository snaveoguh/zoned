module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { ctx, player: p } = __z1;
    const area = ctx.systems.get('outback');
    const park = ctx.state.parkour;
    p.pos.set(0.54, 59.96, -14.89);
    p.vel.set(0, 0, 0);
    p.grounded = true;
    p.yaw = p.pitch = 0;
    area.update(ctx, 1 / 60, 3);
    const ticks = (n) => {
      for (let i = 0; i < n; i++) p.update(1 / 60);
    };
    p.keys.KeyW = p.keys.ShiftLeft = true;
    ticks(22);
    const caught = park.move === 'wallrun' && p.vel.z < -6 && p.pos.y > 60.5;
    p.yaw = Math.PI / 2;
    ticks(1);
    const turned = park.move === 'wallcrest';
    for (let i = 0; i < 240 && park.move; i++) ticks(1);
    p.keys.KeyW = p.keys.ShiftLeft = false;
    ticks(30);
    return {
      caught,
      turned,
      roof: p.grounded && p.pos.y > 63 && p.pos.x < 0,
      pos: p.pos.toArray(),
    };
  });
  expect(
    result.caught && result.turned && result.roof,
    'Kilima wall to roof ' + JSON.stringify(result),
  );
};
module.exports.system = 'outback';
