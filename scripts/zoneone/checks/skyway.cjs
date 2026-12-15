module.exports = async ({ page, expect }) => {
  const out = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point } = await import('./js/features/route/path.js');
    const driver = ctx.systems.get('driving');
    const key = (code) => driver.onKey(ctx, { code });
    p.pos.copy(point(24, 28.5));
    p.grounded = true;
    p.mode = 'tp';
    ctx.systems.get('motors').update(ctx, 0.02, 1);
    key('KeyT');
    const town = p.pos.clone();
    key('KeyY');
    p.keys.KeyW = p.keys.ShiftLeft = true;
    for (let i = 0; i < 140; i++) p.update(0.05);
    const trip = ctx.state.driving;
    const result = {
      fast: trip.speed > 70,
      high: p.pos.y > 155,
      road: scene.getObjectByName('Halo expressway')?.visible,
      glass: scene.getObjectsByProperty('name', 'Vesper · winter gardens')
        .length,
    };
    ctx.systems.get('route').update(ctx, 0.05, ctx.time);
    ctx.systems.get('motors').update(ctx, 0.05, ctx.time);
    key('KeyT');
    result.guard = trip.highway && trip.active;
    p.keys.KeyW = p.keys.ShiftLeft = false;
    key('KeyY');
    result.home =
      !trip.highway && p.pos.distanceTo(town) < 0.001 && trip.speed === 0;
    key('KeyT');
    return result;
  });
  expect(
    out.fast && out.high && out.road && out.glass >= 2 && out.guard && out.home,
    'drive the Halo and return safely ' + JSON.stringify(out),
  );
};
module.exports.system = 'driving';
