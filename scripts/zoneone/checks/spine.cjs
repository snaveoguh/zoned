// The only placement is on foot beside the Kilima coupe. No warps, seeded
// credits, scene changes or gate overrides during the actual drive.
module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { state, systems } = ctx;
    const drive = systems.get('driving'),
      area = systems.get('outback'),
      route = systems.get('route');
    const { gate, join, village, position } =
      await import('./js/features/outback/viaduct.js');
    const { length } = await import('./js/features/route/path.js');
    const { paths } = await import('./js/features/outback/paths.js');
    p.pos.copy(position(village)).z += 2.75;
    p.grounded = true;
    p.vel.set(0, 0, 0);
    drive.update(ctx, 0, ctx.time);
    const press = () => drive.onKey(ctx, { code: 'KeyT' });
    press();
    const car = p.vehicle,
      run = state.driving;
    if (!car || !run.spine) return 'mount';
    let time = ctx.time;
    const zones = new Set([5]);
    const last = p.pos.clone();
    let previous = Math.PI;
    // Test driver only. Aim a few metres ahead and tap the same keys a
    // player uses. Holding W alone now keeps the wheel straight on bends.
    for (let i = 0; i < 7000 && !state.route.arrived; i++) {
      const { s, heading, speed } = run;
      let target, limit;
      if (s < gate) {
        const u = -p.pos.z + 6;
        target = { x: paths(u)[1], z: -u };
        limit = 7;
      } else {
        target = position(s + (s < join ? 9 : 18));
        limit = s < join ? 11 : 15;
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
      time += 0.05;
      if (run.s < join + 6) area.update(ctx, 0.05, time);
      if (run.s >= join) route.update(ctx, 0.05, time);
      zones.add(state.zone);
      if (
        !Number.isFinite(p.pos.y) ||
        p.pos.distanceTo(last) > 3 ||
        car !== p.vehicle ||
        state.wilds.inside ||
        state.port.inside ||
        !ctx.run.active
      )
        return 'discontinuity at ' + run.s;
      last.copy(p.pos);
    }
    p.keys.KeyA = p.keys.KeyD = p.keys.KeyW = p.keys.KeyS = false;
    p.keys.Space = true;
    for (let i = 0; i < 40; i++) p.update(0.05);
    p.keys.Space = false;
    if (
      !state.route.arrived ||
      state.route.paid !== 4 ||
      zones.size !== 5 ||
      run.s < length - 6
    )
      return [run.s, state.route.paid, ...zones];
    press();
    return !p.vehicle && state.zone === 1;
  });
  expect(
    result === true,
    'Kilima to Lens with one car and four patrols ' + JSON.stringify(result),
  );
};
module.exports.system = 'driving';
