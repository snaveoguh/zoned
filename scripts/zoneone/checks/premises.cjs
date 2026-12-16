module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { interactSystems: use, promptSystems: label } =
      await import('./js/systems.js');
    const { locate } = await import('./js/features/catalog/locations.js');
    const sys = ctx.systems.get('wilds'),
      w = ctx.state.wilds;
    const { x, z, plot, rear } = locate(0);
    if (!w.inside) sys.arriveByRail({ x, z });
    const old = p.col;
    p.pos
      .copy(w.base)
      .add({
        x: plot.x,
        y: 0,
        z: plot.z + (rear ? 1 : -1) * (plot.d / 2 + 1.3),
      });
    p.grounded = true;
    sys.update(ctx, 0.02, 1);
    const outside = p.pos.clone();
    if (!label(ctx)?.startsWith('ENTER ·') || !use(ctx) || !w.interior)
      return 'entry ' + label(ctx);
    sys.update(ctx, 0.02, 2);
    const inside = p.pos.clone();
    p.update(0.04);
    if (!p.grounded || p.pos.y !== inside.y) return 'floor';
    const before = ctx.state.money;
    for (const [x, z] of [
      [-2.8, 0],
      [3, 0],
      [0, -2.1],
      [3, 0],
      [-2.8, 0],
    ]) {
      p.pos.set(inside.x + x, inside.y, inside.z - 2.6 + z);
      if (!label(ctx) || !use(ctx)) return 'station';
    }
    if (ctx.state.money !== before + 7) return 'pay';
    p.pos.copy(inside);
    use(ctx);
    sys.update(ctx, 0.02, 3);
    if (
      w.interior ||
      p.col !== old ||
      p.pos.distanceTo(outside) > 0.01 ||
      p._ground(p.pos, 3) !== 3
    )
      return 'return';
    sys.onKey(ctx, { code: 'KeyL' });
    return true;
  });
  expect(
    result === true,
    'Fold workshop entry, commission and return ' + result,
  );
};
module.exports.system = 'premises';
