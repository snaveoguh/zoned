// thirst: the sink shows [E] DRINK, E drinks, the bar fills, the prompt goes, the objective moves on.
// (The worked example of a check file: one per feature, run by ../smoke.cjs on a fresh game.)
module.exports = async ({ page, frames, seconds, setView, expect }) => {
  const prompt = () => page.evaluate(() => document.getElementById('prompt').style.opacity + ' ' + document.getElementById('ptext').textContent);
  const thirst = () => page.evaluate(() => window.__z1.ctx.state.thirst);
  // the objective line is the `missions` feature's once it is live: thirst only stands in for it until then
  const standIn = !(await page.evaluate(() => window.__z1.ctx.systems.live('missions')));

  expect((await thirst()) === 0.2, 'you start thirsty (state.thirst 0.2)');
  expect((await page.evaluate(() => document.getElementById('thirstbar').style.width)) === '20%', 'the bar starts at 20%');
  if (standIn) expect(/You need water/.test(await page.evaluate(() => document.getElementById('obj').textContent)) ||
    (await page.waitForFunction(() => /You need water/.test(document.getElementById('obj').textContent), null, { timeout: 20000 }).then(() => true, () => false)),
    'waking up sets the first objective');

  await setView(1.05, 0, 1.65, 1.57, -0.5); await frames(4);          // at the sink, looking down into it
  expect((await prompt()) === '1 DRINK', 'the sink shows [E] DRINK');
  await setView(1.05, 0, 1.65, -1.57, -0.5); await frames(4);         // back turned
  expect((await prompt()).startsWith('0'), 'no prompt with your back to it');

  await setView(1.05, 0, 1.65, 1.57, -0.5); await frames(4);
  await page.keyboard.press('KeyE'); await frames(2);
  expect((await page.evaluate(() => document.getElementById('toast').textContent)) === 'IT TASTES OF PIPES AND PENNIES', 'E drinks (toast)');
  expect((await prompt()).startsWith('0'), 'the prompt goes once you drank');
  await seconds(3);                                                   // a drink takes 2.6 s
  expect((await thirst()) === 1, 'drinking fills state.thirst to 1');
  expect((await page.evaluate(() => document.getElementById('thirstbar').style.width)) === '100%', 'the bar shows 100%');
  await seconds(3);
  expect((await page.evaluate(() => window.__z1.post.final.u.thirst.value)) === 0, 'the grey edges clear');
  if (!standIn) return;
  await page.waitForFunction(() => /Look around/.test(document.getElementById('obj').textContent), null, { timeout: 60000 }).catch(() => {});
  expect(/Look around/.test(await page.evaluate(() => document.getElementById('obj').textContent)), 'the objective moves on');
};
module.exports.system = 'thirst';
