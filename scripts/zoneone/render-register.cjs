// Offline only. node scripts/zoneone/render-register.cjs [people|buildings] [first ID] [exclusive end]
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../public/zoneone');
const [, , collection, first = 0, end = 500] = process.argv;
async function render(browser, kind) {
  if (!['people', 'buildings'].includes(kind))
    throw Error('Unknown collection');
  const dir = path.join(root, 'assets/register', kind);
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    if (url.pathname === '/zoneone/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js","three/addons/":"./vendor/addons/"}}</script><body>',
      });
    const file = path.resolve(
      root,
      '.' + decodeURIComponent(url.pathname.slice('/zoneone'.length)),
    );
    return file.startsWith(root + path.sep) && fs.existsSync(file)
      ? route.fulfill({ path: file })
      : route.abort();
  });
  await page.goto('http://localhost/zoneone/');
  await page.evaluate(async (kind) => {
    const T = await import('three');
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(448, 448, false);
    let draw;
    if (kind === 'people') {
      const { characters } = await import('./js/features/catalog/people.js');
      const { portraits } = await import('./js/features/catalog/portrait.js');
      const portrait = await portraits(T, renderer);
      draw = (i) => portrait(characters[i]);
    } else {
      const { buildings } = await import('./js/features/catalog/buildings.js');
      const { locate } = await import('./js/features/catalog/locations.js');
      const { architecture } =
        await import('./js/features/catalog/architecture.js');
      draw = (i) => architecture(T, renderer, buildings[i], locate(i).plot);
    }
    window.frame = (i) => {
      draw(i);
      if (renderer.getContext().isContextLost()) throw Error('Context lost');
      return renderer.domElement.toDataURL('image/webp', 0.87);
    };
  }, kind);
  for (let i = Number(first); i < Number(end); i++) {
    const data = await page.evaluate((i) => window.frame(i), i);
    if (!data.startsWith('data:image/webp;base64,'))
      throw Error('WebP unavailable');
    fs.writeFileSync(
      path.join(dir, i + '.webp'),
      Buffer.from(data.split(',')[1], 'base64'),
    );
    if ((i + 1) % 25 === 0) console.log(kind, i + 1);
  }
  await page.close();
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
    for (const kind of collection ? [collection] : ['people', 'buildings'])
      await render(browser, kind);
  } finally {
    await browser.close();
  }
})();
