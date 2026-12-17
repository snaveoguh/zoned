import { eastRoad, fork } from './outback/east.js';
import * as spine from './outback/viaduct.js';
import { interiors } from './outback/interiors.js';
import { sunhouse } from './outback/sunhouse.js';
import { steam } from './outback/steam.js';
import { neon } from './outback/neon.js';
import { horizon } from './outback/horizon.js';
import { air } from './outback/air.js';
import { hounds } from './outback/hounds.js';
import { patrons } from './outback/patrons.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { trail } from './outback/trail.js';
import { settlement } from './outback/settlement.js';
import { encounters } from './outback/events.js';

registerSystem({
  id: 'outback',
  init(ctx) {
    const { player: p, scene, state, params, O } = ctx;
    const reduced = globalThis.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const tour = params.get('tour');
    if ((tour && tour !== 'village') || params.get('start') === 'city') return;
    const root = new T.Group();
    root.name = 'Kilima';
    root.position.copy(O);
    root.position.y -= 0.04;
    scene.add(root);
    const link = spine.viaduct(ctx);
    const eastern = eastRoad(ctx);
    const removeClock = sunhouse(ctx, root);
    const valley = trail(ctx, root),
      village = settlement(ctx, root);
    const trade = encounters(ctx, root);
    const area = (state.outback = {
      active: true,
      dusk: !params.has('city'),
      huts: village.huts,
    });
    const rooms = interiors(ctx, root, village.huts, {
      earn: (amount, reason) => state.respect?.earn(amount, reason),
    });
    ctx.hud.addKeyHint?.('[ ] camera distance · V bodycam · B hoverboard');
    const vapour = area.dusk ? steam(ctx, root) : null;
    const skyline = horizon(ctx, root),
      signs = area.dusk ? neon(ctx, root) : null;
    const weather = air(ctx, root),
      bar = patrons(ctx, root),
      pack = hounds(ctx, root);
    area.strike = pack.strike;
    area.fall = 0;
    let recovery = 0;
    area.trip = () => {
      if (
        !area.active ||
        !p.enabled ||
        !p.grounded ||
        state.parkour?.move ||
        recovery > 0
      )
        return;
      area.fall = 1.65;
      recovery = 6;
      p.vel.set(0, 0, 0);
    };
    const ground = root.position.y;
    const box = (x, z, w, d, h, base = 0) =>
      new T.Box3(
        new T.Vector3(x - w / 2, ground + base, z - d / 2),
        new T.Vector3(x + w / 2, ground + h, z + d / 2),
      );
    const local = [
      box(5, -113, 152, 304, 0, -1),
      box(-70, -113, 2, 304, 20),
      box(80, -113, 2, 304, 20),
      box(5, 36, 152, 2, 20),
      box(5, -264, 152, 2, 20),
      box(1.3, -23.7, 3.3, 1.86, 2.9),
      box(1.3, -244, 3.3, 1.86, 2.9),
      box(0, -125, 2.35, 2.6, 2.4),
      box(9, -24, 4, 0.65, 1.05),
      box(9, -26.78, 4.4, 0.16, 3.1),
      ...[6.95, 11.05].map((x) => box(x, -25.3, 0.16, 2.6, 2.4)),
      ...[7.55, 10.45].map((x) => box(x, -23.2, 0.52, 0.52, 1.4)),
      ...village.huts.flatMap(({ x, z, w, d, roof, tank }) => {
        const body = box(x, z, w, d, roof ?? 3.1);
        body.mantle = !!roof;
        return tank == null
          ? [body]
          : [body, box(tank, z, 1.54, 1.54, roof + 1.39, roof)];
      }),
    ];
    area.solids = local;
    let original,
      street,
      count,
      preview = tour === 'village' && params.get('save') === '0';
    const height = (q) =>
      q.x >= 0 && q.x <= 13 && q.z >= 0 && q.z <= 9 && q.y > O.y + 2
        ? O.y + 2.75
        : ground;
    function activate(active) {
      root.visible = area.active = active;
      recovery = area.fall = state.tipsy = 0;
      if (!active) weather.home();
      if (!active && original) {
        p.col = original;
        p.streetY = street;
        original = null;
        ctx.camera.layers.enable(ctx.layers.EXTERIOR);
      }
    }
    const off = ctx.events.on('run:started', () => activate(true));
    const forget = ctx.run.persist('outback', {
      get: () => ({ crossed: !area.active }),
      set: (data) => activate(data?.crossed !== true),
    });
    const gate = () =>
      p.enabled && p.grounded && Math.abs(p.pos.x - 5) < 5 && p.pos.z < -257;
    this.prompt = () =>
      area.active && !area.fall && !p.vehicle
        ? rooms.inside
          ? rooms.prompt()
          : gate()
            ? 'SUN GATE · ENTER THE FOLD'
            : rooms.prompt() || bar.prompt() || trade.prompt()
        : null;
    this.onInteract = () => {
      if (!area.active || p.vehicle) return false;
      if (area.fall) return true;
      if (rooms.interact()) return true;
      if (!gate()) return bar.interact() || trade.interact();
      const fold = ctx.systems.get('wilds');
      if (!fold?.arriveByRail) return false;
      activate(false);
      fold.arriveByRail({ x: 0, z: 0 });
      return true;
    };
    this.update = (_, dt, time) => {
      const east = state.driving?.network === 'east';
      const onRoad = east || state.driving?.spine;
      const s = east ? fork + state.driving.s : state.driving?.s;
      if (onRoad && s < spine.join !== area.active) activate(s < spine.join);
      if (!area.active) {
        root.visible = !!onRoad && s < spine.join + 85;
        if (root.visible) weather.hide();
        return;
      }
      if (onRoad && s > spine.gate)
        ctx.camera.layers.enable(ctx.layers.EXTERIOR);
      if (rooms.inside) {
        rooms.update(dt, time);
        return;
      }
      if (preview && state.awake && ctx.run.active && p.enabled) {
        preview = false;
        p.mode = 'tp';
        document.getElementById('mode').textContent = 'THIRD PERSON';
        ctx.hud.toast('[ ] camera distance · V bodycam · B hoverboard', 3900);
        p.pos.set(5, ground, -17.25);
        p.vel.set(0, 0, 0);
        p.yaw = p.pitch = 0;
        p.grounded = true;
        if (state.maya) state.maya.roof = true;
        scene
          .getObjectByName('Maya')
          ?.position.copy(p.pos)
          .add(new T.Vector3(0.5, 0.008, 0.5));
      }
      if (
        state.port?.inside ||
        state.lobby?.inside ||
        state.driving?.highway ||
        p.pos.y < O.y - 4 ||
        (!onRoad &&
          (Math.abs(p.pos.x - 5) > 78 || Math.abs(p.pos.z + 113) > 154))
      ) {
        activate(false);
        return;
      }
      if (!original || count !== original.length) {
        if (!original) {
          original = p.col;
          street = p.streetY;
          p.streetY = height;
        }
        count = original.length;
        p.col = original.filter((b) => !b.crossing).concat(local);
      }
      valley.update(dt, time);
      village.update(dt, time);
      trade.update(dt, time);
      weather.update(
        time,
        onRoad
          ? T.MathUtils.smoothstep(s, spine.gate + 12, spine.gate + 185)
          : 0,
      );
      skyline.update(dt, time);
      signs?.update(dt, time);
      bar.update(dt, time);
      area.fall = Math.max(0, area.fall - dt);
      recovery = Math.max(0, recovery - dt);
      pack.update(dt, time);
      vapour?.update(time);
      if (state.tipsy > 0 && !area.fall) {
        const power = Math.min(1, 15 - state.tipsy, state.tipsy / 3);
        if (!reduced) {
          ctx.camera.rotateZ(Math.sin(time * 2.3) * 0.035 * power);
          ctx.camera.rotateY(Math.sin(time * 1.75) * 0.019 * power);
        }
        if (state.tipsy < 12 && state.tipsy > 6 && p.speed > 3.65) area.trip();
      }
    };
    this.dispose = () => {
      link.dispose();
      eastern.dispose();
      rooms.dispose();
      activate(false);
      off();
      forget();
      pack.dispose();
      removeClock();
      bar.dispose();
      weather.dispose();
      signs?.dispose();
      vapour?.dispose();
      skyline.dispose();
      trade.dispose();
      village.dispose();
      valley.dispose();
      root.removeFromParent();
    };
  },
});
