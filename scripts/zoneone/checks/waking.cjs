module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { ctx, player: p } = __z1;
    const s = ctx.systems.get('waking');
    const original = p.speed;
    p.speed = 1.6;
    for (let i = 0; i < 12; i++) s.update(ctx, 0.05);
    p.speed = original;
    return document.querySelector('#waking-lids').hidden && p.mode === 'fp';
  });
  expect(
    result,
    'wake=0 keeps the view clear and leaves camera selection to the player',
  );
};
module.exports.system = 'waking';
