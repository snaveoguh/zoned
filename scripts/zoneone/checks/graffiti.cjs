// The murals occupy the original four decal planes on layer zero.
module.exports = async ({ page, expect }) => {
  const loaded = () =>
    __z1.ctx.level.decals
      .slice(0, 4)
      .every(
        ({ material, receiveShadow }) =>
          receiveShadow &&
          material.transparent &&
          material.map.image?.width === 1536 &&
          material.map.image.height === 768,
      );
  expect(
    await page.waitForFunction(loaded, null, { timeout: 20000 }).then(
      () => true,
      () => false,
    ),
    'all four wall paintings decode at the authored resolution',
  );
  // Verify the actual painted asset bound to the living-room wall in the browser.
  const palette = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(__z1.ctx.level.decals[0].material.map.image, 0, 0, 192, 96);
    const pixels = ctx.getImageData(0, 0, 192, 96).data;
    let halo = 0,
      letters = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const x = (i / 4) % 192;
      if (pixels[i + 3] < 110) continue;
      if (x < 53 && pixels[i] > pixels[i + 1] + 85) halo++;
      if (
        x > 64 &&
        pixels[i + 1] > pixels[i] + 30 &&
        pixels[i + 2] > pixels[i] + 15
      )
        letters++;
    }
    return { halo, letters };
  });
  expect(
    palette.halo > 90 && palette.letters > 450,
    'the red stencil halo and turquoise NORA layer are visible',
  );
};
