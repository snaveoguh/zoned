module.exports = async ({ page, expect }) => {
  const report = await page.evaluate(() => {
    const { ctx, player: p } = __z1;
    const sharks = ctx.systems.get('sharks');
    const { fight, sharks: s } = ctx.state;
    const pos = p.pos.clone(), health = fight.health, wet = p.swimming;
    function advance(ticks) {
      for (let i = 0; i < ticks; i++) sharks.update(ctx, 1 / 60);
    }
    try {
      p.pos.set(-8, .34, 3);
      p.swimming = true;
      fight.health = 100;
      advance(248);
      const warned = s.phase === 'rush' && fight.health === 100;
      const body = ctx.scene.getObjectByName('Flood reef shark');
      const fin = body.visible && body.children[0].geometry.attributes.position.count > 450;
      advance(170);
      const bitten = fight.health === 60;
      p.swimming = false;
      advance(1);
      return { warned, fin, bitten, safe: s.phase === 'clear' && !body.visible };
    } finally {
      p.swimming = wet;
      p.pos.copy(pos);
      fight.health = health;
    }
  });
  expect(Object.values(report).every(Boolean), 'shark warns, bites once and leaves ' + JSON.stringify(report));
};
module.exports.system = 'sharks';
