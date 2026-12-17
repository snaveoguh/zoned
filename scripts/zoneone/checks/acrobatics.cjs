module.exports = async ({ page, expect }) => {
  const out = await page.evaluate(async () => {
    const { ctx, player: p } = __z1;
    const { point, coords } = await import('./js/features/route/path.js');
    const park = ctx.systems.get('parkour');
    const axis = point(1).sub(point(0));
    p.yaw = Math.atan2(-axis.x, -axis.z);
    p.pos.copy(point(46, 0));
    p.grounded = true;
    p.crouch = 0;
    p.keys.ShiftLeft = p.keys.KeyW = true;
    park.onKey(ctx, { code: 'KeyZ' });
    const move = ctx.state.parkour.move;
    let y = 0;
    for (let i = 0; i < 50; i++) {
      p.update(1 / 60);
      y = Math.max(y, p.pos.y - point(46).y);
    }
    p.keys.ShiftLeft = p.keys.KeyW = false;
    return {
      move,
      y,
      end: coords(p.pos).s,
      grounded: p.grounded,
      scale: ctx.state.parkour.timeScale,
    };
  });
  expect(
    out.move === 'handspring' &&
      out.y > 0.26 &&
      out.grounded &&
      out.scale === 1 &&
      Math.abs(out.end - 49.15) < 0.02,
    'market handspring lands under control ' + JSON.stringify(out),
  );
};
module.exports.system = 'parkour';
