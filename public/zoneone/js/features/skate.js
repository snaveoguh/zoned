import { registerSystem } from '../systems.js';
import { coords, streetY, length } from './route/path.js';
import { skating } from './skate/motor.js';
import { deck, rider } from './skate/deck.js';

registerSystem({
  id: 'skate',
  keys: ['KeyN'],
  init(ctx) {
    const { player: p, state, hud, events } = ctx;
    const s = (state.skate = { active: false, total: 0 });
    const dash = hud.addPanel(document.createElement('div'), { slot: 'bl' });
    dash.hidden = true;
    hud.addKeyHint('N skate');
    let board;
    const q = p.pos.clone();
    const slope = (yaw) => {
      if (state.wilds?.inside) return 0;
      const h = streetY(p.pos);
      q.copy(p.pos);
      q.x -= 0.45 * Math.sin(yaw);
      q.z -= 0.45 * Math.cos(yaw);
      return (streetY(q) - h) / 0.45;
    };
    function stop() {
      if (board) board.visible = false;
      if (s.active) {
        delete p.skate;
        p.vel.x *= 0.22;
        p.vel.z *= 0.22;
        p.crouch = 0;
      }
      s.active = false;
      s.trick = '';
      s.combo = 0;
      dash.hidden = true;
    }
    const off = events.on('run:started', () => {
      stop();
      s.total = 0;
    });
    const end = events.on('run:ended', stop);
    const block = [
      'KeyB',
      'KeyT',
      'KeyY',
      'KeyR',
      'KeyZ',
      'KeyQ',
      'KeyO',
      'Pad4',
    ];
    this.onKey = (_, e) => {
      if (ctx.state.outback?.active) return false;
      if (s.active && block.includes(e.code)) return true;
      if (
        e.code !== 'KeyN' ||
        e.repeat ||
        !ctx.run.active ||
        !p.enabled ||
        state.hud?.paused
      )
        return false;
      if (s.active) {
        if (p.grounded) stop();
        return true;
      }
      const open = state.wilds?.inside;
      const along = open ? 0 : coords(p.pos).s;
      if (
        !p.grounded ||
        p.bicycle ||
        p.vehicle ||
        state.parkour?.move ||
        state.grapple?.active ||
        state.lobby?.inside ||
        (!open && (along < 4 || along > length)) ||
        Math.abs(p.pos.y - (open ? 3 : streetY(p.pos))) > 0.35
      ) {
        hud.toast(open ? 'Stand on foot to skate' : 'Stand on the crossing on foot to skate', 1900);
        return true;
      }
      board ??= deck(ctx);
      s.active = board.visible = true;
      dash.hidden = false;
      p.skate = {
        tick: skating(p, s, slope, (name, score) => {
          hud.toast(
            score ? name + ' ×' + s.combo + '  +' + score : 'Missed landing',
            1100,
          );
          ctx.sound.burst(score ? 380 : 120, 1, 0.14, 0.16);
        }),
        pose: (parts, model) => rider(p, s, parts, model),
      };
      hud.toast(
        'W push · A/D carve · hold Space and release with A/D or S',
        4200,
      );
      return true;
    };
    this.onInteract = () => {
      if (!s.active) return false;
      hud.toast('Press N to step off before interacting', 1400);
      return true;
    };
    this.update = () => {
      if (!s.active) return;
      if (
        !ctx.run.active ||
        !p.enabled ||
        p.vehicle ||
        p.bicycle ||
        p.swimming ||
        state.lobby?.inside ||
        (state.wilds?.inside
          ? p.pos.y < 2.35
          : p.pos.y < streetY(p.pos) - 0.65 || coords(p.pos).s < 2)
      ) {
        stop();
        return;
      }
      board.position.copy(p.pos);
      board.position.y += 0.081;
      board.rotation.set(
        s.pitch,
        p.yaw + Math.PI + s.spin,
        s.flip - 0.095 * s.lean,
        'YXZ',
      );
      dash.textContent =
        Math.round(p.speed * 3.6) +
        ' KM/H · ' +
        (s.trick || 'N OFF') +
        ' · ' +
        s.total +
        ' PTS';
    };
    this.dispose = () => {
      stop();
      off();
      end();
      dash.remove();
      delete state.skate;
      board?.removeFromParent();
      board?.geometry.dispose();
      board?.material.dispose();
    };
  },
});
