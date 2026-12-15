module.exports = async ({ page, expect, frames }) => {
  const read = () =>
    page.evaluate(() => {
      const { state, scene, player } = __z1.ctx;
      return {
        sent: state.pulse.sent,
        tags: state.pulse.tags,
        health: state.fight.health,
        mode: player.mode,
        dial: scene.getObjectByName('Pulse dial').visible,
      };
    });
  const before = await read();
  await page.keyboard.press('KeyX');
  await frames(2);
  const after = await read();
  expect(
    after.sent === before.sent + 1 && after.dial === (before.mode === 'fp'),
    'X sends a pulse and the dial is visible in bodycam view',
  );
  expect(
    after.health === before.health && after.tags === before.tags,
    'a pulse in the flat leaves health and bystanders alone',
  );
};
module.exports.system = 'pulse';
