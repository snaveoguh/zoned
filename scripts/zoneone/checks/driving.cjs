module.exports = async ({ page, expect }) => {
  const r = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point, coords } = await import('./js/features/route/path.js');
    const motor = ctx.systems.get('motors'),
      driver = ctx.systems.get('driving');
    p.pos.copy(point(24, 28.5));
    p.grounded = true;
    p.mode = 'tp';
    motor.update(ctx, 0.02, 1);
    driver.onKey(ctx, { code: 'KeyT' });
    ctx.systems.get('bicycle').onKey(ctx, {code:'KeyB'});
    const started =
      ctx.state.driving.active && !p.bicycle &&
      scene.getObjectByName('Courier drive')?.visible;
    const wheels = scene.getObjectByName('Courier drive').material.uniforms.travel.value;
    let bounded = true;
    function tick() {
      p.update(1 / 60);
      bounded &&= wheels.toArray().every((value) => Math.abs(value) <= 0.105);
    }
    p.keys.KeyW = true;
    for (let i = 0; i < 90; i++) tick();
    const travelled = coords(p.pos).lateral;
    p.keys.KeyW = false;
    p.keys.Space = true;
    for (let i = 0; i < 90; i++) tick();
    p.keys.Space = false;
    driver.onKey(ctx, { code: 'KeyT' });
    const out = !p.vehicle && !ctx.state.driving.active;
    driver.onKey(ctx, { code: 'KeyT' });
    return { started, travelled, bounded, out, reentered: ctx.state.driving.active };
  });
  expect(
    r.started && r.bounded && r.travelled < 22 && r.out && r.reentered,
    'Drive out of the market, brake, leave and return ' + JSON.stringify(r),
  );
};
module.exports.system = 'driving';
