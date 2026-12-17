module.exports = async ({ page, expect }) => {
  await page.waitForFunction(() => __z1.ctx.state.worker.ready, null, {
    timeout: 90000,
  });
  const result = await page.evaluate(() => {
    const worker = __z1.scene.getObjectByName('Worker');
    const face = worker.getObjectByName('Face');
    const { position, skinIndex } = face.geometry.attributes;
    let visor = 0;
    for (let i = 0; i < position.count; i++) {
      if (
        position.getZ(i) < -0.167 &&
        position.getY(i) > 1.68 &&
        face.skeleton.bones[skinIndex.getX(i)].name === 'Skull'
      )
        visor++;
    }
    const arms = worker.getObjectByName('Hands');
    const a = arms.geometry.attributes;
    const elbow = new Set();
    for (let i = 0; i < a.position.count; i++) {
      const name = arms.skeleton.bones[a.skinIndex.getX(i)].name;
      if (name.endsWith('Elbow') && a.position.getY(i) > 1) elbow.add(name);
    }
    return { visor, arms: elbow.size, poses: arms.morphTargetInfluences?.length };
  });
  expect(
    result.visor > 18 && result.arms === 2 && result.poses === 2,
    'Backwards cap and taped hands follow the rig with two hand morphs ' + JSON.stringify(result),
  );
};
module.exports.system = 'player';
