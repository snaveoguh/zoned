module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const wilds = ctx.systems.get('wilds'),
      rebels = ctx.systems.get('rebels');
    if (!wilds) return 'ok';
    const { stops } = await import('./js/features/towns/stops.js');
    wilds.arriveByRail(stops[0]);
    const base = ctx.state.wilds.base.clone();
    const start = ctx.state.money;
    const at = (x, z) => {
      p.pos.copy(base);
      p.pos.x += x;
      p.pos.z += z;
      p.grounded = true;
      rebels.update(ctx, 0.05, ctx.time);
    };
    at(24, 20);
    for (let i = 0; i < 200 && !rebels.prompt(); i++) {
      await new Promise((r) => setTimeout(r, 50));
      at(24, 20);
    }
    if (!rebels.onInteract(ctx)) return 'recruit';
    at(30, 7);
    if (rebels.prompt()) return 'crew did not move';
    for (let i = 0; i < 165; i++) at(30, 7);
    if (!rebels.onInteract(ctx)) return 'valve';
    for (let i = 0; i < 165; i++) at(23, 5);
    if (!rebels.onInteract(ctx) || rebels.onInteract(ctx)) return 'flush';
    return ctx.state.money === start + 11 && ctx.state.rebels.member
      ? 'ok'
      : 'pay';
  });
  expect(result === 'ok', 'Low Tide field mission · ' + result);
};
module.exports.system = 'rebels';
