module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { ctx } = __z1;
    const sky = ctx.systems.get('skykin');
    const {route, skykin} = ctx.state;
    const prev = route.s;
    try {
      route.s = 42;
      sky.update(ctx, .01);
      const lead = skykin.lead.clone();
      sky.update(ctx, .05);
      const family = ctx.scene.getObjectByName('Skykin · moon rays');
      return family.children.length === 6 && skykin.region === 'crossing'
        && lead.distanceTo(skykin.lead) > .01;
    } finally {
      route.s = prev;
      sky.update(ctx, 0);
    }
  });
  expect(result, 'moon rays glide over the crossing with three star trails');
};
module.exports.system = 'skykin';
