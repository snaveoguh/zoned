// Use a separate page to keep the normal game boot assertions intact.
module.exports = async ({ page, expect }) => {
  const studio = await page.context().browser().newPage();
  try {
    await studio.goto(new URL('cast.html', page.url()).href);
    await studio.waitForSelector('#status', {
      state: 'hidden',
      timeout: 60000,
    });
    const buttons = studio.locator('nav:first-child button');
    expect((await buttons.count()) === 5, 'four skinned looks and group view');
    await studio.click('#walk');
    await studio.click('#spin');
    for (let id = 0; id < 4; id++) {
      await buttons.nth(id + 1).click();
      expect(
        new URL(
          await studio.locator('#visit').evaluate((a) => a.href),
        ).searchParams.get('id') === String(id),
        'visit matches the selected look',
      );
    }
    expect(
      (await studio.locator('#walk').getAttribute('aria-pressed')) === 'true',
      'walk preview enabled',
    );
  } finally {
    await studio.close();
  }
};
