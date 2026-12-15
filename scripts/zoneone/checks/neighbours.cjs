module.exports = async ({ page, expect }) => {
  const out = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { point, gates } = await import('./js/features/route/path.js');
    const system = ctx.systems.get('neighbours'),
      route = ctx.systems.get('route');
    const controls = [];
    let time = ctx.time;
    function go(s, lane) {
      p.pos.copy(point(s, lane));
      p.vel.set(0, 0, 0);
      p.grounded = true;
      route.update(ctx, 0.05, (time += 0.08));
      system.update(ctx, 0.05, time);
      controls.push(system.prompt(ctx));
      return system.onInteract(ctx);
    }
    const initial = ctx.state.money;
    go(24, 0);
    go(24, -6.1);
    go(24, -15);
    go(46, -15);
    go(24, -6.1);
    go(24, -6.1);
    go(24, 7);
    const left = system.onKey(ctx, { code: 'KeyJ', repeat: false });
    go(gates[0]-1, 0);
    const free = route.prompt(ctx)?.includes('FREE') && route.onInteract(ctx) && ctx.state.route.paid === 1;
    go(gates[1]-1, 0);
    const spent = route.prompt(ctx)?.includes('BRIBE');
    return {
      free, spent,
      controls,
      paid: ctx.state.money - initial,
      active: ctx.state.neighbours.active,
      left,
      done: ctx.state.neighbours.done,
    };
  });
  expect(
    out.free && out.spent &&
    out.controls[0] === null &&
      out.controls[1]?.includes('EDDA') &&
      out.controls[4]?.includes('CLAIM') &&
      out.paid === 8 &&
      out.done.join() === 'pump' &&
      out.left &&
      !out.active,
    'local valves, one payout, cancellation ' + JSON.stringify(out),
  );
};
module.exports.system = 'neighbours';
