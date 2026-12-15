// Use the live motor and end card, stepping without a draw on each tick.
module.exports = async ({ page, expect }) => {
  const out = await page.evaluate(() => {
    const { player: p, ctx } = __z1;
    const parkour = ctx.systems.get('parkour');
    const run = ctx.systems.get('run');
    __z1.setView(1.1, 2.75, 4, Math.PI / 2, 0);
    const step = () => {
      p.update(1 / 60);
      parkour.update(ctx, 1 / 60, ctx.time);
      run.update(ctx, 1 / 60, ctx.time);
    };
    for (let i = 0; i < 8; i++) step();
    p.keys.KeyW = p.keys.Space = true;
    let descending = false;
    for (let i = 0; i < 420; i++) {
      step();
      if (p.pos.y < 45 && p.pos.y > 30 && !ctx.run.over) descending = true;
    }
    const impact = p.pos.y,
      ended = ctx.run.over && ctx.run.last?.cause === 'fall';
    const card = document.querySelector('#run-card');
    const visible = card.classList.contains('on');
    p.keys.KeyW = p.keys.Space = false;
    card.querySelector('button').click();
    return {
      descending,
      impact,
      ended,
      visible,
      fresh:
        ctx.run.active &&
        p.pos.y >= ctx.O.y - 0.01 &&
        !card.classList.contains('on'),
    };
  });
  expect(
    out.descending &&
      out.ended &&
      out.visible &&
      Math.abs(out.impact - 1.4) < 0.01 &&
      out.fresh,
    'outward jump, water impact and fresh run ' + JSON.stringify(out),
  );
};
module.exports.system = 'parkour';
