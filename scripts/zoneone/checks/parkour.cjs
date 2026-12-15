module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { player: p, ctx } = __z1,
      s = ctx.systems.get('parkour');
    const ticks = (n) => {
      for (let i = 0; i < n; i++) p.update(1 / 60);
    };
    __z1.setView(3.15, 0, 6.6, Math.PI / 2, 0);
    ticks(4);
    const first = s.onInteract();
    const maya = __z1.scene.getObjectByName('Maya');
    const withDog = ctx.systems.live('maya');
    let firstUp = false;
    for (let i = 0; i < 600 && ctx.state.parkour.move; i++) {
      ticks(1);
      if (
        withDog &&
        maya.position.y > ctx.O.y + 2.7 &&
        p.pos.y < ctx.O.y + 0.05
      )
        firstUp = true;
    }
    const together = !withDog || (firstUp && ctx.state.maya.roof);
    const h = p.pos.y - ctx.O.y;
    const second = s.onInteract();
    ticks(250);
    const returned =
      !withDog ||
      (!ctx.state.maya.roof && Math.abs(maya.position.y - ctx.O.y) < 0.03);
    const end = p.pos.y - ctx.O.y;
    __z1.setView(3.1, 0, 7.12, Math.PI, 0);
    ticks(4);
    p.keys.KeyW = p.keys.Space = true;
    ticks(1);
    const vault = ctx.state.parkour.move;
    p.keys.KeyW = p.keys.Space = false;
    ticks(60);
    __z1.setView(3.2, 0, 5.2, Math.PI / 2, 0);
    ticks(4);
    p.vel.x = -4;
    p.speed = 4;
    p.keys.KeyC = true;
    ticks(2);
    const slide = ctx.state.parkour.move;
    p.keys.KeyC = false;
    return { together, returned, first, h, second, end, vault, slide };
  });
  expect(
    result.together &&
      result.returned &&
      result.first &&
      result.second &&
      Math.abs(result.h - 2.75) < 0.03 &&
      Math.abs(result.end) < 0.03,
    'climb and return ' + JSON.stringify(result),
  );
  expect(
    result.vault === 'vault' && result.slide === 'slide',
    'vault and slide ' + JSON.stringify(result),
  );
};
module.exports.system = 'parkour';
