// Run with a local public/ server. Optional query strings are compared in order.
const { chromium } = require('playwright');
const base = process.env.URL || 'http://localhost:8080/zoneone/';
async function measure(browser, query) {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  try {
    await page.goto(
      base + '?gi=fast&perf=1&wake=0&q=low&dpr=1&save=0&' + query,
    );
    await page.waitForFunction(
      () => document.getElementById('start')?.style.opacity === '1',
      null,
      { timeout: 600000 },
    );
    await page.click('#start', { timeout: 180000 });
    await page.waitForFunction(() => window.__z1?.player.enabled, null, {
      timeout: 180000,
    });
    const result = await page.evaluate(async () => {
      const frames = (n) =>
        new Promise((done) => {
          function step() {
            if (--n <= 0) done();
            else requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      __z1.ctx.hud.setVisible(false);
      __z1.setView(0.52, 0, 5.1, 1.85, -0.08);
      await frames(11);
      const t = performance.now();
      await frames(13);
      return { meanMs: (performance.now() - t) / 13, systems: __z1.systems() };
    });
    console.log(query, JSON.stringify(result));
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  try {
    for (const query of process.argv.length > 2 ? process.argv.slice(2) : [''])
      await measure(browser, query);
  } finally {
    await browser.close();
  }
})();
