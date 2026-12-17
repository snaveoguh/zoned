import { registerSystem } from '../systems.js';
import { WATER_Y } from '../exterior.js';
import { hunt } from './sharks/hunt.js';
import { reefShark } from './sharks/mesh.js';

registerSystem({
  id: 'sharks',
  init(ctx) {
    const { player: p, state, run, events, sound } = ctx;
    const pursuit = hunt();
    const s = (state.sharks = pursuit.state);
    const panel = ctx.hud.addPanel(document.createElement('div'), { slot: 'bl' });
    panel.style.cssText = 'background:#10171edd;padding:7px 10px;border-left:3px solid currentColor';
    let shark, time, impact;
    function reset() {
      pursuit.reset();
      panel.hidden = true;
      time = impact = 0;
      if (shark) shark.root.visible = false;
    }
    reset();
    const start = events.on('run:started', reset);
    const end = events.on('run:ended', reset);
    this.update = (_, dt) => {
      if (!p.swimming || !run.active) {
        if (s.phase !== 'clear') reset();
        return;
      }
      if (!p.enabled || state.hud?.paused || dt <= 0) return;
      if (!shark) shark = reefShark(ctx);
      const { x, z } = p.pos;
      const outward = state.port?.inside
        ? Math.atan2(x - 640, z - 650)
        : Math.atan2(x - ctx.O.x - 4, z - ctx.O.z - 4);
      const hit = pursuit.step(dt, p.pos, outward);
      time += dt;
      impact -= dt;
      const rushing = s.phase === 'rush';
      if (hit) {
        impact = 1.3;
        sound.burst(165, 0.7, 0.73, 0.82, 'lowpass');
        const fight = state.fight;
        fight.health = Math.max(0, fight.health - 40);
        if (!fight.health) {
          run.end('shark', { text: 'Lost in the flood' });
          return;
        }
      }
      panel.hidden = false;
      const label = impact > 0 ? 'SHARK BITE  ·  ' + state.fight.health + ' HP' :
        rushing ? 'SHARK  ·  SWIM SIDEWAYS NOW' :
        s.phase === 'dive' ? 'GET OUT OF THE WATER' : 'SHARK NEARBY  ·  FIND A WAY OUT';
      if (panel.textContent !== label) {
        panel.style.color = impact > 0 || rushing ? '#ff8564' : '#ffd69a';
        panel.textContent = label;
      }
      shark.root.visible = true;
      shark.root.rotation.y = s.yaw;
      shark.root.position.set(s.x, WATER_Y - 0.19 + s.lift + Math.sin(time * 4) * 0.045, s.z);
      shark.swim(dt, rushing, s.lift);
    };
    this.dispose = () => {
      start();
      end();
      panel.remove();
      shark?.dispose();
    };
  },
});
