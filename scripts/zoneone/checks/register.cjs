module.exports = async ({ page, expect }) => {
  const register = await page.context().browser().newPage();
  try {
    await register.goto(new URL('catalog.html', page.url()).href);
    for (const kind of ['person', 'building']) {
      if (kind === 'building') await register.click('#sites');
      const images = register.locator('article img');
      await images.first().waitFor();
      expect((await images.count()) === 12, 'one page of ' + kind + ' images');
      await images.evaluateAll((list) =>
        Promise.all(list.map((img) => img.decode())),
      );
      await images.first().click();
      expect(await register.locator('dialog').isVisible(), 'study opens');
      expect(
        (await register.getAttribute('#visit a', 'href')).includes(
          'save=0&tour=' + kind + '&id=0',
        ),
        'first study visits correct scene',
      );
      await register.keyboard.press('Escape');
      await register.fill('#search', '500');
      await images.first().evaluate((img) => img.decode());
      expect(
        (await images.first().getAttribute('src')).endsWith('/499.webp'),
        'last image loads',
      );
    }
  } finally {
    await register.close();
  }
};
