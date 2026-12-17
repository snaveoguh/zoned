import { trace } from './towns/trace.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { portPoint } from './port/path.js';
import { stops } from './towns/stops.js';
import { stock } from './railway/stock.js';

registerSystem({
  id: 'railway',
  init(ctx) {
    const { player: p, state } = ctx;
    const ride = (state.railway = { riding: false, stop: null });
    const quay = portPoint(14, -11.55),
      board = portPoint(14, -8.7);
    const station = new T.Vector3(),
      facing = new T.Vector3();
    const wilds = () => ctx.systems.get('wilds');
    let model,
      elapsed,
      next,
      chosen,
      mode,
      origin,
      rotation,
      preview =
        ctx.params.get('tour') === 'train' && ctx.params.get('save') === '0';
    function locate() {
      const w = state.wilds;
      if (!state.port?.inside || !wilds()?.arriveByRail) return false;
      if (w.inside) {
        ride.stop =
          stops.find(
            (s) => Math.max(Math.abs(w.x - s.x), Math.abs(w.z - s.z)) <= 2,
          ) || null;
        if (!ride.stop) return false;
        station
          .copy(w.base)
          .add(
            new T.Vector3(
              18 + (ride.stop.x - w.x) * 36,
              0,
              33 + (ride.stop.z - w.z) * 36,
            ),
          );
      } else {
        ride.stop = null;
        station.copy(quay);
      }
      if (station.distanceToSquared(p.pos) > 10000) return false;
      model ??= stock(ctx);
      model.root.position.copy(station);
      model.root.rotation.y = w.inside ? 0 : Math.PI / 2 - 14 / 360;
      return true;
    }
    const distance = () =>
      p.pos.distanceTo(
        ride.stop ? station.clone().add(new T.Vector3(0, 0, -3)) : board,
      );
    this.prompt = () => {
      if (
        ride.riding ||
        !ctx.run.active ||
        !p.enabled ||
        !p.grounded ||
        p.vehicle ||
        p.bicycle ||
        p.skate ||
        p.swimming ||
        state.port?.riding ||
        state.parkour?.move ||
        state.wilds?.climbing ||
        !locate() ||
        distance() > 2.9
      )
        return null;
      return ride.stop
        ? 'TRAIN · RETURN TO SALT QUAY'
        : 'NIGHT TRAIN · UNKNOWN DESTINATION';
    };
    function place(pos, yaw) {
      p.pos.copy(pos);
      p.yaw = yaw;
      p.pitch = -0.035;
      p.vel.set(0, 0, 0);
      p.speed = 0;
      p.grounded = true;
      p.placeCamera(0);
      ctx.scene
        .getObjectByName('Maya')
        ?.position.copy(pos)
        .add(new T.Vector3(0.35, 0, 0.78));
    }
    function release() {
      if (!ride.riding) return;
      p.mode = mode;
      ride.riding = false;
      ctx.controls.unlock('railway');
      model.train.position.x = 0;
      model.open(1);
      p.placeCamera(0);
    }
    this.onInteract = () => {
      if (!this.prompt()) return false;
      if (ride.stop) next = null;
      else {
        const needed = trace(state).missing.filter((s) => s !== chosen);
        const pool = needed.length ? needed : stops.filter((s) => s !== chosen);
        next = chosen = pool[Math.floor(Math.random() * pool.length)];
      }
      ride.riding = true;
      elapsed = 0;
      mode = p.mode;
      p.mode = 'fp';
      origin = ctx.camera.position.clone();
      rotation = ctx.camera.quaternion.clone();
      ctx.controls.lock('railway');
      ctx.hud.toast(
        'NIGHT LINE · ' + (next?.name || 'Salt Quay').toUpperCase(),
        2800,
      );
      return true;
    };
    let label;
    const smooth = T.MathUtils.smoothstep;
    this.update = (_, dt) => {
      if (
        preview &&
        state.awake &&
        p.enabled &&
        ctx.run.active &&
        ctx.systems.get('port')
      ) {
        preview = false;
        ctx.systems.get('port').enter();
        place(portPoint(14, -6.8), -Math.PI / 2 - 14 / 360);
      }
      if (ride.riding && (!ctx.run.active || !state.port?.inside)) release();
      const visible = locate();
      if (model) model.root.visible = visible;
      if (!visible) {
        release();
        return;
      }
      const title = ride.stop ? 'Q5  /  SALT QUAY' : 'N7  /  NIGHT LINE';
      if (title !== label) {
        label = title;
        model.label(title);
      }
      if (!ride.riding) {
        model.open(1);
        return;
      }
      const old = elapsed;
      elapsed += dt;
      // Match cut between the two viaducts at peak speed. Both halves run
      // in local track coordinates so no intervening parcels need generating.
      if (old < 3 && elapsed >= 3) {
        ride.stop = next;
        if (next) wilds().arriveByRail(next);
        else {
          wilds().departByRail();
          place(board, Math.PI - 14 / 360);
        }
        locate();
      }
      if (elapsed >= 6) {
        release();
        if (next)
          ctx.hud.toast(
            next.name.toUpperCase() +
              ' · WORK LEFT · ALLIANCE RIGHT · TRAIN BEHIND',
            5000,
          );
        else ctx.hud.toast('SALT QUAY · E FOR THE NEXT TRAIN', 2600);
        ctx.events.emit('railway:arrived', next);
        return;
      }
      const edge = Math.min(elapsed, 6 - elapsed),
        q = Math.max(0, edge - 0.9) / 2.1;
      model.train.position.x = (elapsed < 3 ? -1 : 1) * q * q * 14;
      model.open(1 - smooth(edge, 0.58, 0.97));
      const cam = ctx.camera;
      // Board through the paired doors and look obliquely through the glazing.
      const view = cam.position
        .set(-0.45, 1.63 + 0.018 * q * Math.sin(elapsed * 19), 0.25)
        .applyQuaternion(model.root.quaternion)
        .add(model.root.position);
      const landing =
        elapsed < 3 ? origin : p.pos.clone().add(new T.Vector3(0, 1.56, 0));
      view.lerp(landing, 1 - smooth(edge, 0, 0.64));
      view.addScaledVector(
        facing.set(1, 0, 0).applyQuaternion(model.root.quaternion),
        model.train.position.x,
      );
      const towards = elapsed < 3 ? rotation : cam.quaternion.clone();
      cam.lookAt(
        view
          .clone()
          .add(
            new T.Vector3(-1.54, -0.17, -3.4).applyQuaternion(
              model.root.quaternion,
            ),
          ),
      );
      cam.quaternion.slerp(towards, 1 - smooth(edge, 0, 0.74));
    };
    const hint = ctx.events.on('port:enter', () =>
      ctx.hud.toast('SALT QUAY · NIGHT TRAIN 17 M SEAWARD · FERRY 60 M', 4800),
    );
    const reset = ctx.events.on('run:started', () => {
      release();
      ride.stop = chosen = null;
    });
    this.dispose = () => {
      hint();
      release();
      reset();
      model?.dispose();
      delete state.railway;
    };
  },
});
