module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(async () => {
    const { player: p, ctx } = __z1;
    const { point, coords, streetY } =
      await import('./js/features/route/path.js');
    const { drive } = await import('./js/features/bicycle/drive.js');
    const axis = point(1).sub(point(0));
    const runs = [];
    for (const x of [0, 29.32, 28]) {
      p.pos.copy(point(24, x));
      p.vel.set(0, 0, 0);
      p.grounded = true;
      p.yaw = Math.atan2(-axis.x, -axis.z);
      p.keys.KeyW = true;
      const bike = x === 28 ? drive(ctx) : null;
      if (bike && !bike.mount()) return 'mount';
      let peak = 0;
      for (let i = 0; i < 900 && coords(p.pos).s < 45; i++) {
        p.update(0.025);
        ctx.systems.get('route').update(ctx, 0.025, i * 0.025);
        peak = Math.max(peak, p.pos.y - 62.75);
        if (!p.grounded || Math.abs(streetY(p.pos) - p.pos.y) > 0.02)
          return 'contact ' + x + ' ' + JSON.stringify(coords(p.pos));
      }
      p.keys.KeyW = false;
      runs.push(peak > 1.4 && coords(p.pos).s >= 45 && p.pos.y < 62.77);
      bike?.dismount();
    }
    return runs;
  });
  expect(
    Array.isArray(result) && result.every(Boolean),
    'Walk a hill, climb and descend stairs, ride the ramp ' +
      JSON.stringify(result),
  );
};
module.exports.system = 'route';
