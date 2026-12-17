// Good work follows you between districts. Restore the credit source before
// route rebuilds its ledger. Credit the player only when an actual theft occurs.
import { registerSystem } from '../systems.js';
import { coords, shopCentres, streetY } from './route/path.js';

const till = [4, 6, 8, 10, 12];
const mask = (1 << till.length) - 1;
const clamp = (n) => Math.min(100, Math.max(0, n));

registerSystem({
  id: 'respect',
  keys: ['KeyI'],
  init(ctx) {
    const { state, hud, player: p, run } = ctx;
    const panel = hud.addPanel(document.createElement('div'), { slot: 'tr' });
    panel.hidden = true;
    panel.style.cssText =
      'font:600 11px/1.5 monospace;letter-spacing:.065em;padding:6px 10px;background:#071214d9;color:#e8e2d6;max-width:min(70vw,330px)';
    const title = document.createElement('div'),
      bar = document.createElement('div'),
      fill = document.createElement('div'),
      note = document.createElement('div');
    bar.style.cssText =
      'margin:4px 0 2px;height:3px;background:#f0f2ec30;width:154px';
    fill.style.cssText = 'height:100%;transition:width .32s';
    note.style.cssText = 'font-size:11px';
    bar.appendChild(fill);
    panel.append(title, bar, note);
    let score = 50,
      taken = 0,
      reason = '',
      timer = 0,
      painted = -1;
    const jobs = new Set();
    function earn(amount, why = '') {
      if (!Number.isFinite(amount)) return score;
      const prev = score;
      score = clamp(score + Math.round(amount));
      const gain = score - prev;
      if (gain) {
        reason =
          (gain > 0 ? '+' : '') + gain + ' · ' + String(why).toUpperCase();
        timer = 4.2;
      }
      return score;
    }
    state.respect = {
      earn,
      get value() {
        return score;
      },
      get stolen() {
        return taken;
      },
      get earned() {
        return till.reduce((n, val, i) => n + ((taken >> i) & 1) * val, 0);
      },
    };
    function reset() {
      score = 50;
      taken = 0;
      reason = '';
      timer = 0;
      jobs.clear();
    }
    const off = ctx.events.on('run:started', reset);
    const forget = run.persist('respect', {
      get: () => ({ score, taken, jobs: [...jobs] }),
      set(d) {
        reset();
        if (Number.isInteger(d?.score)) score = clamp(d.score);
        if (Number.isInteger(d?.taken) && d.taken >= 0) taken = d.taken & mask;
        if (Array.isArray(d?.jobs))
          for (const id of d.jobs.slice(0, 72))
            if (typeof id === 'string' && id.length < 48) jobs.add(id);
      },
    });
    function credit(id, amount, label) {
      if (jobs.has(id)) return;
      jobs.add(id);
      earn(amount, label);
    }
    // Completed flags are stable in every ledger and can be observed after an
    // interaction without replacing the owner's toast or taking over its E key.
    function observe() {
      if (state.trailTrade?.first === 2) credit('filter', 4, 'Clean water');
      if (state.trailTrade?.second === 2)
        credit('letters', 4, 'Letters delivered');
      if (state.portMarket?.stage === 3) credit('ice', 4, 'Quay delivery');
      if (state.portMarket?.repair === 3) credit('repair', 4, 'Quay repairs');
      state.route?.jobs?.forEach((n, i) => {
        if (n === 3) credit('shop' + i, 5, 'Shop delivery');
      });
      state.towns?.shift?.forEach((n, i) => {
        if (n === 4) credit('town' + i, 3, 'Shift complete');
      });
      state.rebels?.stages?.forEach((n, i) => {
        if (n === 3) credit('crew' + i, 6, 'Low Tide crew');
      });
      state.neighbours?.done?.forEach((id) =>
        credit('local:' + id, 5, 'Neighbour helped'),
      );
    }
    function counter() {
      if (
        !state.route ||
        !run.active ||
        run.dying ||
        !p.enabled ||
        !p.grounded ||
        p.vehicle ||
        p.bicycle ||
        p.skate ||
        state.parkour?.move ||
        state.hud?.paused ||
        state.outback?.active ||
        state.port?.inside ||
        state.lobby?.inside ||
        state.driving?.highway
      )
        return -1;
      const { s, lateral } = coords(p.pos);
      if (
        lateral > -5.62 ||
        lateral < -7.26 ||
        Math.abs(p.pos.y - streetY(p.pos)) > 1.2
      )
        return -1;
      return shopCentres.findIndex((c) => Math.abs(c - s) <= 1.25);
    }
    this.onKey = (_, e) => {
      if (e.code !== 'KeyI' || e.repeat || e.ctrlKey || e.altKey || e.metaKey)
        return false;
      const i = counter();
      if (i < 0 || taken & (1 << i)) return false;
      taken |= 1 << i;
      state.money += till[i];
      earn(-12, 'Robbed a shop');
      hud.toast(
        'Till emptied · +' + till[i] + ' CR · Shopkeeper raised the alarm',
        3500,
      );
      state.route.report();
      return true;
    };
    this.update = (_, dt) => {
      panel.hidden = !state.awake || !run.active || !p.enabled;
      if (!run.active) return;
      observe();
      if (panel.hidden) return;
      if (painted !== score) {
        painted = score;
        title.textContent = 'RESPECT   ' + score + ' / 100';
        fill.style.width = score + '%';
        fill.style.background =
          score < 35 ? '#fc8266' : score >= 70 ? '#8ceac8' : '#e8c37a';
      }
      timer = Math.max(0, timer - dt);
      const i = counter();
      const text =
        i >= 0 && !(taken & (1 << i))
          ? 'I · STEAL ' + till[i] + ' CR · −12 RESPECT · +1 ★'
          : timer > 0
            ? reason
            : i >= 0
              ? 'TILL EMPTY'
              : '';
      if (note.textContent !== text) note.textContent = text;
    };
    this.dispose = () => {
      off();
      forget();
      panel.remove();
      delete state.respect;
    };
  },
});
