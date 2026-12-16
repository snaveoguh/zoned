module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { ctx, player: p } = __z1;
    const area = ctx.systems.get('outback');
    const { state } = ctx;
    const start = state.outback?.active && p.pos.y >= ctx.O.y - 0.05;
    p.pos.set(0.8, 62.75, 7);
    p.vel.set(0, 0, 0);
    p.yaw = Math.PI / 2;
    p.grounded = true;
    p.keys.KeyW = true;
    for (let i = 0; i < 90; i++) p.update(1 / 60);
    p.keys.KeyW = false;
    const drop = [p.pos.x, p.pos.y, p.grounded];
    const visit = (x, z) => {
      p.pos.set(x, 59.96, z);
      p.vel.set(0, 0, 0);
      p.grounded = true;
      area.update(ctx, 0.016, 3);
      return area.prompt(ctx);
    };
    const open = [-65, 5, 75].every((x) => {
      visit(x, -100);
      return Math.abs(p._ground(p.pos, 60) - 59.96) < 0.001;
    });
    const job =
      visit(3.3, -23) && area.onInteract(ctx) && state.trailTrade.first === 1;
    const drink =
      visit(9, -23.25)?.includes('HOUSE BREW') && area.onInteract(ctx);
    const rumour = area.onInteract(ctx) && state.outback.stub === 1;
    const clue =
      visit(-4.1, -29.8) && area.onInteract(ctx) && state.outback.stub === 2;
    const gate = visit(5, -260);
    area.onInteract(ctx);
    return {
      start,
      drop,
      open,
      job,
      tavern: !!(drink && rumour && clue),
      gate,
      entered: state.wilds.inside && !state.outback.active,
    };
  });
  const { start, drop, open, job, gate, entered } = result;
  expect(
    start &&
      drop[0] < 0 &&
      Math.abs(drop[1] - 59.96) < 0.001 &&
      drop[2] &&
      open &&
      job &&
      result.tavern &&
      gate?.includes('SUN GATE') &&
      entered,
    'Kilima landing, open terrain, delivery and Fold entry ' +
      JSON.stringify(result),
  );
};
module.exports.system = 'outback';
