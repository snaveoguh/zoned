// Enter from Salt Quay via the existing Fold gate. Test against the actual
// floating origin after stepping across both parcel boundaries.
module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { bays, names } = await import('./js/features/night/shops.js');
    const { portPoint } = await import('./js/features/port/path.js');
    const wilds = ctx.systems.get('wilds');
    ctx.systems.get('port').enter();
    p.pos.copy(portPoint(32, 5));
    p.grounded = true;
    wilds.update(ctx, 0.02, 1);
    if (!wilds.onInteract()) return 'ring';
    wilds.update(ctx, 0.02, 2);
    const w = ctx.state.wilds;
    if (w.name !== 'Night Swim' || !ctx.post.quay || ctx.post.nightStock !== 1)
      return 'arrival';
    const origin = w.base.clone(),
      visited = new Set();
    for (const [i, bay] of bays.entries()) {
      p.pos.copy(origin).add({ x: bay.x, y: 0, z: 4.95 * bay.side });
      wilds.update(ctx, 0.02, 3);
      const entry = w.door();
      if (entry?.spec.name !== names[i]) return 'wrong door ' + i;
      visited.add(entry.key);
    }
    p.pos.copy(origin).add({ x: 54, y: 0, z: -36 });
    wilds.update(ctx, 0.02, 3.5);
    if (ctx.post.nightStock !== 1 || ctx.post.quay) return 'return road grade';
    const { keySystems } = await import('./js/systems.js');
    const toggle = () => keySystems(ctx, { code: 'KeyT', repeat: false });
    const ride = ctx.state.quayRide;
    p.pos.copy(origin).add({ x: 10, y: 0, z: 4.3 });
    wilds.update(ctx, 0.02, 4);
    if (!toggle() || !p.vehicle?.night || ride.driver !== ride.fleet[0])
      return 'enter driver seat';
    const other = ride.fleet[4].x;
    p.keys.KeyW = true;
    for (let i = 0; i < 30; i++) {
      p.update(0.033);
      ride.step(0.033);
    }
    p.keys.KeyW = false;
    if (ride.driver.x <= 12 || ride.fleet[4].x === other) return 'motion';
    toggle();
    if (!p.vehicle) return 'unsafe exit';
    p.keys.Space = true;
    for (let i = 0; i < 48; i++) p.update(0.033);
    p.keys.Space = false;
    toggle();
    if (p.vehicle || !p.grounded || p.pos.y !== 3) return 'exit';
    wilds.onKey(ctx, { code: 'KeyL' });
    return (
      visited.size === 26 &&
      !w.inside &&
      ctx.state.port.inside &&
      !ctx.post.quay &&
      !ctx.post.nightStock
    );
  });
  expect(
    result === true,
    'Salt Quay to Night Swim, 26 shops and return ' + result,
  );
};
module.exports.system = 'wilds';
