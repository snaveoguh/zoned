module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point } = await import('./js/features/route/path.js');
    const sys = ctx.systems.get('motors');
    const saved = p.pos.clone();
    try {
      p.pos.copy(point(24, 27));
      sys.update(ctx, 0.025, ctx.time);
      const count = ctx.state.motors.probes;
      sys.update(ctx, 0.025, ctx.time);
      const car = scene.getObjectByName('Courier 24');
      const model = sys.createCar(0);
      sys.parked(0, false);
      const detached =
        !car.visible &&
        model.visible &&
        model !== car &&
        model.material !== car.material &&
        model.geometry === car.geometry;
      sys.parked(0, true);
      return {
        restored: detached && sys.vehicle(0) === car && car.visible,
        parked: ctx.state.motors.parked,
        cached: count > 0 && ctx.state.motors.probes === count,
        reflects: !!car?.material.uniforms.market.value.isCubeTexture,
        heading: car?.position.distanceTo(point(24, 30.87)) < 0.001,
      };
    } finally {
      p.pos.copy(saved);
      sys.update(ctx, 0.025, ctx.time);
    }
  });
  expect(
    result.restored &&
      result.parked === 3 &&
      result.cached &&
      result.reflects &&
      result.heading,
    'parked courier and cached market probe ' + JSON.stringify(result),
  );
};
module.exports.system = 'motors';
