// run: ONE SHOT. A run is on after NEW RUN; ending it shows the end card; WAKE UP AGAIN puts you back on the
// mattress with a fresh run ('run:started', run 2, every lock gone, the controls back); a snapshot is written
// while you play and never once the run is lost.
module.exports = async ({ page, frames, seconds, expect, log }) => {
  const r = () => page.evaluate(() => { const x = window.__z1.ctx.run; return { active: x.active, over: x.over, n: x.number, time: x.time, canSnap: x.canSnap, dying: x.dying }; });
  const s0 = await r();
  expect(s0.active && !s0.over && s0.n >= 1, `NEW RUN starts run ${s0.n} (active ${s0.active})`);
  await seconds(1);
  expect((await r()).time > 0.5, 'the run counts the time you survive');

  // a snapshot (in memory with ?save=0), with a feature's own data in it
  const snap = await page.evaluate(() => {
    const { run, events } = window.__z1.ctx;
    window.__runCheck = { started: [], ended: [] };
    events.on('run:started', (e) => window.__runCheck.started.push(e));
    events.on('run:ended', (e) => window.__runCheck.ended.push(e));
    const off = run.persist('zz-run-check', { get: () => ({ coins: 3 }), set() {} });
    window.dispatchEvent(new Event('pagehide'));            // what closing the tab does (persisted false): main emits 'page:hide' first
    const s = run.resumable(); off();
    return s && { n: s.n, coins: s.data['zz-run-check'] && s.data['zz-run-check'].coins, x: s.player && s.player.x };
  });
  expect(snap && snap.coins === 3 && typeof snap.x === 'number', `a snapshot holds the player and each feature's data (${JSON.stringify(snap)})`);
  // pagehide disposed every system: this check's game is over, so reload a fresh one for the rest
  await page.reload({timeout: 180000});  // allow the same cold-load margin as the initial boot on software GL
  await page.waitForFunction(() => document.getElementById('start')?.style.opacity === '1', null, { timeout: 900000 });
  await page.click('#start');
  await page.waitForFunction(() => window.__z1.player.enabled, null, { timeout: 300000 });
  await page.evaluate(() => {
    window.__runCheck = { started: [], ended: [] };
    window.__z1.ctx.events.on('run:started', (e) => window.__runCheck.started.push(e));
    window.__z1.ctx.events.on('run:ended', (e) => window.__runCheck.ended.push(e));
  });

  // the run is lost: no snapshot from here on; then it ends
  const lost = await page.evaluate(() => { const { run } = window.__z1.ctx; window.__z1.ctx.controls.lock('zz-dying'); return { ending: run.ending('thirst'), snap: run.resumable(), can: run.canSnap }; });
  expect(lost.ending && lost.snap === null && lost.can === false, 'ending() deletes the snapshot and stops new ones');
  const ended = await page.evaluate(() => window.__z1.ctx.run.end('thirst'));
  await frames(3);
  const card = await page.evaluate(() => ({ on: document.getElementById('run-card').classList.contains('on'), cause: document.querySelector('#run-card .cause').textContent, enabled: window.__z1.player.enabled, ended: window.__runCheck.ended.length }));
  expect(ended && card.on && card.ended === 1, 'ctx.run.end() emits run:ended once and the end card comes up');
  expect(/thirst/i.test(card.cause), `the card says what got you ("${card.cause}")`);
  expect(!card.enabled, 'the player cannot move behind the card');
  expect((await page.evaluate(() => window.__z1.ctx.run.end('arrest'))) === false, 'a second end() in the same run does nothing');

  // WAKE UP AGAIN
  await seconds(2.6);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__z1.player.enabled, null, { timeout: 120000 }).catch(() => {});
  const after = await page.evaluate(() => {
    const z = window.__z1, { O } = z.ctx, p = z.player.pos;
    return { started: window.__runCheck.started.length, run: z.ctx.run.number, active: z.ctx.run.active, enabled: z.player.enabled,
      card: document.getElementById('run-card').classList.contains('on'), x: +(p.x - O.x).toFixed(2), z: +(p.z - O.z).toFixed(2), time: z.ctx.run.time };
  });
  expect(after.started === 1 && after.active && after.run === 2, `WAKE UP AGAIN starts run 2 (run:started ${after.started}, run ${after.run})`);
  expect(after.enabled && !after.card, 'the card goes and you have the controls again (the dying feature\'s lock was dropped)');
  expect(Math.abs(after.x - 4.8) < 0.3 && Math.abs(after.z - 6.65) < 0.3, `you wake on the mattress (${after.x}, ${after.z}; MATTRESS + (0.2, -0.95) is 4.8, 6.65)`);
  log(`run 2 began at t ${after.time.toFixed(2)} s`);
};
module.exports.system = 'run';
