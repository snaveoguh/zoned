module.exports = async ({ page, expect }) => {
  const ok = await page.evaluate(() => {
    const { scene, ctx } = __z1;
    const m = scene.getObjectByName('Canyon · LED artwork');
    return (
      m?.isInstancedMesh &&
      m.count >= 5 &&
      m.count === ctx.state.billboards.faces &&
      m.material.uniforms.art.value.image.width === 2048 &&
      m.layers.isEnabled(ctx.layers.EXTERIOR)
    );
  });
  expect(ok, 'Fictional LED artwork uses a shared exterior atlas');
};
module.exports.system = 'billboards';
