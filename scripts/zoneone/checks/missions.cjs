module.exports = async ({ page, expect }) => {
  const r = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { point, length } = await import('./js/features/route/path.js');
    const sys = ctx.systems.get('missions');
    const go = (s, z) => {
      p.pos.copy(point(s));
      ctx.state.zone = z;
      sys.update();
      return [
        document.getElementById('loc').textContent,
        ctx.state.missions.objective,
      ];
    };
    return [go(35, 5), go(length - 2, 1), go(100, 5)];
  });
  expect(
    r[0][0].includes('SILT') &&
      r[1][0].includes('ZONE 1') &&
      /entrance/i.test(r[1][1]) &&
      r[2][0].includes('ZONE 5') &&
      !r.flat().join().includes('flat'),
    'location and objective match the return trip ' + JSON.stringify(r),
  );
};
module.exports.system = 'missions';
