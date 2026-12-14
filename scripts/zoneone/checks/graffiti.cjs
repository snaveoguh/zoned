// The murals occupy the original four decal planes on layer zero.
module.exports = async ({page,expect}) => {
  const loaded = () => __z1.ctx.level.decals.slice(0,4).every(({material,receiveShadow}) =>
    receiveShadow && material.transparent && material.map.image?.width===1536 && material.map.image.height===768);
  expect(await page.waitForFunction(loaded,null,{timeout:20000}).then(()=>true,()=>false),
    'all four wall paintings decode at the authored resolution');
};
