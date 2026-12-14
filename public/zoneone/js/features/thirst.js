// THIRST · the worked example of a ZONE ONE system. Copy its shape (CONTRACT.md has the rules).
//
// You wake up parched: the edges of your vision are grey until you drink from the kitchen sink.
// Everything about that lives in this one file: its state, its HUD panel and CSS, its prompt, its use of E.
// main.js knows nothing about it; the one line in features.js is all that wires it in.
//
//   owns   ctx.state.thirst  0..1, how watered you are (0 parched, 1 fine). Everyone else only reads it.
//          the grey edges of the picture (ctx.post.final.u.thirst)
//   emits  'thirst:drank'
//   stands in for `missions`: it sets the first two objective lines only while that feature isn't live
//   off    ?off=thirst
import * as THREE from 'three';
import { registerSystem } from '../systems.js';
import { SINK } from '../build.js';

const DRINK_S = 2.6;                                           // how long a drink takes
const CSS = `
  #thirst { width: 160px; font-size: 11px; letter-spacing: .14em; opacity: .85 }
  #thirst .bar { height: 3px; background: rgba(255,255,255,.15); margin-top: 6px; }
  #thirst .bar i { display: block; height: 100%; width: 20%; background: #7fb9d6; transition: width .8s; }`;

// Module state: one player, one sink. Vectors are made once: nothing is allocated per frame.
const sinkW = new THREE.Vector3();                             // the sink, world space
let drank = false, drinking = 0, shownPct = -1;
let panel = null, bar = null, style = null, water = null, offAwake = null, thirstU = null, objTimer = 0;

// The objective line is the `missions` feature's once that is live (CONTRACT.md "Shared state and events").
// Until then this file stands in. Asked at the moment of use, never in init: missions may start after us.
const objective = (ctx, text) => { if (!ctx.systems.live('missions')) ctx.hud.setObjective(text); };

registerSystem({
  id: 'thirst',

  // Once, after the first GI bake. The level and the player exist; nothing has been drawn for the player yet.
  init(ctx) {
    const { O, hud } = ctx;
    sinkW.set(O.x + SINK.x, O.y + SINK.y, O.z + SINK.z);       // flat-local metres + the flat's origin = world
    water = ctx.level.sinkWater;                               // the level's own mesh: we only move it
    thirstU = ctx.post.final.u.thirst;
    // the HUD panel: our own markup and CSS, stacked in the bottom-left corner
    style = hud.addStyle(CSS);
    panel = document.createElement('div');
    panel.id = 'thirst';
    panel.innerHTML = 'THIRST<div class="bar"><i id="thirstbar"></i></div>';
    bar = panel.querySelector('i');
    hud.addPanel(panel, { slot: 'bl' });
    // the first objective, the moment you can move
    offAwake = ctx.events.on('player:awake', () => objective(ctx, 'You need water. Try the kitchen sink.'));
    // (Nothing is saved: the demo starts thirsty every time. To keep something across visits:
    //  ctx.save.set('thirst', { drank }) when it changes, ctx.save.get('thirst', {}) here.)
  },

  // The label beside [E], asked every frame. Return the same string each time (no building strings per frame).
  prompt(ctx) {
    return ctx.player.enabled && !drank && ctx.inReach(sinkW) ? 'DRINK' : null;   // within reach and looking at it
  },

  // E / gamepad A. True only when the press was ours, so another system can have it otherwise. Not while
  // the player doesn't have the controls (the wake-up, somebody's dialogue): the same test as prompt().
  onInteract(ctx) {
    if (drank || !ctx.player.enabled || !ctx.inReach(sinkW)) return false;
    drank = true; drinking = DRINK_S;
    ctx.sound.gulp();
    ctx.hud.toast('IT TASTES OF PIPES AND PENNIES', 4000);
    objTimer = setTimeout(() => objective(ctx, 'Look around. Find out who else has been sleeping here.'), 3200);
    ctx.events.emit('thirst:drank');
    return true;
  },

  // Every frame, after the player and the camera are placed and before the frame is drawn.
  update(ctx, dt) {
    const { state } = ctx;
    if (state.hud?.paused) return;                             // paused: every sim skips its work (dt is 0 then)
    if (drinking > 0) {
      drinking -= dt;
      state.thirst = Math.min(1, state.thirst + dt * 0.35);
      if (water) water.position.y = Math.max(ctx.O.y + 0.675, water.position.y - dt * 0.012);    // the sink empties
      ctx.camera.position.y -= Math.sin(Math.min(1, (DRINK_S - drinking) / DRINK_S) * Math.PI) * 0.25;   // you bend to it
    }
    const pct = Math.round(state.thirst * 100);
    if (pct !== shownPct) { shownPct = pct; bar.style.width = pct + '%'; }     // touch the DOM only on a change
    thirstU.value = drank ? Math.max(0, thirstU.value - dt * 0.3) : 0.75;      // grey edges until you drink
  },

  // Take everything back out (also runs if this system is switched off after throwing).
  dispose() {
    clearTimeout(objTimer);
    if (offAwake) offAwake();
    if (panel) panel.remove();
    if (style) style.remove();
    if (thirstU) thirstU.value = 0;
    panel = bar = style = offAwake = null;
  },
});
