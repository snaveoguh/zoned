module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1,
      route = ctx.systems.get('route');
    const { point, gates, length, shopCentres } =
      await import('./js/features/route/path.js');
    const axis = point(1).sub(point(0));
    let time = ctx.time;
    function go(s, x = 0) {
      p.pos.copy(point(s, x));
      p.yaw = Math.atan2(-axis.x, -axis.z);
      p.vel.set(0, 0, 0);
      p.grounded = true;
      route.update(ctx, 0.05, (time += 0.05));
    }
    go(7, 0.61);
    const talk = route.prompt(ctx)?.includes('TALK') && route.onInteract(ctx);
    const shove =
      route.onKey(ctx, { code: 'KeyQ', repeat: false }) &&
      ctx.state.wanted === 1;
    const zones = [],
      shops = [];
    for (let i = 0; i <= gates.length; i++) {
      go(shopCentres[i], -5);
      shops.push(!!route.prompt(ctx) && route.onInteract(ctx));
      if (i === 4) break;
      const s = gates[i];
      for (const a of [s - 18, s - 4]) {
        go(a);
        route.onInteract(ctx);
      }
      go(s - 1);
      route.onInteract(ctx);
      go(s + 1);
      zones.push(ctx.state.zone);
    }
    go(length - 0.5);
    return {
      talk,
      shove,
      zones,
      shops,
      arrived: ctx.state.route.arrived,
      paid: ctx.state.route.paid,
    };
  });
  expect(
    result.talk &&
      result.shove &&
      result.paid === 4 &&
      result.zones.join() === '4,3,2,1' &&
      result.shops.every(Boolean) &&
      result.arrived,
    'salvage, shops, wanted, paid crossings and Lens arrival ' +
      JSON.stringify(result),
  );
};
module.exports.system = 'route';
