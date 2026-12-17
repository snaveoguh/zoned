#!/usr/bin/env node
// ZONE ONE headless smoke test: the ONE gate every branch passes before it merges.
//
//   node scripts/zoneone/smoke.cjs
//
// No dev server and no install: it needs node and playwright, and uses an eslint if there is one.
//   1. lint    public/zoneone/js with lint.config.cjs (a misspelt name, an assignment to an import, ...).
//              Skipped, and said so, where no ESLint 9+ is installed.
//   2. tests   every tests/*.mjs with `node --test` (logic that needs no browser).
//   3. browser serves public/ itself, boots /zoneone/ in headless Chromium (SwiftShader) and fails on a page
//              error, a console error, a failed request or a system that is not live; writes one screenshot;
//              then runs every file in checks/ on a fresh game of its own.
//
// Your feature's checks go in checks/<name>.cjs (yours alone, nobody edits this file):
//   module.exports = async ({ page, frames, seconds, setView, expect, log }) => { ... };
//   module.exports.system = '<id>';   // optional: skipped when that system is switched off with ?off=
// Its node tests go in tests/<name>.mjs (node:test). NOT <name>.test.mjs: the webapp's vitest collects
// every *.test.* file in the package and can't run node:test.
//
// Options (environment):
//   SHOT=/abs/file.png   where the screenshot goes (default: the OS temp dir; never the repo)
//   QS='off=thirst'      extra query string (the test always sets gi=fast&wake=0&dpr=1&save=0&perf=1)
//   VIEW='x,y,z,yaw,pitch'  flat-local camera for the screenshot (default: the living room)
//   ONLY=thirst,cops     run only these check files
//   W=960 H=540          viewport
//   URL=http://host/zoneone/   test a server that is already running instead
//
// Headless Chromium draws a few frames a second and the game caps a frame at 0.05 s, so wall-clock waits
// lie. Wait in game time: `await seconds(2.6)`, or in frames: `await frames(10)`.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const PUBLIC = path.resolve(__dirname, '../../public');
const GAME = path.join(PUBLIC, 'zoneone');
const CHECKS = path.join(__dirname, 'checks');
const TESTS = path.join(__dirname, 'tests');
const W = +process.env.W || 960, H = +process.env.H || 540;
const SHOT = process.env.SHOT || path.join(os.tmpdir(), 'zoneone-smoke.png');
const VIEW = (process.env.VIEW || '2.2,0,6.6,2.3,-0.12').split(',').map(Number);
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.md': 'text/markdown', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let rel = decodeURIComponent(req.url.split('?')[0]);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.join(PUBLIC, rel);
      if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403).end(); return; }
      fs.stat(file, (err, st) => {
        if (err || !st.isFile()) { res.writeHead(404).end('not found'); return; }
        res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store' });
        fs.createReadStream(file).pipe(res);
      });
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

// ---- 1. lint (lint.config.cjs says what it is for). The repo's own eslint if it is installed, else the one on PATH.
function lint(fail) {
  const bin = [path.resolve(__dirname, '../../node_modules/.bin/eslint'), path.resolve(__dirname, '../../../../node_modules/.bin/eslint')].find((f) => fs.existsSync(f)) || 'eslint';
  const v = spawnSync(bin, ['--version'], { encoding: 'utf8' });
  const major = +(((v.stdout || '').match(/(\d+)\.\d+\.\d+/) || [])[1] || 0);
  if (v.error || major < 9) { console.log(`  lint   skipped: no ESLint 9+ here (${v.error ? v.error.code : 'found ' + ((v.stdout || '').trim() || 'nothing')})`); return; }
  // run from the game's folder: ESLint only lints files under its working directory
  const r = spawnSync(bin, ['--no-config-lookup', '-c', path.join(__dirname, 'lint.config.cjs'), '-f', 'json', 'js'], { cwd: GAME, encoding: 'utf8', maxBuffer: 1 << 28 });
  let files = null;
  try { files = JSON.parse(r.stdout); } catch { /* it crashed: say so below */ }
  if (!Array.isArray(files)) { fail('lint', `eslint could not run (exit ${r.status}): ${((r.stderr || r.stdout || '').trim().split('\n').filter((l) => l && !/^Oops/.test(l)).slice(0, 2).join(' ') || 'no output').slice(0, 300)}`); return; }
  let errors = 0, warnings = 0;
  for (const f of files) {
    warnings += f.warningCount;
    for (const m of f.messages) {
      if (m.severity !== 2) continue;
      errors++;
      fail('lint', `${path.relative(GAME, f.filePath)}:${m.line}:${m.column} ${m.message}${m.ruleId ? ' (' + m.ruleId + ')' : ''}`);
    }
  }
  if (!errors) console.log(`  lint   ok (${files.length} files${warnings ? ', ' + warnings + ' warning' + (warnings > 1 ? 's' : '') : ''})`);
}

// ---- 2. the node tests: every tests/*.mjs
function nodeTests(fail) {
  const files = fs.existsSync(TESTS) ? fs.readdirSync(TESTS).filter((f) => f.endsWith('.mjs')).sort().map((f) => path.join(TESTS, f)) : [];
  if (!files.length) return;
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = r.stdout || '';
  const count = (k) => +((out.match(new RegExp(`^# ${k} (\\d+)`, 'm')) || [])[1] || 0);
  if (r.status === 0) { console.log(`  tests  ok (${count('pass')} passed)`); return; }
  const failed = [...out.matchAll(/^\s*not ok \d+ - (.*)$/gm)].map((m) => m[1]).filter((n) => !/\.mjs$/.test(n));
  for (const n of failed) fail('tests', n);
  if (!failed.length) fail('tests', `node --test exited ${r.status}: ${((r.stderr || '').trim().split('\n').pop() || '').slice(0, 300)}`);
  console.log(`         see it all: node --test ${path.relative(process.cwd(), TESTS)}${path.sep}*.mjs`);
}

(async () => {
  const failures = [];
  const fail = (where, what) => { failures.push(`${where}: ${what}`); console.log(`  FAIL ${where}: ${what}`); };
  const qs = 'gi=fast&wake=0&dpr=1&save=0&perf=1' + (process.env.QS ? '&' + process.env.QS : '');
  const off = new Set((new URLSearchParams(qs).get('off') || '').split(',').filter(Boolean));
  const srv = process.env.URL ? null : await serve();
  const base = process.env.URL || `http://127.0.0.1:${srv.address().port}/zoneone/`;
  console.log(`ZONE ONE smoke · ${base}?${qs} · ${W}x${H}`);
  lint(fail);
  nodeTests(fail);

  // ---- 3. the browser
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  // a fresh game, started and awake, with its errors collected
  async function game(name) {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    const errors = [];
    page.on('pageerror', (e) => errors.push('page error: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|program not valid/.test(m.text())) errors.push('console error: ' + m.text().slice(0, 500)); });
    page.on('requestfailed', (r) => errors.push('request failed: ' + r.url()));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
    const t0 = Date.now();
    await page.goto(base + '?' + qs);
    await page.waitForFunction(() => document.getElementById('start')?.style.opacity === '1' || /^error/.test(document.getElementById('lstat')?.textContent || ''), null, { timeout: 900000 })
      .catch(() => errors.push('the loader never finished'));
    const lstat = await page.evaluate(() => document.getElementById('lstat')?.textContent);
    if (/^error/.test(lstat || '')) errors.push('boot failed: ' + lstat);
    if (!errors.length && await page.evaluate(() => {
      const { ctx, player } = window.__z1;
      return !!ctx.state.worker && (!ctx.state.worker.ready || player.body.g.visible);
    })) errors.push('start offered before the player rig was ready');
    const bootS = (Date.now() - t0) / 1000;
    if (!errors.length) {
      await page.click('#start');
      await page.waitForFunction(() => window.__z1.player.enabled, null, { timeout: 300000 }).catch(() => errors.push('the player never woke up'));
    }
    const frames = (n) => page.evaluate((n) => new Promise((done) => { let k = 0; const f = () => (++k >= n ? done(k) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    const seconds = async (s) => { const t1 = (await page.evaluate(() => window.__z1.ctx.time)) + s; await page.waitForFunction((t) => window.__z1.ctx.time >= t, t1, { timeout: 600000 }); };
    const setView = (x, y, z, yaw, pitch) => page.evaluate((v) => window.__z1.setView(...v), [x, y, z, yaw, pitch]);
    const expect = (cond, what) => { if (!cond) fail(name, what); return !!cond; };
    return { page, errors, bootS, frames, seconds, setView, expect, log: (...a) => console.log('   ', ...a) };
  }
  const settle = (name, g) => { for (const e of new Set(g.errors)) fail(name, e); };

  // ---- the game itself
  const g = await game('boot');
  if (!g.errors.length) {
    await g.frames(4);
    const stats = await g.page.evaluate(() => window.__z1.systems());
    console.log(`  booted in ${g.bootS.toFixed(1)} s · systems (update ms avg / max, software GL):`);
    for (const s of stats) {
      const state = s.live ? 'live' : off.has(s.id) ? 'off (?off=)' : 'NOT LIVE';
      console.log(`    ${s.id.padEnd(18)} ${state.padEnd(12)} ${s.ms.toFixed(3)} / ${s.max.toFixed(3)}`);
      if (!s.live && !off.has(s.id)) fail('boot', `system "${s.id}" is not live (errors: ${s.errors})`);
    }
    const hud = await g.page.evaluate(() => ({ shown: getComputedStyle(document.getElementById('hud')).display !== 'none', ts: document.getElementById('ts').textContent, fps: document.getElementById('fps').textContent }));
    g.expect(hud.shown && /^2140-/.test(hud.ts), 'the HUD is up and its clock runs');
    await g.setView(...VIEW); await g.frames(30);
    await g.page.screenshot({ path: SHOT });
    console.log(`  screenshot: ${SHOT}`);
  }
  settle('boot', g);
  await g.page.close();

  // ---- every feature's own checks, each on a fresh game
  const files = fs.existsSync(CHECKS) ? fs.readdirSync(CHECKS).filter((f) => f.endsWith('.cjs')).sort() : [];
  for (const f of files) {
    const name = path.basename(f, '.cjs');
    if (ONLY && !ONLY.has(name)) continue;
    const check = require(path.join(CHECKS, f));
    if (check.system && off.has(check.system)) { console.log(`  skip ${name} (system "${check.system}" is off)`); continue; }
    const n0 = failures.length;
    const c = await game(name);
    if (!c.errors.length) await check(c).catch((e) => fail(name, 'threw: ' + (e && e.message || e)));
    settle(name, c);
    await c.page.close();
    if (failures.length === n0) console.log(`  ok   ${name}`);
  }

  await browser.close();
  if (srv) srv.close();
  console.log(failures.length ? `\n${failures.length} FAILED` : '\nALL PASS');
  process.exit(failures.length ? 1 : 0);
})().catch((e) => { console.error('smoke test crashed:', e); process.exit(2); });
