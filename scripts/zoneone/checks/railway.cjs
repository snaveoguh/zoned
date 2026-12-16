module.exports = async ({ page, expect }) => {
  const outcome = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const rail = ctx.systems.get('railway'),
      port = ctx.systems.get('port');
    const { portPoint } = await import('./js/features/port/path.js');
    port.enter();
    p.pos.copy(portPoint(14, -8.7));
    p.grounded = true;
    const names = [];
    for (let i = 0; i < 4; i++) {
      rail.update(ctx, 0.01);
      if (port.prompt()) return "rail platform preempted";
      if (!rail.prompt() || !rail.onInteract(ctx) || p.enabled)
        return 'board ' + i;
      for (let j = 0; j < 125; j++) rail.update(ctx, 0.05);
      if (!p.enabled || ctx.state.railway.riding) return 'release';
      const town = ctx.state.railway.stop,
        w = ctx.state.wilds;
      if (i % 2 === 0) {
        if (!town || !w.inside || w.x !== town.x || w.z !== town.z)
          return 'town';
        names.push(town.name);
      } else if (
        town ||
        w.inside ||
        p.pos.distanceTo(portPoint(14, -8.7)) > 0.1
      )
        return 'quay';
    }
    return names[0] !== names[1];
  });
  expect(
    outcome === true,
    'railway serves different towns and returns on foot: ' + outcome,
  );
};
module.exports.system = 'railway';
