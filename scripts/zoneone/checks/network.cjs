module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { gate, village, position } =
      await import('./js/features/outback/viaduct.js');
    const drive = ctx.systems.get('driving'),
      valley = ctx.systems.get('outback'),
      wild = ctx.systems.get('wilds');
    const { paths } = await import('./js/features/outback/paths.js');
    const { east, fork } = await import('./js/features/outback/east.js');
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
    let previous = Math.PI;
    // Test driver only. Aim a few metres ahead and tap the same keys a
    // player uses. Holding W alone now keeps the wheel straight on bends.
    for (let i = 0; i < 5000 && p.pos.x < 1770; i++) {
      const { s, network, heading, speed } = r;
      let target, limit;
      if (network === 'fold') {
        target = { x: p.pos.x + 12, z: 110 };
        limit = p.pos.x > 1720 ? 11 : 18;
      } else if (network === 'east') {
        target = east(s + 10);
        limit = 14;
      } else if (s < gate) {
        const u = -p.pos.z + 6;
        target = { x: paths(u)[1], z: -u };
        limit = 7;
      } else {
        // Approach the fork on the right, then steer onto the coast ramp.
        target = position(s + 9, s > fork - 26 ? -1.15 : 0);
        limit = 11;
      }
      const angle = Math.atan2(target.x - p.pos.x, target.z - p.pos.z) - heading;
      // Release the key early enough for the steering rack to unwind.
      const error =
        Math.atan2(Math.sin(angle), Math.cos(angle)) -
        2.4 * Math.sin(heading - previous);
      previous = heading;
      p.keys.KeyA = error > 0.018;
      p.keys.KeyD = error < -0.018;
      p.keys.KeyW = speed < limit;
      p.keys.KeyS = speed > limit + 1;
      p.update(0.05);
      if (i % 6 === 0) {
        valley.update(ctx, 0.05, ctx.time + i * 0.05);
        wild.update(ctx, 0.05, ctx.time + i * 0.05);
        market ||= ctx.state.wilds.name === 'Night Swim';
      }
      if (!ctx.run.active || p.vehicle !== car || p.pos.distanceTo(last) > 3)
        return ['gap', r.s, p.pos];
      last.copy(p.pos);
    }
    p.keys.KeyA = p.keys.KeyD = p.keys.KeyW = p.keys.KeyS = false;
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
