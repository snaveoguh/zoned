module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const route = ctx.systems.get('route'),
      lobby = ctx.systems.get('lens-lobby');
    const { point, length, gates } =
      await import('./js/features/route/path.js');
    const { CITY_CENTRE } = await import('./js/exterior.js');
    const go = (s) => {
      p.pos.copy(point(s));
      p.vel.set(0, 0, 0);
      p.grounded = true;
      route.update(ctx, 0.05, ctx.time);
    };
    for (const gate of gates) {
      for (const offset of [18, 4, 1]) {
        go(gate - offset);
        route.onInteract(ctx);
      }
    }
    go(length - 0.5);
    if (!lobby.onInteract(ctx) || !ctx.state.lobby.inside) return 'entry';
    route.update(ctx, 0.05, ctx.time);
    const info = ctx.state.lobby;
    const at = (x, z) => {
      p.pos.x = CITY_CENTRE.x + x;
      p.pos.z = CITY_CENTRE.z + z;
    };
    const tick = () => lobby.update(ctx, 0.05, ctx.time);
    if (p.pos.y !== 76 || info.stage !== 'office') return 'office';
    at(-4.8, 5.6);
    p.crouch = 1;
    tick();
    if (!info.hidden) return 'hide';
    p.crouch = 0;
    at(0, 0);
    tick();
    if (!info.pursuit) return 'pursuit';
    at(0, 10.7);
    ctx.state.money = 2;
    if (!lobby.onInteract(ctx) || !info.paid || ctx.state.money !== 0)
      return 'gate';
    at(0, -14);
    if (!lobby.onInteract(ctx) || info.stage !== 'climb') return 'window';
    for (let i = 0; i < 440 && info.stage === 'climb'; i++) {
      p.keys.KeyW = true;
      p.keys.KeyA = info.direction === 'A';
      p.keys.KeyD = info.direction === 'D';
      if (info.blocked) lobby.onKey(ctx, { code: 'KeyX' });
      tick();
    }
    p.keys.KeyW = p.keys.KeyA = p.keys.KeyD = false;
    if (info.stage !== 'roof' || p.pos.y !== 220 || !p.enabled) return 'climb';
    at(0, -2.2);
    if (!lobby.onInteract(ctx) || !info.complete) return 'archive';
    at(0, -14);
    if (!lobby.onInteract(ctx) || info.stage !== 'office') return 'down';
    at(0, 15);
    if (
      !lobby.onInteract(ctx) ||
      ctx.state.lobby.inside ||
      !ctx.state.lobby.complete ||
      p.pos.distanceTo(point(length - 2.4)) > 0.01
    )
      return 'return';
    return 'ok';
  });
  expect(
    result === 'ok',
    'Hide, pay, climb, read the record and return · ' + result,
  );
};
module.exports.system = 'lens-lobby';
