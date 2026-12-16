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
      window.receivedPet = (window.receivedPet || 0) + 1;
    }),
  );
  expect(await page.evaluate(() =>
    document.getElementById('ptext').textContent !== 'PET MAYA'
  ), 'No persistent pet prompt');
  await page.keyboard.press('KeyE');
  expect(await page.evaluate(() => !window.receivedPet), 'E stays free');
  await page.keyboard.press('Digit1');
  await frames(2);
  expect(
    await page.evaluate(
      () => window.receivedPet === 1 && __z1.ctx.state.maya.pose === 'sit',
    ),
    '1 pets Maya without cancelling stay',
  );
  expect(await page.evaluate(() => {
    const { ctx } = __z1;
    const maya = ctx.systems.get('maya');
    maya.onKey(ctx, {code:'Digit1', repeat:true});
    maya.onKey(ctx, {code:'Pad13'});
    return window.receivedPet === 2;
  }), 'Held keys do not repeat and D-pad down pets Maya');
  await page.keyboard.press('KeyK');
  expect(
    await page.evaluate(() => !__z1.ctx.state.maya.sit),
    'Maya follows again',
  );
};
module.exports.system = 'maya';
