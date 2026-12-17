// RUN · one life, one run (docs/zoneone/briefs/ONE-SHOT.md). The core session's. CONTRACT.md "Run".
//
// ZONE ONE has no saves. A run ends (thirst, a death, an arrest: whoever ends it calls ctx.run.end()), this
// file shows the end card (what got you, how far you got), and you wake on the mattress on floor 21 again
// with a fresh world: every feature resets itself on 'run:started'. A closed tab can be resumed ONCE per run
// (RESUME RUN on the title): a snapshot written every SNAP_S seconds and when the page hides, never while
// you're dying, deleted the moment it's used and whenever a run ends.
//
//   owns   the run (ctx.run, made in main.js by ctx.js makeRun: this file drives it), the end card, the
//          RESUME RUN button, ctx.save 'run' (lifetime records + the one snapshot)
//   writes state.zone / state.money / state.heat back to their seeds when a new run begins (shared seeds:
//          their owners then reset the rest on 'run:started')
//   emits  'run:started' { run, seed } · 'run:resumed' { run, seed, time } (through ctx.run) and, through
//          ctx.run.end(), 'run:ended'
//   keys   while the end card is up: Enter / Space / E / gamepad A wake you up again
//   off    ?off=run (no end card, no snapshots: a run that ends stays ended) · ?runsnap=N snapshot every N s
import { registerSystem } from '../systems.js';

const SNAP_S = +(new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('runsnap')) || 30;
const CARD_READY_S = 2.2;          // the card's button shows after this (a held key can't skip it)
const SEEDS = { zone: 5, money: 0, heat: 0 };   // main.js's seeds for the shared, unowned keys
// what got you: a feature may pass its own line as info.text to ctx.run.end()
const CAUSES = {
  thirst: 'You collapsed from thirst', dehydration: 'You collapsed from thirst',
  killed: 'You were killed', death: 'You were killed', shot: 'You were shot dead', fight: 'You lost the fight',
  arrest: 'The Programme took you', arrested: 'The Programme took you', captured: 'The Programme took you',
  stun: 'The dogs brought you down', dogs: 'The dogs brought you down', drone: 'A drone marked you',
  haze: 'The Haze took you', drowned: 'You drowned', fell: 'You fell', abandoned: 'You gave up the run',
};
const CSS = `
  #run-card { position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center;
    background: #000; color: #e8e2d6; opacity: 0; visibility: hidden; pointer-events: none;
    transition: opacity 1.4s ease, visibility 0s linear 1.4s;
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
  #run-card.on { opacity: 1; visibility: visible; pointer-events: auto; transition: opacity 1.4s ease, visibility 0s; }
  #run-card .in { text-align: center; padding: 0 22px; max-width: 760px; opacity: 0; transform: translateY(6px);
    transition: opacity 1.2s ease .9s, transform 1.2s ease .9s; }
  #run-card.on .in { opacity: 1; transform: none; }
  #run-card .kick { font-size: 11px; letter-spacing: .32em; opacity: .5; }
  #run-card h2 { margin: 14px 0 12px; font: 600 clamp(26px, 5vw, 40px)/1.1 ui-sans-serif, system-ui, sans-serif;
    letter-spacing: .36em; padding-left: .36em; }
  #run-card .cause { font-size: 13px; letter-spacing: .22em; text-transform: uppercase; opacity: .8; }
  #run-card dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 18px 28px; margin: 38px 0 28px; }
  #run-card dt { font-size: 10px; letter-spacing: .26em; opacity: .5; }
  #run-card dd { margin: 7px 0 0; font-size: 22px; letter-spacing: .1em; color: #e8c37a; }
  #run-card .life { font-size: 10px; letter-spacing: .2em; opacity: .42; line-height: 1.8; }
  #run-card button, #resume { cursor: pointer; border: 1px solid #e8e2d6; padding: 12px 22px; font: inherit;
    letter-spacing: .3em; background: none; color: inherit; }
  #run-card button { margin-top: 30px; opacity: 0; transition: opacity .6s; }
  #run-card button.on { opacity: 1; }
  #run-card button:hover, #run-card button:focus-visible, #resume:hover, #resume:focus-visible { background: #e8e2d6; color: #000; outline: none; }
  #run-card .keys { margin-top: 12px; font-size: 10px; letter-spacing: .2em; opacity: 0; transition: opacity .6s; }
  #run-card .keys.on { opacity: .4; }
  #run-card.resuming h2 { font-size: clamp(18px, 3vw, 24px); }
  #resume { opacity: 0; transition: opacity .6s; pointer-events: auto; }
  #resume small { display: block; margin-top: 6px; font-size: 9px; letter-spacing: .18em; opacity: .55; }`;

const fmtTime = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0');
};
const zoneName = (z) => 'ZONE ' + (Number.isFinite(z) ? z : 5);

let card = null, style = null, resumeBtn = null, offs = [], timer = 0, cardFor = -1, cardReady = 0, cardUp = false, busy = false;
let onVis = null, onCardKey = null;

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

// the end card's markup, made once
function makeCard() {
  card = el('div'); card.id = 'run-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'assertive');
  const inner = el('div', 'in');
  inner.append(el('div', 'kick', ''), el('h2', null, ''), el('div', 'cause', ''), el('dl'), el('div', 'life', ''));
  const btn = el('button', null, 'WAKE UP AGAIN'); btn.type = 'button';
  inner.append(btn, el('div', 'keys', 'ENTER · SPACE · E · Ⓐ'));
  card.append(inner);
  document.body.appendChild(card);
  return card;
}

registerSystem({
  id: 'run',
  keys: ['Enter'],

  init(ctx) {
    const { run, events } = ctx;
    style = ctx.hud.addStyle(CSS);
    makeCard();
    card.querySelector('button').onclick = () => wakeAgain(ctx);
    // the end card: the first 'run:ended' of a run (ctx.run marks later ones e.duplicate)
    offs.push(events.on('run:ended', (e) => { if (e && typeof e === 'object' && !e.duplicate) showCard(ctx, e); }));
    // the title's buttons: NEW RUN is main's #start; RESUME RUN is ours, only with a snapshot to resume
    offs.push(events.on('game:ready', () => addResumeButton(ctx)));
    offs.push(events.on('game:start', () => {
      if (run._mode === 'resume') resume(ctx); else newRun(ctx);
    }));
    // the snapshot: when the page hides (main emits 'page:hide' before it disposes anything), when the tab
    // goes to the background, and every SNAP_S seconds
    offs.push(events.on('page:hide', () => snapshot(ctx)));
    onVis = () => { if (document.visibilityState === 'hidden') snapshot(ctx); };
    document.addEventListener('visibilitychange', onVis);
    timer = setInterval(() => snapshot(ctx), SNAP_S * 1000);
    // keys while the card is up go to us before anything else (the player can't move, the HUD is hidden)
    onCardKey = (e) => {
      if (!cardUp) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) wakeAgain(ctx); }
    };
    addEventListener('keydown', onCardKey, true);
  },

  update(ctx, dt) {
    ctx.run._tick(dt);
    if (cardUp && cardReady > 0) {                 // the card's button shows after a moment
      cardReady -= Math.max(dt, 1 / 60);             // (game time stands still while paused; the card still counts down)
      if (cardReady <= 0) { card.querySelector('button').classList.add('on'); card.querySelector('.keys').classList.add('on'); }
    }
  },

  // gamepad A (and E, if the capture listener above missed it) on the end card
  onKey(ctx, e) {
    if (!cardUp) return false;
    if (e.code === 'Pad0' || e.code === 'Pad9' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { wakeAgain(ctx); return true; }
    return true;                                     // nothing else happens behind the card
  },
  onInteract() { return cardUp; },

  dispose(ctx) {
    clearInterval(timer);
    for (const off of offs) off();
    offs = [];
    if (onVis) document.removeEventListener('visibilitychange', onVis);
    if (onCardKey) removeEventListener('keydown', onCardKey, true);
    if (card) card.remove();
    if (resumeBtn) resumeBtn.remove();
    if (style) style.remove();
    if (ctx && ctx.controls) ctx.controls.unlock('run');
    card = style = resumeBtn = onVis = onCardKey = null; cardUp = false;
  },
});

// ---------------------------------------------------------------- the run's beginning
function reseed(state) { for (const k in SEEDS) state[k] = SEEDS[k]; }

// NEW RUN on the title (the first run of this page view): the wake-up is main's, already going
function newRun(ctx) {
  reseed(ctx.state);
  ctx.run._start();                                  // 'run:started'
}

// the end card's WAKE UP AGAIN: a fresh world, back on the mattress
function wakeAgain(ctx) {
  if (!cardUp || cardReady > 0 || busy) return;
  cardUp = false;
  ctx.run._main.wake();                              // main: mattress, locks dropped, asleep, the wake-up again
  reseed(ctx.state);
  ctx.run._start();                                  // 'run:started': every feature resets itself now
  card.classList.remove('on');
  ctx.canvas.requestPointerLock?.();
}

// ---------------------------------------------------------------- the end
function showCard(ctx, e) {
  if (!card || cardFor === e.run) return;
  cardFor = e.run;
  ctx.controls.lock('run');
  if (document.pointerLockElement) document.exitPointerLock?.();
  const rec = ctx.run.records;
  card.classList.remove('resuming');
  card.querySelector('.kick').textContent = `RUN ${e.run || 1}${e.resumed ? ' · RESUMED' : ''}`;
  card.querySelector('h2').textContent = 'THE RUN IS OVER';
  card.querySelector('.cause').textContent = e.text || CAUSES[e.cause] || (e.cause && e.cause !== 'unknown' ? String(e.cause).replace(/[-_]/g, ' ') : 'It ended here');
  const dl = card.querySelector('dl'); dl.textContent = '';
  for (const [k, v] of [['DEEPEST', zoneName(e.best)], ['SURVIVED', fmtTime(e.time)], ['CREDITS', String(Math.round(e.money || 0))]]) {
    const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); dl.append(d);
  }
  const ever = [`${rec.runs || 1} RUN${rec.runs === 1 ? '' : 'S'}`, 'BEST EVER ' + zoneName(rec.bestZone), 'LONGEST ' + fmtTime(rec.longest)];
  card.querySelector('.life').textContent = ever.join(' · ') + '\nNO SAVES. NO CONTINUES. YOU WAKE UP AGAIN.';
  card.querySelector('.life').style.whiteSpace = 'pre-line';
  card.querySelector('button').classList.remove('on'); card.querySelector('.keys').classList.remove('on');
  card.classList.add('on');
  cardUp = true; cardReady = CARD_READY_S;
}

// ---------------------------------------------------------------- the one resume
function addResumeButton(ctx) {
  const snap = ctx.run.resumable();
  const start = document.getElementById('start');
  if (!snap || !start || resumeBtn) return;
  resumeBtn = el('button'); resumeBtn.id = 'resume'; resumeBtn.type = 'button';
  resumeBtn.textContent = 'RESUME RUN';
  const sub = el('small', null, `RUN ${snap.n} · ${zoneName(snap.best)} · ${fmtTime(snap.t)} · ONE RESUME ONLY`);
  resumeBtn.append(sub);
  start.parentNode.insertBefore(resumeBtn, start);
  resumeBtn.onclick = () => ctx.run._main.start(true);
  requestAnimationFrame(() => { if (resumeBtn) resumeBtn.style.opacity = 1; });
}

async function resume(ctx) {
  const { run } = ctx;
  if (resumeBtn) { resumeBtn.remove(); resumeBtn = null; }
  busy = true;
  ctx.controls.lock('run');
  card.classList.add('on', 'resuming');
  card.querySelector('.kick').textContent = 'ONE RESUME · NO MORE THIS RUN';
  card.querySelector('h2').textContent = 'RESUMING';
  card.querySelector('.cause').textContent = '';
  card.querySelector('dl').textContent = '';
  card.querySelector('.life').textContent = '';
  const snap = run._resume();                        // deletes the snapshot: this run can't be resumed again
  if (!snap) { busy = false; card.classList.remove('on', 'resuming'); ctx.controls.unlock('run'); newRun(ctx); return; }
  card.querySelector('.kick').textContent = `RUN ${snap.n} · ONE RESUME · NO MORE THIS RUN`;
  ctx.state.zone = Number.isFinite(snap.zone) ? snap.zone : 5;
  await run._restore();                              // every feature that opted in gets its data back
  run._main.place(snap.player);
  ctx.events.emit('run:resumed', { run: snap.n, seed: snap.seed >>> 0, time: snap.t });
  ctx.controls.unlock('run');
  card.classList.remove('on');
  busy = false;
  setTimeout(() => card && card.classList.remove('resuming'), 1500);
  ctx.hud.toast('RUN RESUMED · THAT WAS ITS ONE RESUME', 4200);
}

// ---------------------------------------------------------------- the snapshot
const where = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, mode: 'fp', torch: false };
function snapshot(ctx) {
  const { player: p, O } = ctx;
  if (!ctx.run.canSnap) return false;
  const at = ctx.state.outback?.interior?.returnPoint ?? ctx.state.driving?.returnPoint ?? p.pos;
  where.x = +(at.x - O.x).toFixed(3); where.y = +(at.y - O.y).toFixed(3); where.z = +(at.z - O.z).toFixed(3);
  where.yaw = +p.yaw.toFixed(4); where.pitch = +p.pitch.toFixed(4); where.mode = p.mode; where.torch = !!p.torchOn;
  return ctx.run._snapshot({ player: { ...where } });
}
