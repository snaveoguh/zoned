import * as T from 'three';
import { registerSystem } from '../systems.js';
import { idleOrbit } from './outlook/idle.js';
import { coords } from './route/path.js';

// Optional continuous shot. The player's camera is rebuilt each tick, so we
// never write to player orientation or need to restore a saved world position.
registerSystem({
  id: 'outlook',
  keys: ['KeyO'],
  init(ctx) {
    const { player: p, camera, state } = ctx;
    const up = new T.Vector3(0, 1, 0);
    const start = new T.Vector3();
    let time = 0,
      yaw,
      pitch,
      mode;
    const info = (state.outlook = { active: false, orbit: false });
    const idle = idleOrbit(ctx, info);
    const off = ctx.events.on('run:started', () => {
      info.active = false;
      idle.cancel();
    });
    const available = () =>
      p.enabled &&
      p.grounded &&
      !state.lobby?.inside &&
      !state.parkour?.move &&
      p.speed < 0.1 &&
      p.pos.y >= 62.5 &&
      p.pos.y < 63.2 &&
      (p.pos.x >= -0.3 || Math.abs(coords(p.pos).lateral) < 3.25);
    this.onKey = (_, e) => {
      if (e.code === 'KeyO') idle.cancel();
      else idle.interrupt();
      if (e.repeat) return false;
      if (info.active) {
        info.active = false;
        return e.code === 'KeyO';
      }
      if (e.code !== 'KeyO') return false;
      if (!available()) {
        ctx.hud.toast('Stop on the roof or main crossing for a panorama', 2100);
        return true;
      }
      time = 0;
      start.copy(p.pos);
      yaw = p.yaw;
      pitch = p.pitch;
      mode = p.mode;
      info.active = true;
      return true;
    };
    this.update = (_, dt) => {
      if (!info.active) return idle.update(dt);
      time += dt;
      if (
        !available() ||
        start.distanceToSquared(p.pos) > 0.0025 ||
        p.yaw !== yaw ||
        p.pitch !== pitch ||
        p.mode !== mode ||
        time >= 7
      ) {
        info.active = false;
        return;
      }
      const u = time / 7;
      const weight = p.reducePan ? 1 : Math.sin(Math.PI * u) ** 2;
      const height = Math.min(
        3.8,
        Math.max(0, p.rayDist(camera.position, up, 4) - 0.2),
      );
      camera.position.y += weight * height;
      if (!p.reducePan)
        camera.rotateOnWorldAxis(up, 0.65 * Math.sin(2 * Math.PI * u) * weight);
      camera.rotateX(weight * (-0.075 - pitch));
    };
    this.dispose = () => {
      off();
      delete state.outlook;
    };
  },
});
