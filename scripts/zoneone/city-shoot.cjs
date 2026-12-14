// ZONE ONE · city: headless shooting helper (the `city` feature's, not part of smoke.cjs).
//   node scripts/zoneone/city-shoot.cjs <outdir> '<query>' <W> <H> <views.json>
// views.json: [{"name":"west","v":[x,y,z,yaw,pitch],"wait":frames,"hold":1,"eval":"js run first"}] (flat-local setView).
// Serves public/ itself, boots, presses WAKE UP, hides the HUD, writes one PNG per view. Output goes OUTSIDE the repo
// (or docs/zoneone/shots/city/ for the final hero shots).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const PUBLIC = path.resolve(__dirname, '../../public');
const [out, qs, W, H, viewsFile] = process.argv.slice(2);
const views = JSON.parse(fs.readFileSync(viewsFile, 'utf8'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.hdr': 'application/octet-stream', '.ktx2': 'image/ktx2' };
const srv = http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]); if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(PUBLIC, rel);
  fs.stat(file, (err, st) => { if (err || !st.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(file).pipe(res); });
});
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/zoneone/`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +W, height: +H } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || /city|zone one/.test(m.text())) console.log('  [console]', m.type(), m.text().slice(0, 300)); });
  const t0 = Date.now();
  await page.goto(base + '?' + qs);
  await page.waitForFunction(() => document.getElementById('start')?.style.opacity === '1' || /^error/.test(document.getElementById('lstat')?.textContent || ''), null, { timeout: 900000 });
  console.log('boot', ((Date.now() - t0) / 1000).toFixed(1), 's', await page.evaluate(() => document.getElementById('lstat').textContent));
  await page.click('#start');
  await page.waitForFunction(() => window.__z1.player.enabled, null, { timeout: 300000 });
  await page.evaluate(() => { window.__z1.ctx.hud.setVisible(false); document.getElementById('fade').style.display = 'none'; });
  const frames = (n) => page.evaluate((n) => new Promise((done) => { let k = 0; const f = () => (++k >= n ? done(k) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  for (const v of views) {
    if (v.eval) await page.evaluate(v.eval);
    const t1 = Date.now();
    for (let i = 0; i < (v.hold || 1); i++) { await page.evaluate((a) => window.__z1.setView(...a), v.v); await frames(v.wait || 12); }
    await page.screenshot({ path: path.join(out, v.name + '.png') });
    console.log('shot', v.name, ((Date.now() - t1) / 1000).toFixed(1), 's');
  }
  if (errs.length) console.log('ERRORS', errs);
  await browser.close(); srv.close();
});
