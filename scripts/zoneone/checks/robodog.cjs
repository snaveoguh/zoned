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
  const down = await page.evaluate(() => {
    const { ctx } = __z1;
    const rook = ctx.systems.get('robodog');
    const body = ctx.scene.getObjectByName('Keel');
    const start = body.position.y;
    ctx.player.pos.copy(body.parent.position).add(body.position);
    ctx.player.pos.y = body.parent.position.y;
    ctx.player.pos.z += 1.3;
    ctx.player.yaw = 0;
    ctx.state.awake = true;
    const state = ctx.state.robodog;
    for (let beat = 1; beat <= 3; beat++) {
      if (!state.strike(beat, 'left')) return false;
      for (let i = 0; i < 20; i++) rook.update(ctx, .02, ctx.time + .02 * i);
    }
    for (let i = 0; i < 50; i++) rook.update(ctx, .02, ctx.time + .02 * i);
    const plates = ctx.scene.getObjectByName('Rook · mantle');
    return state.alert === 'offline' && body.position.y < start - .5 &&
      !rook.threat.perceivers[0].on && plates.count === 6 &&
      plates.instanceMatrix.array[13] < .1;
  });
  expect(down, 'third contact folds the chassis and the six plates fall clear');
};
module.exports.system = 'robodog';
