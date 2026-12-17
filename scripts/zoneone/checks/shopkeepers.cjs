module.exports = async ({ page, expect }) => {
  await page.evaluate(async () => {
    const { ctx, player } = __z1;
    const { shopCentres, point } = await import('./js/features/route/path.js');
    player.pos.copy(point(shopCentres[0], -6.9));
    player.grounded = true;
    player.vel.set(0, 0, 0);
    ctx.systems.get('route').update(ctx, 0.02, ctx.time);
  });
  await page.waitForFunction(
    () =>
      __z1.scene
        .getObjectByName('Silt Kitchen')
        ?.children.some((o) => o.isSkinnedMesh),
    null,
    { timeout: 60000 },
  );
  const result = await page.evaluate(async () => {
    const { ctx, scene } = __z1;
    const actor = scene
      .getObjectByName('Silt Kitchen')
      .children.find((o) => o.isSkinnedMesh);
    const { character } = await import('./js/features/catalog/people.js');
    const route = ctx.systems.get('route');
    return (
      actor.visible &&
      actor.name.includes(character(actor.userData.characterId).name) &&
      actor.castShadow &&
      actor.receiveShadow &&
      !!actor.skeleton.getBoneByName('RWrist') &&
      route.prompt(ctx)?.includes('ASK ABOUT WORK')
    );
  });
  expect(result, 'Silt Kitchen has a named, rigged worker at the job counter');
};
module.exports.system = 'route';
