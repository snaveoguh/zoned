// Exercise both cameras and the real sink interaction on a fresh run.
module.exports = async ({ page, frames, expect, setView }) => {
  await page.waitForFunction(() => __z1.ctx.state.worker?.ready, null, {
    timeout: 90000,
  });
  await page.keyboard.press('KeyV');
  await frames(3);
  expect(
    await page.evaluate(() => {
      const m = __z1.scene.getObjectByName('Worker');
      return (
        __z1.player.mode === 'tp' &&
        m.getObjectByName('Face').visible &&
        m.getObjectByName('Hands').isSkinnedMesh &&
        !__z1.player.body.g.visible
      );
    }),
    'A skinned body replaces the mannequin in third person',
  );
  await page.keyboard.press('KeyV');
  await setView(1.05, 0, 1.65, 1.57, -0.5);
  await frames(4);
  await page.keyboard.press('KeyE');
  await frames(16);
  expect(
    await page.evaluate(() => {
      const m = __z1.scene.getObjectByName('Worker');
      return (
        __z1.ctx.state.worker.action === 'drink' &&
        !m.getObjectByName('Face').visible &&
        m.getObjectByName('LElbow').rotation.x < -0.45
      );
    }),
    'The sink reaches the bodycam hand animation',
  );
};
module.exports.system = 'player';
