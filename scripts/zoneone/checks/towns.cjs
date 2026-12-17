module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { stops, points, briefs } =
      await import('./js/features/towns/stops.js');
    const { ctx, player: p } = __z1;
    const town = ctx.systems.get('towns');
    ctx.systems.get('wilds').arriveByRail(stops[0]);
    town.update(ctx, 0, 1);
    const before = ctx.state.money;
    for (const [x, z] of points) {
      p.pos.copy(ctx.state.wilds.base);
      p.pos.x += x;
      p.pos.z += z;
      if (!town.prompt() || !town.onInteract()) return false;
    }
    town.onInteract();
    return (
      ctx.state.towns.shift[0] === 4 &&
      ctx.state.money === before + briefs[0].fee
    );
  });
  expect(
    result,
    'Zone shift credits wages only after both stations and exactly once',
  );
};
module.exports.system = 'towns';
