// Cross two aisles, then check the exit cannot target the market remotely.
module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { ctx, scene, player: p, camera } = __z1;
    const { point, coords } = await import('./js/features/route/path.js');
    const zip = ctx.systems.get('grapple'),
      route = ctx.systems.get('route');
    p.pos.copy(point(24));
    p.vel.set(0, 0, 0);
    p.mode = 'fp';
    p.grounded = true;
    let arc = false;
    function cross(pin) {
      camera.position.copy(p.pos);
      camera.position.y += 1.66;
      const aim = point(25.51, pin);
      aim.y += 3.72;
      camera.lookAt(aim);
      p.yaw = camera.rotation.clone().reorder('YXZ').y;
      zip.update(ctx, 0);
      if (!ctx.state.grapple.ready || !zip.onKey(ctx, { code: 'KeyR' }))
        return null;
      for (let i = 0; i < 24; i++) {
        p.update(0.05);
        zip.update(ctx, 0.05);
        route.update(ctx, 0.05, ctx.time + i * 0.05);
        if (
          !p.grounded &&
          scene.getObjectByName('Arc tether').visible &&
          p.pos.y > point(24).y + 0.55
        )
          arc = true;
      }
      return coords(p.pos);
    }
    const near = cross(11.57),
      far = cross(25.52);
    p.pos.copy(point(8));
    p.grounded = true;
    zip.update(ctx, 0);
    return {
      arc,
      near,
      far,
      enabled: p.enabled,
      exit: ctx.state.grapple.ready,
      paid: ctx.state.route.paid,
    };
  });
  expect(
    result.arc &&
      result.enabled &&
      !result.exit &&
      result.paid === 0 &&
      Math.abs(result.near?.lateral - 14) < 0.01 &&
      Math.abs(result.far?.lateral - 28) < 0.01 &&
      Math.abs(result.far.s - 24) < 0.01,
    'R crosses both rooftop market aisles and releases control without advancing tolls ' +
      JSON.stringify(result),
  );
};
module.exports.system = 'grapple';
