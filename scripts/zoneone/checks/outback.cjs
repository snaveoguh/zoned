module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { ctx, player: p } = __z1;
    const area = ctx.systems.get('outback');
    const { state } = ctx;
    const start = state.outback?.active && p.pos.y >= ctx.O.y - 0.05;
    p.pos.set(0.8, 62.75, 7);
    p.vel.set(0, 0, 0);
    p.yaw = Math.PI / 2;
    p.grounded = true;
    p.keys.KeyW = true;
    for (let i = 0; i < 90; i++) p.update(1 / 60);
    p.keys.KeyW = false;
    const drop = [p.pos.x, p.pos.y, p.grounded];
    const visit = (x, z) => {
      p.pos.set(x, 59.96, z);
      p.vel.set(0, 0, 0);
      p.grounded = true;
      area.update(ctx, 0.016, 3);
      return area.prompt(ctx);
    };
    const open = [-65, 5, 75].every((x) => {
      visit(x, -100);
      return Math.abs(p._ground(p.pos, 60) - 59.96) < 0.001;
    });
    const board = ctx.systems.get('bicycle');
    visit(5, -15);
    p.yaw = 0;
    const mount = () => board.onKey(ctx, { code: 'KeyB' });
    const tick = () => {
      p.update(1 / 60);
      board.update(ctx, 1 / 60, 3);
    };
    mount();
    p.keys.KeyW = true;
    for (let i = 0; i < 75; i++) tick();
    const rode = !!(
      state.bicycle.riding &&
      p.pos.z < -15.1 &&
      ctx.scene.getObjectByName('Undertow')
    );
    p.keys.KeyW = false;
    mount();
    for (let i = 0; i < 44; i++) tick();
    const stowed = !p.bicycle;
    const park = ctx.systems.get('parkour');
    const hut = state.outback.huts.find((h) => h.x === -3 && h.z === -17);
    const enter = visit(hut.x, hut.z + hut.d / 2 + 0.75);
    const initial = state.respect.value;
    let room = false;
    if (enter?.includes('ENTER') && area.onInteract(ctx)) {
      const doorway = p.pos.clone();
      p.pos.x = -1.5;
      p.pos.z = -32;
      area.onInteract(ctx);
      p.pos.copy(doorway);
      area.onInteract(ctx);
      room = !state.outback.interior && state.respect.value === initial - 5;
    }
    visit(hut.x + hut.w / 2 + 2.25, hut.z + 1.35);
    p.yaw = Math.PI / 2;
    p.keys.KeyW = true;
    park.onKey(ctx, { code: 'KeyZ' });
    const kicked = state.parkour.move === 'wallrise';
    p.keys.KeyW = false;
    for (let i = 0; i < 102; i++) p.update(1 / 60);
    visit(hut.x + hut.w / 2 + 0.6, hut.z + 1.35);
    p.yaw = Math.PI / 2;
    p.crouch = 0;
    p.keys.ShiftLeft = p.keys.KeyW = true;
    p.update(1 / 60);
    const crest = state.parkour.move;
    for (let i = 0; i < 130 && state.parkour.move; i++) p.update(1 / 60);
    const climbed = crest === 'wallcrest' && p.grounded && p.pos.y > 62.5;
    const landing = p.pos.toArray();
    p.yaw = -Math.PI / 2;
    // Temporary test platforms over the field. Only forward + Shift.
    const platforms = [0, 8].map(
      (x) =>
        new ctx.THREE.Box3(
          new ctx.THREE.Vector3(x, 68, -102),
          new ctx.THREE.Vector3(x + 6, 69, -98),
        ),
    );
    p.col.push(...platforms);
    p.pos.set(1, 69, -100);
    p.vel.set(0, 0, 0);
    let peak = 0,
      height = 0;
    for (let i = 0; i < 87; i++) {
      p.update(1 / 60);
      peak = Math.max(peak, p.speed);
      height = Math.max(height, p.pos.y - 69);
    }
    const crossed = p.grounded && p.pos.x > 8 && height > 0.2 && peak > 7;
    p.col.splice(-2);
    p.keys.KeyW = p.keys.ShiftLeft = false;
    const job =
      visit(3.3, -23) && area.onInteract(ctx) && state.trailTrade.first === 1;
    const drink =
      visit(9, -23.25)?.includes('HOUSE BREW') && area.onInteract(ctx);
    const rumour = area.onInteract(ctx) && state.outback.stub === 1;
    const clue =
      visit(-4.1, -29.8) && area.onInteract(ctx) && state.outback.stub === 2;
    const gate = visit(5, -260);
    area.onInteract(ctx);
    return {
      start,
      rode,
      stowed,
      room,
      enter,
      kicked,
      crest,
      climbed,
      landing,
      crossed,
      peak,
      height,
      drop,
      open,
      job,
      tavern: !!(drink && rumour && clue),
      gate,
      entered: state.wilds.inside && !state.outback.active,
    };
  });
  const { start, drop, open, job, gate, entered } = result;
  expect(
    start &&
      drop[0] < 0 &&
      Math.abs(drop[1] - 59.96) < 0.001 &&
      drop[2] &&
      result.rode &&
      result.stowed &&
      result.room &&
      result.kicked &&
      result.climbed &&
      result.crossed &&
      open &&
      job &&
      result.tavern &&
      gate?.includes('SUN GATE') &&
      entered,
    'Kilima landing, open terrain, delivery and Fold entry ' +
      JSON.stringify(result),
  );
};
module.exports.system = 'outback';
