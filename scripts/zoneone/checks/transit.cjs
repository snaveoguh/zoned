module.exports = async ({ page, expect }) => {
  const result = await page.evaluate(() => {
    const { ctx, scene } = __z1,
      system = ctx.systems.get('transit');
    const fleet = scene.getObjectByName('West cut · ring shuttles');
    const people = scene.getObjectByName('Commuters').children[0];
    ctx.state.city.outlook = 2;
    function sample(t) {
      system.update(ctx, 0.05, t);
      return [
        ctx.state.transit.train,
        fleet.instanceMatrix.array[14],
        ...people.instanceMatrix.array.slice(0, 256),
      ];
    }
    const a = sample(1),
      b = sample(2);
    return [
      a[0] !== b[0],
      a[1] !== b[1],
      a.slice(2).some((n, i) => n !== b[i + 2]),
      fleet.count,
      people.count,
    ];
  });
  expect(
    result[0] && result[1] && result[2] && result[3] === 6 && result[4] > 40,
    'train, shuttles and pedestrians move independently',
  );
};
module.exports.system = 'transit';
