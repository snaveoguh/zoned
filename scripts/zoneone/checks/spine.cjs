// The only placement is on foot beside the Kilima coupe. No warps, seeded
// credits, scene changes or gate overrides during the actual drive.
module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { state, systems } = ctx;
    const drive = systems.get('driving'),
      area = systems.get('outback'),
      route = systems.get('route');
    const { join, village, position } =
      await import('./js/features/outback/viaduct.js');
    const { length } = await import('./js/features/route/path.js');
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
    p.keys.KeyW = true;
    for (let i = 0; i < 3200 && !state.route.arrived; i++) {
      p.update(0.08);
      time += 0.08;
      if (run.s < join + 6) area.update(ctx, 0.08, time);
      if (run.s >= join) route.update(ctx, 0.08, time);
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
    p.keys.KeyW = false;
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
