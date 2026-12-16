module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1,
      sys = ctx.systems.get('wilds');
    const { point } = await import('./js/features/route/path.js');
    p.pos.copy(point(24, -28));
    p.grounded = true;
    sys.update(ctx, 0.02, 0);
    if (!sys.onInteract(ctx)) return 'entrance';
    const w = ctx.state.wilds;
    sys.update(ctx, 0.02, 1);
    if (!w.inside || w.loaded !== 81 || p._ground(p.pos, 3) !== 3)
      return 'stream';
    p.pos.x += 432;
    p.pos.z -= 792;
    sys.update(ctx, 0.02, 2);
    if (w.x !== 12 || w.z !== -26 || w.loaded !== 81)
      return [w.x, w.z, w.loaded];
    p.pos.x -= 432;
    p.pos.z += 792;
    sys.update(ctx, 0.02, 3);
    if (w.x !== 0 || w.z !== -4) return 'return';
    sys.onKey(ctx, { code: 'KeyL' });
    return (
      !w.inside &&
      !ctx.state.port.inside &&
      p.pos.distanceTo(point(24, -28)) < 0.01
    );
  });
  expect(
    result === true,
    'Two-axis district travel, rebase and return ' + JSON.stringify(result),
  );
};
module.exports.system = 'wilds';
