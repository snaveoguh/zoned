module.exports = async ({ page, expect }) => {
  const info = await page.evaluate(async () => {
    const { ctx, player: p, scene } = __z1;
    const { point } = await import('./js/features/route/path.js');
    const park = ctx.systems.get('greenway');
    const lazy = !scene.getObjectByName('Rain Gardens');
    p.pos.copy(point(1490));
    park.update(ctx, 0.04, 2);
    const g = scene.getObjectByName('Rain Gardens');
    const crowns = g.children.find((m) => m.material.uniforms?.sprays);
    park.update(ctx, 0.04, 3);
    const animated = crowns?.material.uniforms.time.value === 3;
    p.pos.copy(point(0));
    park.update(ctx, 0.04, 4);
    return {
      lazy,
      animated,
      hidden: !g.visible,
      trees: ctx.state.greenway.trees,
    };
  });
  expect(
    info.lazy && info.animated && info.hidden && info.trees > 100,
    'canopy, animated wind and distance culling ' + JSON.stringify(info),
  );
};
module.exports.system = 'greenway';
