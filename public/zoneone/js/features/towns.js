import { registerSystem } from '../systems.js';
import { stops, briefs, points, advance } from './towns/stops.js';
import { office } from './towns/office.js';
registerSystem({
  id: 'towns',
  init(ctx) {
    const { state, player: p, hud } = ctx;
    const shift = stops.map(() => 0);
    const towns = (state.towns = {
      shift,
      get earned() {
        return shift.reduce(
          (sum, phase, i) => sum + (phase === 4 ? briefs[i].fee : 0),
          0,
        );
      },
    });
    const panel = hud.addPanel(document.createElement('div'), { slot: 'tl' });
    panel.style.cssText =
      'padding:7px 11px;background:#0f151ced;border-left:2px solid #ebba76;color:#ffe2a7;font:600 12px/1.6 monospace;white-space:pre-line';
    panel.hidden = true;
    let current,
      site,
      text = '';
    const reset = ctx.events.on('run:started', () => shift.fill(0));
    const unpersist = ctx.run.persist('towns', {
      get: () => shift.slice(),
      set(values) {
        if (
          !Array.isArray(values) ||
          values.length !== shift.length ||
          values.some((n) => !Number.isInteger(n) || n < 0 || n > 4)
        )
          return;
        values.forEach((n, i) => {
          shift[i] = n;
        });
      },
    });
    const local = () => p.pos.clone().sub(site.root.position);
    const task = () => {
      if (
        !current ||
        !site.root.visible ||
        !state.wilds?.inside ||
        state.wilds.interior ||
        state.railway?.riding ||
        !p.enabled ||
        p.vehicle ||
        p.skate ||
        p.bicycle ||
        !ctx.run.active
      )
        return;
      const phase = shift[current.id],
        brief = briefs[current.id];
      const pos = local();
      const d = points.findIndex(
        ([x, z]) => Math.hypot(pos.x - x, pos.z - z, pos.y) < 2.55,
      );
      if (d === 0)
        return [
          0,
          phase === 0
            ? 'Apply for Zone work · ' + brief.fee + ' CR'
            : phase === 3
              ? 'Collect wages'
              : 'Talk to ' + brief.name,
        ];
      if (d === phase) return [d, d === 1 ? brief.first : brief.second];
    };
    this.prompt = () => task()?.[1]?.toUpperCase();
    this.onInteract = () => {
      const hit = task();
      if (!hit) return false;
      const id = current.id,
        b = briefs[id],
        phase = shift[id];
      if (hit[0] === phase || phase === 3) {
        const pay = advance(shift, id);
        if (pay) {
          state.money += pay;
          ctx.events.emit('towns:paid', { id, pay });
        }
      }
      hud.toast(
        (phase === 3 ? '+' + b.fee + ' CR · ' : '') +
          b.name +
          ' — ' +
          [
            b.start,
            b.middle,
            'Come back to the office for your wages.',
            b.end,
            b.end,
          ][hit[0] === 0 && phase > 0 && phase < 3 ? phase - 1 : phase],
        5300,
      );
      return true;
    };
    this.update = (_, dt, time) => {
      const w = state.wilds;
      const stop =
        w?.inside && !w.interior &&
        stops.find((s) => Math.abs(w.x - s.x) <= 2 && Math.abs(w.z - s.z) <= 2);
      if (!stop) {
        if (site) site.root.visible = false;
        panel.hidden = true;
        return;
      }
      if (current !== stop) {
        site?.dispose();
        current = stop;
        site = office(ctx, stop);
      }
      site.root.visible = true;
      site.root.position.copy(w.base);
      site.root.position.x += 36 * (stop.x - w.x);
      site.root.position.z += 36 * (stop.z - w.z);
      const phase = shift[stop.id];
      site.animate(phase, time);
      panel.hidden =
        !!state.railway?.riding || stop.x !== w.x || stop.z !== w.z;
      if (panel.hidden) return;
      const b = briefs[stop.id],
        pos = local(),
        [x, z] = points[Math.min(3, phase)];
      const dx = x - pos.x,
        dz = z - pos.z;
      const turn = Math.atan2(-dx, -dz) - p.yaw;
      const arrow = '↑↖←↙↓↘→↗'[
        ((Math.round((turn * 4) / Math.PI) % 8) + 8) % 8
      ];
      const next =
        stop.name +
        ' · ' +
        b.trade +
        '\n' +
        (phase === 4
          ? 'SHIFT PAID · ' + b.fee + ' CR'
          : arrow +
            ' ' +
            Math.round(Math.hypot(dx, dz)) +
            ' m · ' +
            [
              'Zone job · ' + b.fee + ' CR',
              b.first,
              b.second,
              'Return to ' + b.name,
            ][phase]);
      if (text !== next) panel.textContent = text = next;
    };
    this.dispose = () => {
      site?.dispose();
      panel.remove();
      reset();
      unpersist();
      if (state.towns === towns) delete state.towns;
    };
  },
});
