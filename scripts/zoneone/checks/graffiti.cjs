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
    let chalk = 0,
      ink = 0,
      clear = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 20) clear++;
      if (pixels[i + 3] < 95) continue;
      if (pixels[i] > 180 && pixels[i + 1] > 180) chalk++;
      if (pixels[i] < 70 && pixels[i + 1] < 70) ink++;
    }
    return { ink, chalk, clear };
  });
  expect(
    palette.clear > 12000 && palette.chalk > 25 && palette.ink > 150,
    'the scanned chalk and dark tags leave bare plaster visible',
  );
};
