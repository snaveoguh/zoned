module.exports = async ({ page, frames, expect, setView }) => {
  await page.waitForFunction(() => __z1.ctx.state.robodog.ready, null, { timeout: 60000 });
  await setView(2.6, 2.75, 8.32, 0.72, -0.5);
  const read = () =>
    page.evaluate(() => {
      const { scene, systems } = __z1.ctx,
        p = systems.get('robodog').threat.perceivers[0];
      const body = scene.getObjectByName('Keel');
      const scanner = body.getObjectByName('Scanner');
      return {
        x: p.pos.x,
        y: p.pos.y,
        z: p.pos.z,
        dir: p.dir.x,
        height: scanner.matrixWorld.elements[13] - body.parent.position.y,
        lit: scanner.children.some((o) => o.isInstancedMesh && o.material.color.r > 1),
        shadow: body.castShadow && body.receiveShadow,
        active: p.on,
      };
    });
  const a = await read();
  await frames(5);
  const b = await read();
  expect(a.height > 1.35 && a.lit, 'the enlarged shoulder mount carries an illuminated visor');
  expect(a.shadow && a.active && a.y > 62.75, 'the sentry is on the roof with shadows and an active perceiver');
  expect(Math.hypot(a.x - b.x, a.z - b.z) > 0.001 && a.dir !== b.dir, 'the patrol and scanner move with the rig');
};
module.exports.system = 'robodog';
