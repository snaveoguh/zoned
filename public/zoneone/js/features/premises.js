import * as T from 'three';
import { registerSystem } from '../systems.js';
import { activities } from './wilds/activities.js';
import { room } from './wilds/room.js';

registerSystem({
  id: 'premises',
  init(ctx) {
    const { player: p, state } = ctx;
    const jobs = activities(ctx);
    const origin = new T.Vector3(5100, 950, 5100);
    let visit;
    function warp(pos, yaw, mode) {
      p.pos.copy(pos);
      p.yaw = yaw;
      p.pitch = -0.1;
      p.mode = p.lastMode = mode;
      p.viewPan = 1;
      p.camOff.set(0, 0, 0);
      p.vel.set(0, 0, 0);
      p.speed = 0;
      p.grounded = true;
      p.placeCamera(0);
    }
    function enter(door) {
      const interior = room(ctx, origin, door.spec);
      visit = {
        door,
        interior,
        col: p.col,
        ground: p.portGround,
        pos: p.pos.clone(),
        mode: p.mode,
      };
      p.col = interior.colliders;
      delete p.portGround;
      state.wilds.interior = { name: door.spec.name, key: door.key };
      warp(origin.clone().add(new T.Vector3(0, 0, 2.6)), 0, 'fp');
      ctx.hud.toast(
        door.spec.trade + ' · Start at the counter on your left',
        3500,
      );
    }
    function exit(returning = true) {
      if (!visit) return;
      const { interior, col, ground, pos, mode, door } = visit;
      visit = null;
      p.col = col;
      p.portGround = ground;
      if (state.wilds) delete state.wilds.interior;
      if (returning) warp(pos, door.side > 0 ? Math.PI : 0, mode);
      interior.dispose();
    }
    state.premises = { exit };
    function station() {
      const x = p.pos.x - origin.x,
        z = p.pos.z - origin.z;
      if (Math.abs(x) < 1.45 && z > 2.5) return 3;
      if (Math.abs(z) < 1.75 && Math.abs(x) > 2.1) return x < 0 ? 0 : 1;
      if (z < -1.55 && Math.abs(x) < 1.75) return 2;
      return -1;
    }
    // A held use key must not immediately send you back through the door.
    this.onKey = (_, e) =>
      e.code === 'KeyE' && e.repeat && !!(visit || state.wilds?.door?.());
    this.prompt = () => {
      if (!visit) {
        const door = state.wilds?.door?.();
        return door ? 'ENTER · ' + door.spec.name.toUpperCase() : null;
      }
      const n = station();
      if (n === 3) return 'BACK TO STREET';
      if (n < 0) return null;
      return jobs.prompt(visit.door.key, visit.door.spec, n);
    };
    this.onInteract = () => {
      if (visit) {
        const n = station();
        if (n === 3) exit();
        else if (n >= 0) jobs.interact(visit.door.key, visit.door.spec, n);
        return true;
      }
      const door = state.wilds?.door?.();
      if (!door) return false;
      enter(door);
      return true;
    };
    const off = ctx.events.on('run:started', () => exit(false));
    this.dispose = () => {
      off();
      exit(false);
      jobs.dispose();
      delete state.premises;
    };
  },
});
