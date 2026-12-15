module.exports = async ({ page, expect, frames }) => {
  const read = () => page.evaluate(() => {
    const { scene, ctx } = __z1;
    const train = scene.getObjectByName('canal local');
    const clouds = scene.getObjectByName('storm ceiling');
    return {
      ready: ctx.state.city.ready,
      blocks: scene.getObjectByName('tenements').count,
      cars: train.count,
      time: train.material.uniforms.clock.value,
      shared: train.material.uniforms.clock === clouds.material.uniforms.clock,
      stacks: scene.getObjectByName('exhaust').count,
    };
  });
  const a = await read();
  expect(a.ready && a.blocks > 300, 'estate rendered');
  await frames(2);
  expect(a.shared && a.cars > 100 && a.stacks === 6 && (await read()).time > a.time,
    'the canal train and condenser exhaust animate with city time');
};
