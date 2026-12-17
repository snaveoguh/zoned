module.exports = async ({ page, expect }) => {
  const r = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { point } = await import('./js/features/route/path.js');
    const { portPoint, portCoords } =
      await import('./js/features/port/path.js');
    const port = ctx.systems.get('port'),
      parkour = ctx.systems.get('parkour');
    const bay = point(24, 26);
    p.pos.copy(bay);
    p.grounded = true;
    const enter =
      port.onInteract(ctx) &&
      ctx.state.port.inside &&
      p.pos.distanceTo(portPoint(0)) < 0.01;
    p.pos.copy(portPoint(8, 9));
    port.update(ctx, 0.02, ctx.time);
    const stall =
      Math.abs(portCoords(p.pos).lateral - 7.7) < 0.001 &&
      p._ground(p.pos, 3) === 3;
    p.pos.copy(portPoint(20, -11)).setY(1);
    p.grounded = false;
    parkour.update(ctx, 0.02, ctx.time);
    p.update(0.02);
    const swim =
      p.swimming &&
      portCoords(p.pos).lateral > -12 &&
      port.onInteract(ctx) &&
      !p.swimming &&
      p.grounded;
    p.pos.copy(portPoint(0));
    const leave =
      port.onInteract(ctx) &&
      !ctx.state.port.inside &&
      !p.portGround &&
      p.pos.distanceTo(bay) < 0.01;
    return { enter, stall, swim, leave };
  });
  expect(
    Object.values(r).every(Boolean),
    'quay transfer, market collision, swimming and return ' + JSON.stringify(r),
  );
};
module.exports.system = 'port';
