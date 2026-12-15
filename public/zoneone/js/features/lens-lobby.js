import * as T from 'three';
import { registerSystem } from '../systems.js';
import { CITY_CENTRE } from '../exterior.js';
import { length, point, coords } from './route/path.js';
import { available, station } from './lens-lobby/limits.js';
import { archive } from './lens-lobby/interior.js';

registerSystem({
  id: 'lens-lobby',
  init(ctx) {
    const {
      state,
      player: p,
      builder,
      controls,
      run,
      events,
      hud,
      sound,
    } = ctx;
    const info = (state.lobby = { inside: false, complete: false });
    const end = point(length),
      axis = point(1).sub(point(0)),
      yaw = Math.atan2(-axis.x, -axis.z);
    const centre = CITY_CENTRE.clone().setY(76);
    const landing = point(length - 2.4),
      arrival = centre.clone().add(new T.Vector3(0, 0, 8));
    const boxes = [];
    function solid(x, y, z, w, h, d) {
      boxes.push(
        builder.addCollider(
          new T.Box3().setFromCenterAndSize(
            new T.Vector3(x, y, z).add(centre),
            new T.Vector3(w, h, d),
          ),
        ),
      );
    }
    solid(0, -0.2, 0, 19, 0.4, 25);
    solid(0, 6, -12, 19, 12, 1);
    solid(0, 6, 12, 19, 12, 1);
    solid(0, 0.825, -4, 3, 1.65, 1.05);
    solid(0, 5, -10, 10, 10, 3.7);
    for (const s of [-1, 1]) {
      solid(s * 8.5, 6, 0, 1, 12, 24);
      for (let k = -9; k <= 9; k += 3) solid(s * 6.8, 6, k, 1.25, 12, 1.18);
    }
    const hall = archive(ctx, centre, end, yaw);
    function sync() {
      hall.door.visible = !info.inside;
      hall.room.visible = info.inside;
      hall.display(info.complete);
    }
    const reset = events.on('run:started', () => {
      info.inside = info.complete = false;
      sync();
    });
    const forget = run.persist('lens-lobby', {
      get: () => ({ ...info }),
      set(data) {
        info.inside = data?.inside === true;
        info.complete = data?.complete === true;
        sync();
      },
    });
    let reveal = 0;
    const up = new T.Vector3(0,1,0);
    function lift(inside) {
      controls.lock('lens-lobby');
      info.inside = inside;
      reveal = inside && !p.reducePan ? 1.25 : 0;
      sync();
      p.pos.copy(inside ? arrival : landing);
      p.yaw = inside ? 0 : yaw - Math.PI;
      p.pitch = inside ? 0.115 : 0;
      p.vel.set(0, 0, 0);
      p.grounded = true;
      controls.unlock('lens-lobby');
      sound.burst(165, 3, 0.45, 0.22);
      hud.toast(
        inside ? 'THE LENS  ·  Transfer archive' : 'ZONE 1  ·  West crossing',
        2200,
      );
    }
    function nearby() {
      if (!p.enabled || !run.active) return null;
      if (info.inside) return station(p.pos.x - centre.x, p.pos.z - centre.z);
      if (state.route?.paid !== 4) return null;
      const { s, lateral } = coords(p.pos);
      return available(length - s, lateral, p.pos.y - end.y, state.route.paid)
        ? 'door'
        : null;
    }
    const mounted = () => state.bicycle && state.bicycle.stage !== 'carried';
    this.prompt = () => {
      switch (nearby()) {
        case 'door':
          return p.vehicle ? 'PARK WITH T' : mounted() ? 'DISMOUNT WITH B' : 'ENTER THE LENS';
        case 'exit':
          return 'RETURN TO THE CROSSING';
        case 'archive':
          return info.complete ? 'READ TRANSFER RECORD' : 'SEARCH FOR NORA';
        default:
          return null;
      }
    };
    this.onInteract = () => {
      switch (nearby()) {
        case 'door':
          if (p.vehicle) hud.toast('Stop and exit with T first', 2000);
          else if (mounted()) hud.toast('Press B to fold the bike first', 2000);
          else lift(true);
          return true;
        case 'exit':
          lift(false);
          return true;
        case 'archive':
          if (!info.complete) {
            info.complete = true;
            sync();
            events.emit('lens:record');
          }
          sound.burst(818, 8, 0.35, 0.17);
          hud.toast('NORA  ·  Midwife  ·  Transfer to Zone 1 confirmed', 5500);
          return true;
        default:
          return false;
      }
    };
    this.update = (_, dt, time) => {
      // Frame the crown, then settle on the register. Yield immediately to input.
      if (reveal && info.inside) {
        if (p.speed > 0.01 || p.yaw !== 0 || p.pitch !== 0.115) reveal = 0;
        reveal = Math.max(0, reveal - dt);
        const t = T.MathUtils.smoothstep(reveal, 0, 1.25);
        ctx.camera.rotateOnWorldAxis(up, 0.24 * t);
        ctx.camera.rotateX(0.28 * t);
      }
      if (info.inside) hall.animate(dt, time, info.complete);
    };
    this.dispose = () => {
      reset();
      forget();
      boxes.forEach((b) => builder.removeCollider(b));
      hall.dispose();
      delete state.lobby;
    };
    sync();
  },
});
