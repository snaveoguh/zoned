module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const route = ctx.systems.get('route'),
      lobby = ctx.systems.get('lens-lobby');
    const { point, length, gates } =
      await import('./js/features/route/path.js');
    const { CITY_CENTRE } = await import('./js/exterior.js');
    const go = (s) => {
      p.pos.copy(point(s));
      p.vel.set(0, 0, 0);
      p.grounded = true;
      route.update(ctx, 0.05, ctx.time);
    };
    for (const gate of gates) {
      for (const offset of [18, 4, 1]) {
        go(gate - offset);
        route.onInteract(ctx);
      }
    }
    go(length - 0.5);
    if (!lobby.onInteract(ctx) || !ctx.state.lobby.inside) return 'entry';
    route.update(ctx, 0.05, ctx.time);
    if (p.pos.distanceTo(CITY_CENTRE.clone().setY(76)) > 9)
      return 'bridge clamp';
    p.pos.z = CITY_CENTRE.z - 2.2;
    if (!lobby.onInteract(ctx) || !ctx.state.lobby.complete) return 'terminal';
    p.pos.z = CITY_CENTRE.z + 10.5;
    if (
      !lobby.onInteract(ctx) ||
      ctx.state.lobby.inside ||
      !ctx.state.lobby.complete ||
      p.pos.distanceTo(point(length - 2.4)) > 0.01
    )
      return 'return';
    return 'ok';
  });
  expect(
    result === 'ok',
    'Take lift, find Nora’s transfer, return to Zone 1 · ' + result,
  );
};
module.exports.system = 'lens-lobby';
