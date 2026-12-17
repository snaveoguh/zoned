import { registerSystem } from '../systems.js';

// Eyelids close more quickly than they open. Delay until the initial fade
// has lifted enough for the player to see the room.
const blinks = [
  [1.81, 0.1, 0.32],
  [2.46, 0.087, 0.2],
  [4.67, 0.083, 0.16],
];
const ease = (x) => x * x * (3 - 2 * x);
export function closure(time) {
  for (const [start, down, up] of blinks) {
    const t = time - start;
    if (t >= 0 && t < down + up)
      return ease(t < down ? t / down : 1 - (t - down) / up);
  }
  return 0;
}

registerSystem({
  id: 'waking',
  init(ctx) {
    const { player: p, state, params, run, events, hud } = ctx;
    const panel = hud.addPanel(document.createElement('div'), { slot: 'free' });
    panel.id = 'waking-lids';
    panel.style.cssText =
      'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:4';
    const layers = [0, 1].map((bottom) => {
      const lid = document.createElement('div');
      lid.style.cssText =
        'position:absolute;left:-20%;width:140%;height:82%;border-radius:50%;background:radial-gradient(ellipse,#060405 47%,#0c0708fa 62%,#140e1000 71%);' +
        (bottom ? 'bottom:-39%' : 'top:-12%');
      panel.appendChild(lid);
      return lid;
    });
    let pending = false,
      elapsed = 0,
      travel = 0;
    const stop = () => {
      pending = false;
      panel.hidden = true;
    };
    stop();
    const start = () => {
      stop();
      elapsed = travel = 0;
      pending =
        !p.reducePan &&
        params.get('wake') !== '0' &&
        !params.has('tour') &&
        p.mode === 'fp';
    };
    const off = [
      events.on('run:started', start),
      events.on('run:resumed', stop),
      events.on('run:ended', stop),
    ];
    this.onKey = (_, e) => {
      if (e.code === 'KeyV' || e.code === 'Pad3') stop();
      return false;
    };
    this.update = (_, dt) => {
      if (!pending || !dt) return;
      if (
        !run.active ||
        p.mode !== 'fp' ||
        p.reducePan ||
        p.bicycle ||
        p.skate ||
        p.vehicle ||
        p.swimming ||
        state.parkour?.move
      )
        return stop();
      if (!state.awake) {
        elapsed += dt;
        const blink = closure(elapsed);
        panel.hidden = blink === 0;
        if (blink) {
          layers[0].style.transform = 'translateY(' + -86 * (1 - blink) + '%)';
          layers[1].style.transform = 'translateY(' + 54 * (1 - blink) + '%)';
        }
        return;
      }
      panel.hidden = true;
      if (!p.enabled || !p.grounded || p.speed < 0.25) return;
      travel += p.speed * dt;
      if (travel < 0.36) return;
      stop();
      // The existing player motor eases the offset and retracts at walls.
      p.mode = 'tp';
      document.getElementById('mode').textContent = 'THIRD PERSON';
      hud.toast('Press V to return to first person', 3900);
    };
    this.dispose = () => {
      off.forEach((f) => f());
      panel.remove();
    };
  },
});
