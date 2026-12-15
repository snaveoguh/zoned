module.exports = async ({page, expect}) => {
  const result = await page.evaluate(async () => {
    const {ctx, player:p, camera} = __z1;
    const shot = ctx.systems.get('outlook');
    const { point } = await import('./js/features/route/path.js');
    p.pos.copy(point(10));
    p.grounded = true;
    p.speed = p.pitch = 0;
    p.placeCamera(0.02);
    const height = camera.position.y;
    shot.onKey(ctx, {code:'KeyO'});
    shot.update(ctx,3.5);
    const rise = camera.position.y - height;
    p.yaw += 0.1;
    p.placeCamera(0.02);
    shot.update(ctx,0.01);
    return [rise,ctx.state.outlook.active, camera.position.y - height];
  });
  expect(result[0] > 2 && !result[1] && Math.abs(result[2]) < .05, 'Rise over the crossing and yield to mouse look ' + JSON.stringify(result));
};
module.exports.system = 'outlook';
