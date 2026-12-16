module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { gate, village, position } =
      await import('./js/features/outback/viaduct.js');
    const drive = ctx.systems.get('driving'),
      valley = ctx.systems.get('outback'),
      wild = ctx.systems.get('wilds');
    p.pos.copy(position(village)).z += 2.75;
    p.grounded = true;
    p.vel.set(0, 0, 0);
    drive.update(ctx, 0, ctx.time);
    const mount = () => drive.onKey(ctx, { code: 'KeyT' });
    mount();
    const car = p.vehicle,
      r = ctx.state.driving;
    if (!car || !r.spine) return 'mount';
    const last = p.pos.clone();
    let market = false;
    p.keys.KeyW = true;
    for (let i = 0; i < 1600 && p.pos.x < 1770; i++) {
      p.keys.KeyD = !r.network && r.s > gate + 1;
      p.update(0.08);
      if (i % 6 === 0) {
        valley.update(ctx, 0.08, ctx.time + i * 0.08);
        wild.update(ctx, 0.08, ctx.time + i * 0.08);
        market ||= ctx.state.wilds.name === 'Night Swim';
      }
      if (!ctx.run.active || p.vehicle !== car || p.pos.distanceTo(last) > 3)
        return ['gap', r.s, p.pos];
      last.copy(p.pos);
    }
    p.keys.KeyW = p.keys.KeyD = false;
    p.keys.Space = true;
    for (let i = 0; i < 40; i++) p.update(0.05);
    p.keys.Space = false;
    if (!market || r.network !== 'fold' || p.pos.x < 1770)
      return ['towns', p.pos, market, r.network];
    mount();
    if (p.vehicle || p.pos.distanceTo(last) > 20) return 'park';
    mount();
    return !!p.vehicle && r.active && r.network === 'fold';
  });
  expect(
    result === true,
    'Drive from Kilima through Night Swim, park and remount ' +
      JSON.stringify(result),
  );
};
module.exports.system = 'driving';
