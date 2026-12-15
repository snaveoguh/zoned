module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1,
      route = ctx.systems.get('route');
    const { point, depots, shopCentres, gates } =
      await import('./js/features/route/path.js');
    const receipts = [];
    let t = ctx.time;
    const go = (s, x) => {
      p.pos.copy(point(s, x));
      p.vel.set(0, 0, 0);
      route.update(ctx, 0.03, (t += 0.03));
    };
    const use = () => route.onInteract(ctx);
    for (let i = 0; i < 5; i++) {
      go(shopCentres[i], -5);
      use();
      go(shopCentres[i], 0);
      go(depots[i], 0);
      go(depots[i], 5);
      go(depots[i], 10.8);
      if (!route.prompt(ctx)?.includes('COLLECT') || !use())
        return 'missing pickup ' + i;
      go(depots[i], 5);
      go(depots[i], 0);
      go(shopCentres[i], -5);
      if (!route.prompt(ctx)?.includes('DELIVER') || !use())
        return 'missing return ' + i;
      receipts.push(ctx.state.money);
      go(shopCentres[i], 0);
      if (i < 4) {
        go(gates[i] - 1, 0);
        use();
        go(gates[i] + 1, 0);
      }
    }
    return [ctx.state.route.paid, ...receipts].join();
  });
  expect(
    result === '4,8,14,20,26,30',
    'earn the crossing without crates ' + result,
  );
};
module.exports.system = 'route';
