module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point, coords, gates, length } =
      await import('./js/features/route/path.js');
    const sys = (id) => ctx.systems.get(id),
      driver = sys('driving'),
      route = sys('route'),
      guide = sys('journey');
    const key = (code) => driver.onKey(ctx, { code });
    function go(s, x = 0) {
      p.pos.copy(point(s, x));
      p.vel.set(0, 0, 0);
      p.grounded = true;
      route.update(ctx, 0.01, ctx.time);
    }
    go(24, 28);
    sys('motors').update(ctx, 0.01, ctx.time);
    key('KeyT');
    guide.onKey(ctx, { code: 'KeyM' });
    const panel = document.querySelector('#journey');
    if (
      !panel ||
      panel.hidden ||
      panel.querySelectorAll('section').length !== 5
    )
      return 'map';
    for (let i = 0; i < 5; i++) {
      key('KeyY');
      const d = ctx.state.driving;
      if (
        !d.highway ||
        d.exit.index !== i ||
        !scene.getObjectByName('Halo traffic')
      )
        return 'entry ' + i;
      driver.onInteract();
      driver.onInteract();
      if (d.armed) return 'cancel';
      driver.onInteract();
      p.keys.KeyW = p.keys.ShiftLeft = true;
      for (let j = 0; j < 450 && d.highway; j++) p.update(0.05);
      p.keys.KeyW = p.keys.ShiftLeft = false;
      const s = coords(p.pos).s;
      if (
        d.highway ||
        !p.vehicle ||
        Math.abs(s - (i === 4 ? length - 12 : gates[i] - 22)) > 0.02 ||
        d.speed !== 0
      )
        return 'arrival ' + i;
      key('KeyT');
      if (p.vehicle) return 'park';
      if (i === 4) break;
      for (const offset of [18, 4, 1]) {
        go(gates[i] - offset);
        if (!route.onInteract()) return 'interact ' + i + ' ' + offset;
      }
      if (ctx.state.route.paid !== i + 1) return 'gate ' + i;
      go(s);
      key('KeyT');
    }
    go(length - 0.5);
    if (!sys('lens-lobby').onInteract(ctx) || !ctx.state.lobby.inside)
      return 'lift';
    guide.update();
    if (panel.querySelectorAll('.open').length !== 4) return 'progress';
    guide.onKey(ctx, { code: 'KeyM' });
    return panel.hidden ? 'ok' : 'close';
  });
  expect(
    result === 'ok',
    'Same run from market to Lens via five highway exits · ' + result,
  );
};
module.exports.system = 'journey';
