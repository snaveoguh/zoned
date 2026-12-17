import { chain } from './player/combo.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import {
  depots,
  isQuarter,
  buildPath,
  point, streetY,
  coords,
  gates,
  length,
} from './route/path.js';
import { districts, shops } from './route/districts.js';
import { people } from './route/people.js';
import { dialogue } from './route/speech.js';
import { fees, items, halls, economy, tolls } from './route/economy.js';

function salvage(caches, root) {
  const transforms = [],
    o = new T.Object3D();
  for (const c of caches) {
    const origin = point(c.s, c.lane);
    function part(x, y, z, w, h, d, tint) {
      o.position.copy(origin).add(new T.Vector3(x, y, z));
      o.scale.set(w, h, d);
      o.updateMatrix();
      transforms.push([o.matrix.clone(), new T.Color(...tint)]);
    }
    part(0, 0.23, 0, 0.68, 0.46, 0.49, [0.062, 0.043, 0.022]);
    part(0, 0.47, 0, 0.71, 0.08, 0.52, [0.17, 0.096, 0.027]);
    for (const x of [-0.22, 0.22])
      part(x, 0.27, 0, 0.044, 0.5, 0.54, [0.014, 0.028, 0.031]);
    part(0, 0.36, 0, 0.76, 0.048, 0.55, [2, 0.72, 0.06]);
    part(0, 0.57, 0, 0.25, 0.05, 0.04, [2, 0.72, 0.06]);
  }
  const batch = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    transforms.length,
  );
  batch.name = 'Salvage';
  transforms.forEach(([m, c], i) => {
    batch.setMatrixAt(i, m);
    batch.setColorAt(i, c);
  });
  root.add(batch);
  return () => {
    const off = new T.Matrix4().makeScale(0, 0, 0);
    transforms.forEach(([m], i) =>
      batch.setMatrixAt(i, caches[Math.floor(i / 6)].taken ? off : m),
    );
    batch.instanceMatrix.needsUpdate = true;
  };
}

registerSystem({
  id: 'route',
  keys: ['KeyQ', 'KeyU'],
  init(ctx) {
    const { player: p, state, hud, events } = ctx,
      root = new T.Group();
    root.name = 'Road to the Lens';
    const road = buildPath(ctx, root),
      district = districts(ctx, root),
      crowd = people(ctx, root);
    let portContact, roofContact;
    const combo = chain((beat, style) => {
      if (state.wilds?.inside) return !state.wilds.interior && !!state.streetHit?.(beat, style);
      const roof = !!state.robodog?.onRoof?.();
      if (state.outback?.active && !roof) return state.outback.strike(beat,style);
      if (beat === 1) roofContact = roof;
      else if (roof !== roofContact) return false;
      if (roof) return state.robodog.strike(beat, style);
      const port = !!state.port?.inside;
      if (beat === 1) portContact = port;
      else if (port !== portContact) return false;
      return port ? !!state.port.strike?.(beat, style) : crowd.attack(beat, style);
    });
    hud.addKeyHint('Q chain · U guard');
    const money = economy(gates),
      refresh = salvage(money.caches, root);
    const info = (state.route = {
      combo: combo.state,
      report: crowd.report,
      s: 0,
      paid: 0,
      arrived: false,
      hostiles: crowd.hostiles,
    });
    const panel = hud.addPanel(document.createElement('div'), { slot: 'tr' });
    panel.style.cssText =
      'color:#ffe8ca;font:600 12px/1.65 monospace;letter-spacing:.05em;white-space:pre-line;padding:8px 12px;background:#090f13cc;border-left:2px solid #e59b50;text-shadow:0 1px 3px #000';
    root.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
    ctx.scene.add(root);
    const speech = dialogue(ctx);
    state.voices = speech;
    info.jobs = money.jobs;
    let seen = false,
      last = '';
    function reset() {
      speech.stop();
      money.reset();
      combo.reset();
      refresh();
      seen = false;
      info.arrived = false;
      info.paid = 0;
      crowd.reset();
      gates.forEach((_, i) => road.setGate(i, false));
    }
    // Isolated link for art review. Normal runs always start at the flat.
    let preview =
      ctx.params?.get('save') === '0' && ['park', 'lens'].includes(ctx.params?.get('tour'));
    const off = events.on('run:started', reset);
    const unpersist = ctx.run.persist('route', {
      get: () => ({
        ...money.snapshot(),
        losses: crowd.hostiles.map((a) => [a.loot, a.done]),
        stars: state.wanted,
        arrived: info.arrived,
      }),
      set(data) {
        const earnings = (state.neighbours?.earned || 0) + (state.portMarket?.earned || 0) + (state.rebels?.earned || 0) + (state.towns?.earned || 0) + (state.trailTrade?.earned || 0) + (state.outback?.cottageEarnings || 0) + (state.respect?.earned || 0) + (state.foldJobs?.earned || 0);
        if (!money.restore(data, state, earnings)) return;
        if (state.lobby?.paid) state.money = Math.max(0, state.money - 2);
        if (
          Array.isArray(data.losses) &&
          data.losses.length === crowd.hostiles.length
        ) {
          crowd.hostiles.forEach((a, i) => {
            const entry = data.losses[i];
            const loss = entry?.[0];
            if (
              Number.isInteger(loss) &&
              loss >= 0 &&
              loss <= (a.guard ? 3 : 2) &&
              loss <= state.money
            ) {
              a.loot = loss;
              a.done = entry[1] === true || loss > 0;
              state.money -= loss;
            }
          });
        }
        info.paid = money.paid;
        info.arrived = data.arrived === true;
        crowd.resume(data.stars);
        gates.forEach((_, i) => road.setGate(i, i < money.paid));
        refresh();
      },
    });
    const here = () => !state.outback?.active && p.enabled && Math.abs(p.pos.y - streetY(p.pos)) < 1.75;
    const demand = i => money.hasFavour(state)
      ? 'CALL IN A FAVOUR · CROSS FREE'
      : 'BRIBE PATROL · ' + tolls[i] + ' CR';
    function nearby() {
      if (state.port?.inside || !here()) return null;
      const { s, lateral } = coords(p.pos);
      if (s < 0 || s > length + 1) return null;
      if (p.vehicle) {
        const i = money.paid;
        return i < 4 && Math.abs(gates[i] - s) < 2.9
          ? { gate: i, text: demand(i) }
          : null;
      }
      const shop = shops.find((k) => Math.abs(k.s - s) < 1.6 && lateral < -3.9);
      const j = depots.findIndex(
        (c) => Math.abs(c - s) < 1.75 && lateral > 9.65,
      );
      if (j >= 0 && money.jobs[j] < 2)
        return {
          pickup: j,
          text:
            'COLLECT ' +
            items[j].toUpperCase() +
            ' · ' +
            shops[j].name.toUpperCase(),
        };
      if (shop) {
        const n = shops.indexOf(shop);
        return {
          shop,
          text:
            money.jobs[n] === 2
              ? 'DELIVER ' + items[n].toUpperCase() + ' · +' + fees[n] + ' CR'
              : money.jobs[n] < 2
                ? 'ASK ABOUT WORK · ' + fees[n] + ' CR'
                : shop.prompt.toUpperCase(),
        };
      }
      const i = money.paid;
      if (i < 4 && Math.abs(gates[i] - s) < 2.9)
        return { gate: i, text: demand(i) };
      const c = money.caches.find(
        (k) => !k.taken && Math.hypot(k.s - s, k.lane - lateral) < 2.35,
      );
      if (c) return { c, text: 'SELL SALVAGE · +' + c.value + ' CR' };
      const text = crowd.prompt();
      return text ? { text } : null;
    }
    this.prompt = () => nearby()?.text || null;
    this.onInteract = () => {
      const a = nearby();
      if (!a) return false;
      if (a.pickup != null) {
        const j = a.pickup;
        if (!money.collect(j)) return false;
        ctx.sound.burst(870, 6, 0.09, 0.15);
        hud.toast(
          'Collected ' + items[j] + ' · Return to ' + shops[j].name,
          3100,
        );
      } else if (a.c) {
        if (money.take(a.c, state)) {
          refresh();
          ctx.sound.burst(980, 8, 0.07, 0.15);
          hud.toast('Salvage sold · +' + a.c.value + ' CR', 1500);
        }
      } else if (a.gate != null) {
        if (money.pay(a.gate, state)) {
          road.setGate(a.gate, true);
          info.paid = money.paid;
          ctx.sound.burst(160, 3, 0.45, 0.32);
          hud.toast('Gate released · Zone ' + (4 - a.gate), 2100);
        } else
          hud.toast(
            'Short ' +
              (tolls[a.gate] - state.money) +
              ' CR · Help a neighbour to cross free',
            2200,
          );
      } else if (a.shop) {
        const j = shops.indexOf(a.shop),
          result = money.visit(j, state);
        const vendor = result + (5 - j);
        speech.speak({ vendor, position: point(a.shop.s, -6) });
        hud.toast(
          (result === 'd' ? '+' + fees[j] + ' CR' : a.shop.name) +
            ' · ' +
            (speech.lines[vendor] || 'Keep moving towards the Lens.'),
          3800,
        );
      } else return crowd.interact();
      return true;
    };
    const free = () => ctx.run.active && !ctx.run.dying && !state.outback?.fall && ((state.outback?.active || state.port?.inside || state.robodog?.onRoof?.()) ? p.enabled : here()) &&
      p.grounded && !p.vehicle && !p.bicycle && !p.skate && !state.parkour?.move &&
      !state.lobby?.inside && !state.hud?.paused &&
      !['drink', 'pet'].includes(state.worker?.action);
    this.onKey = (_, e) => {
      if (e.repeat || !free()) return false;
      if (e.code === 'KeyU') return combo.guard();
      if (e.code !== 'KeyQ') return false;
      const k = p.keys;
      combo.press(k.KeyA ? 'left' : k.KeyD ? 'right' : k.KeyW ? 'rise' : 'straight');
      return true;
    };
    this.update = (_, dt, time) => {
      if (dt > 0 && !state.hud?.paused) {
        if ((combo.state.beat || combo.state.guard) && !free()) {
          combo.clearBeat();
          combo.state.guard = 0;
        }
        combo.advance(dt);
      }
      if (state.outback?.active || state.port?.inside || state.driving?.network) {
        panel.hidden = true;
        speech.update();
        crowd.tickWanted(dt);
        return;
      }
      if (preview && ctx.run.active && (p.enabled || state.lobby?.inside) && state.awake) {
        preview = false;
        const tower = ctx.params.get('tour') === 'lens';
        for (let i = 0; i < (tower ? 4 : 2); i++) {
          for (const c of money.caches)
            if (c.s < gates[i] && c.s >= gates[i] - 19) money.take(c, state);
          if (money.pay(i, state)) road.setGate(i, true);
        }
        info.paid = money.paid;
        refresh();
        seen = true;
        if (tower) {
          info.arrived = true;
          info.s = length;
          panel.hidden = true;
          return;
        }
        p.pos.copy(point(1490));
        p.vel.set(0, 0, 0);
        p.yaw = 1.925;
        p.pitch = -0.04;
        p.grounded = true;
        hud.toast('RAIN GARDENS · B to ride · V to change view', 4500);
      }
      if (state.lobby?.inside || state.driving?.highway) {
        panel.hidden = true;
        return;
      }
      road.update();
      const { s, lateral } = coords(p.pos);
      if (state.driving?.spine) {
        // In-car transponder uses the same one-shot salvage and patrol ledger as walkers.
        const i = money.paid;
        if (i < gates.length && Math.abs(lateral) < 4) {
          for (const cache of money.caches) {
            if (!cache.taken && Math.abs(cache.s - s) < 3.5 && money.take(cache, state)) refresh();
          }
          if (s >= gates[i] - 3.6 && money.pay(i, state)) {
            road.setGate(i, true);
            info.paid = money.paid;
            hud.toast('Patrol paid · Zone ' + (4 - i), 1800);
          }
        }
      }
      const active =
        (state.driving?.spine || p.pos.y >= 62.5) &&
        (state.driving?.spine || p.pos.y < 66) &&
        s > -0.25 &&
        (Math.abs(lateral) < 13 || isQuarter(s));

      speech.update();
      info.s = s;
      district(s, money.jobs);
      crowd.update(dt, time);
      const roof =
        p.pos.y >= 62.55 && p.pos.y < 66 && p.pos.x >= -0.3 && p.pos.x < 14;
      const visible = (active || roof) && ctx.run.active;
      panel.hidden = !visible;
      if (!visible) return;
      if (!seen) {
        hud.toast('West exit · Take side streets to avoid patrols', 3900);
        seen = true;
      }
      state.zone = money.zone(s);
      const i = money.paid;
      const fare = tolls[i] || 0;
      info.favour = money.hasFavour(state);
      const shop = shops.find((k) => Math.abs(k.s - s) < 12);
      const dist = Math.ceil((gates[i] ?? length) - s);
      if (s >= length - 5 && !info.arrived) {
        info.arrived = true;
        events.emit('lens:arrived');
        hud.toast('ZONE 1 · You reached the Lens', 4000);
      }
      const guidance = !active
        ? 'WEST BRIDGE  ·  LENS'
        : shop
          ? shop.name + '  ·  SIDE SHOP'
          : i < 4
            ? (info.favour ? 'FAVOUR · FREE' : 'BRIBE ' + fare + ' CR') + '  ·  ' + dist + ' M'
            : 'LENS  ·  ' + Math.max(0, dist) + ' M';
      const j = depots.findIndex(
        (c, n) => n <= money.paid && Math.abs(s - c) < 48,
      );
      const work =
        j < 0
          ? ''
          : money.jobs[j] === 2
            ? 'RETURN ' +
              items[j].toUpperCase() +
              ' · ' +
              shops[j].name.toUpperCase() +
              ' · ' +
              Math.ceil(Math.hypot(s - shops[j].s, lateral + 5)) +
              ' M'
            : money.jobs[j] === 1
              ? 'COLLECT ' +
                items[j].toUpperCase() +
                ' · ' +
                halls[j].toUpperCase() +
                ' · ' +
                Math.ceil(Math.hypot(s - depots[j], lateral - 11)) +
                ' M'
              : money.jobs[j] === 0
                ? shops[j].name.toUpperCase() +
                  ' · JOB ' +
                  fees[j] +
                  ' CR · ' +
                  Math.ceil(Math.hypot(s - shops[j].s, lateral + 5)) +
                  ' M'
                : '';
      const label =
        'ZONE ' +
        state.zone +
        (p.vehicle ? '   T · EXIT' : s >= 5 ? '   B · HOVERBOARD' : '') +
        '   ' +
        state.money +
        ' CR   ' +
        '★'.repeat(state.wanted) +
        '☆'.repeat(5 - state.wanted) +
        '\n' +
        (s >= 1360 && s <= 1640 ? 'ZONE 3  ·  RAIN GARDENS' : work || guidance);
      if (last !== label) {
        panel.textContent = last = label;
      }
    };
    this.dispose = () => {
      speech.dispose();
      unpersist();
      off();
      panel.remove();
      district.dispose();
      road.dispose();
      crowd.dispose();
      root.removeFromParent();

      const resources = new Set();
      root.traverse((m) => {
        if (m.geometry) resources.add(m.geometry);
        if (m.material) resources.add(m.material);
        if (m.isInstancedMesh) resources.add(m);
      });
      for (const r of resources) r.dispose();
      delete state.route;
      delete state.voices;
    };
  },
});
