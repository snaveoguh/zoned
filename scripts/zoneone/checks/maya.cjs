module.exports = async ({ page, frames, expect, setView }) => {
  await page.waitForFunction(() => __z1.ctx.state.maya.ready, null, {
    timeout: 90000,
  });
  await setView(4.8, 0, 6.65, 0.35, -0.78);
  await page.keyboard.press('KeyK');
  await frames(11);
  expect(
    await page.evaluate(() => __z1.ctx.state.maya.pose === 'sit'),
    'Maya sits',
  );
  await page.evaluate(() =>
    __z1.ctx.events.on('maya:pet', () => {
      window.receivedPet = true;
    }),
  );
  await page.keyboard.press('KeyE');
  await frames(2);
  expect(
    await page.evaluate(
      () => window.receivedPet && __z1.ctx.state.maya.pose === 'sit',
    ),
    'E pets Maya without cancelling stay',
  );
  await page.keyboard.press('KeyK');
  expect(
    await page.evaluate(() => !__z1.ctx.state.maya.sit),
    'Maya follows again',
  );
};
module.exports.system = 'maya';
