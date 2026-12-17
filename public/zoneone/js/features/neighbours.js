import { registerSystem } from '../systems.js';
import { point, streetY, coords, gates, shopCentres } from './route/path.js';
import { districts, jobs, ledger } from './neighbours/jobs.js';
import { street } from './neighbours/block.js';

const distance = ([a, b], s, l) => Math.hypot(a - s, b - l);
function guide(j, info, p, s, l) {
  const [a, b] = info.target;
  let next = info.target;
  // Route around solid blocks via a feeder alley before turning to the target.
  if (Math.abs(a - s) > 1.8 && Math.abs(l - b) > 1.75) {
    const lane = Math.round(l / 14) * 14;
    if (Math.abs(l - lane) <= 1.9) next = [a, lane];
    else if (Math.abs(b) % 14 === 0) next = [s, b];
    else next = [s, Math.sign(b) * 14];
  }
  const delta = point(...next).sub(p.pos);
  const angle = Math.atan2(-delta.x, -delta.z) - p.yaw;
  const i = (8 + (Math.round((angle * 4) / Math.PI) % 8)) % 8;
  const arrow = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][i];
  const clue = info.ready
    ? 'Return to ' + j.name
    : j.kind === 'relay'
      ? 'Order  ' + j.sequence.map((n) => n + 1).join(' → ')
      : j.kind === 'search'
        ? 'Copper bands  ×' + (j.match || 3)
        : j.kind === 'rush'
          ? j.stops[0].label + ' · ' + Math.ceil(info.remaining) + ' s'
          : j.stops.find((_, k) => !info.used.includes(k)).label;
  return (
    j.title.toUpperCase() +
    '  ·  ' +
    j.pay +
    ' CR\n' +
    arrow +
    '  ' +
    Math.ceil(distance(next, s, l)) +
    ' m  ·  ' +
    clue +
    '\nJ  ·  Leave job'
  );
}
registerSystem({
  id: 'neighbours',
  keys: ['KeyJ', 'Pad5'],
  init(ctx) {
    districts(gates);
    const { state, hud, player: p, events, run } = ctx;
    const work = ledger(),
      info = (state.neighbours = work.info);
    const actors = street(ctx, info);
    const panel = hud.addPanel(document.createElement('div'), { slot: 'tl' });
    panel.style.cssText =
      'font:600 12px/1.55 monospace;white-space:pre-line;letter-spacing:.035em;color:#d2fbeb;border-left:2px solid #7cd5bd;padding:8px 12px;background:#071416df;max-width:42vw;';
    panel.hidden = true;
    const off = events.on('run:started', work.reset);
    const unpersist = run.persist('neighbours', {
      get: work.snapshot,
      set: work.restore,
    });
    const onDeck = () =>
      !state.outback?.active &&
      p.enabled &&
      run.active &&
      !run.dying &&
      Math.abs(p.pos.y - streetY(p.pos)) < 1.24;
    function nearby() {
      if (!onDeck() || p.bicycle || p.vehicle) return null;
      const { s, lateral: l } = coords(p.pos);
      const j = work.active();
      if (j)
        for (const [n, stop] of j.stops.entries()) {
          if (info.ready || (info.used.includes(n) && j.kind !== 'relay'))
            continue;
          if (distance(stop.at, s, l) <= 1.87)
            return { j, n, label: stop.label.toUpperCase() };
        }
      const k = jobs.find((q) => distance(q.at, s, l) <= 1.93);
      if (!k) return null;
      const name = k.name.toUpperCase();
      const label =
        info.done.includes(k.id) || (j && k !== j)
          ? 'TALK · ' + name
          : !j
            ? name + ' · ' + k.title.toUpperCase() + ' · ' + k.pay + ' CR'
            : info.ready
              ? 'CLAIM ' + k.pay + ' CR · ' + name
              : 'ASK ' + name;
      return { j: k, label };
    }
    this.prompt = () => nearby()?.label || null;
    this.onInteract = () => {
      const a = nearby();
      if (!a) return false;
      const { j, n } = a;
      let line;
      if (n != null) {
        line = work.use(n);
        ctx.sound.burst(info.ready ? 1050 : 520, 5, 0.15, 0.13);
      } else if (work.finish(j, state)) {
        line =
          '+' +
          j.pay +
          ' CR · ' +
          j.thanks +
          (state.route?.paid < 4 ? ' · One free crossing' : '');
        ctx.sound.burst(840, 7, 0.16, 0.15);
        events.emit('neighbours:paid', { id: j.id, pay: j.pay });
      } else if (info.done.includes(j.id)) line = j.thanks;
      else if (info.active && info.active !== j.id)
        line = 'Finish ' + work.active().title + ' or press J to leave it.';
      else {
        work.start(j);
        line = j.name + ' · ' + j.brief;
      }
      hud.toast(line, 4200);
      return true;
    };
    this.onKey = (_, e) => {
      if (
        !['KeyJ', 'Pad5'].includes(e.code) ||
        e.repeat ||
        !p.enabled ||
        !info.active
      )
        return false;
      work.clear();
      hud.toast('Job left · Ask again to restart', 2100);
      return true;
    };
    let tour = ctx.params?.get('tour') === 'shop' && ctx.params?.get('save') === '0';
    this.update = (_, dt, time) => {
      if (tour && state.awake && run.active && p.enabled) {
        tour = false;
        p.pos.copy(point(shopCentres[0], -7.05));
        p.vel.set(0, 0, 0);
        p.grounded = true;
        const d = point(shopCentres[0], -9.32).sub(p.pos);
        p.yaw = Math.atan2(-d.x, -d.z);
        p.pitch = -0.10;
        p.placeCamera(.25);
      }
      const { s, lateral: l } = coords(p.pos);
      actors.update(time, s, l);
      if (run.active && work.tick(dt))
        hud.toast('Time ran out · Ask for another run', 2400);
      panel.hidden = true;
      if (!onDeck() || p.bicycle || p.vehicle) return;
      let text = '';
      const j = work.active();
      if (j) text = guide(j, info, p, s, l);
      else {
        let best = 27;
        for (const k of jobs) {
          if (info.done.includes(k.id)) continue;
          const d = distance(k.at, s, l);
          if (d >= best) continue;
          best = d;
          const v = point(...k.at).sub(p.pos);
          const side = Math.cos(p.yaw) * v.x - Math.sin(p.yaw) * v.z;
          const forward = -Math.sin(p.yaw) * v.x - Math.cos(p.yaw) * v.z;
          const arrow =
            Math.abs(side) > Math.abs(forward)
              ? side > 0
                ? '→'
                : '←'
              : forward > 0
                ? '↑'
                : '↓';
          text =
            'LOCAL WORK  ·  ' +
            info.done.length +
            '/' +
            jobs.length +
            '\n' +
            arrow +
            '  ' +
            k.name +
            '  ·  ' +
            Math.ceil(best) +
            ' m  ·  ' +
            k.pay +
            ' CR';
        }
      }
      if (text) {
        if (panel.textContent !== text) panel.textContent = text;
        panel.hidden = false;
      }
    };
    this.dispose = () => {
      off();
      unpersist();
      actors.dispose();
      panel.remove();
      delete state.neighbours;
    };
  },
});
