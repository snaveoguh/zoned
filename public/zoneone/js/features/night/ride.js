import * as T from 'three';
import { drive } from './handling.js';
import { createFleet, traffic, constrain } from './traffic.js';
import { streetBounds, circuit } from './circuit.js';

function distance(car, p) {
  const dx = p.x - car.x,
    dz = p.z - car.z,
    s = Math.sin(car.yaw),
    c = Math.cos(car.yaw);
  return Math.hypot(
    Math.max(0, Math.abs(dx * s + dz * c) - 2.28),
    Math.max(0, Math.abs(dx * c - dz * s) - 1.04),
  );
}
export function ride(ctx, root) {
  const { player: p, camera, state, hud } = ctx;
  const fleet =
      state.driving?.network === 'fold'
        ? (state.driving.fleet ??= createFleet(true))
        : createFleet(),
    remove = circuit(ctx, root);
  const base = new T.Vector3(),
    pos = new T.Vector3(),
    eye = new T.Vector3(),
    target = new T.Vector3(),
    fwd = new T.Vector3();
  let driver = null,
    oldMode,
    angle;
  const local = () => pos.copy(p.pos).sub(base);
  const reduced =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  function candidate() {
    if (
      !p.enabled ||
      !p.grounded ||
      p.vehicle ||
      p.bicycle ||
      p.skate ||
      state.parkour?.move ||
      state.hud?.paused ||
      state.wilds?.interior ||
      state.wilds?.climbing ||
      !ctx.run.active
    )
      return;
    const q = local();
    if (Math.abs(q.y) > 0.6) return;
    let best = 1.85,
      pick;
    for (const car of fleet) {
      const d = distance(car, q);
      if (d < best) {
        pick = car;
        best = d;
      }
    }
    return pick;
  }
  function tick(dt, gp) {
    if (!driver) return;
    const k = p.keys,
      car = driver;
    const input = {
      gas: k.KeyW || k.ArrowUp ? 1 : Math.max(0, gp?.mz || 0),
      brake: k.KeyS || k.ArrowDown ? 1 : Math.max(0, -(gp?.mz || 0)),
      steer:
        Number(!!(k.KeyD || k.ArrowRight)) -
        Number(!!(k.KeyA || k.ArrowLeft)) +
        (gp?.mx || 0),
      handbrake: k.Space || gp?.jump,
    };
    const elapsed = p.enabled ? Math.min(0.2, dt) : 0;
    const steps = Math.max(1, Math.ceil(elapsed * 60));
    for (let i = 0; i < steps; i++) {
      drive(car, input, elapsed / steps);
      constrain(car, fleet, true, true);
      streetBounds(car);
    }
    p.pos.set(car.x, 0, car.z).add(base);
    p.yaw = car.yaw - Math.PI;
    p.pitch = -0.11;
    fwd.set(Math.sin(car.yaw), 0, Math.cos(car.yaw));
    // In a drift the body points into the bend while the momentum vector
    // still points down the street. Chase the latter to expose the tail.
    const heading = car.yaw - car.slip;
    p.vel
      .set(Math.sin(heading), 0, Math.cos(heading))
      .multiplyScalar(car.speed);
    p.speed = Math.abs(car.speed);
    const delta = heading + car.slip * 0.24 - angle;
    angle +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 8));
    const back = p.mode === 'tp';
    const reach = back ? -5.9 - Math.min(1.5, p.speed * 0.08) : 1.27;
    const yaw = back ? angle : car.yaw;
    eye.copy(p.pos);
    eye.x += reach * Math.sin(yaw);
    eye.z += reach * Math.cos(yaw);
    if (back && car.x >= 0 && car.x <= 108 && Math.abs(car.z) < 5)
      eye.z = base.z + T.MathUtils.clamp(eye.z - base.z, -4.3, 4.3);
    eye.y += back ? 2.32 + p.speed * 0.023 : 1.23;
    target.copy(p.pos).addScaledVector(fwd, back ? 1.5 : 10);
    if (back) {
      target.x += Math.sin(heading) * 2.5;
      target.z += Math.cos(heading) * 2.5;
    }
    target.y += back ? 0.98 : 0.86;
    if (!reduced) {
      eye.y += (car.y || 0) * (back ? 0.36 : 0.86);
      target.y -= (car.pitch || 0) * (back ? 1 : 4);
    }
    camera.position.copy(eye);
    camera.lookAt(target);
    if (!reduced) camera.rotateZ((car.roll || 0) * (back ? 0.22 : 0.68));
  }
  function leave(reset = false) {
    if (!driver) return;
    const car = driver;
    if (!reset) {
      if (Math.abs(car.speed) > 1.35 || car.airborne) {
        hud.toast('Space to stop · T to step out', 1400);
        return;
      }
      let best = -Infinity,
        exit;
      for (const side of [-1, 1])
        for (const length of [0, 1, -1, 2.2, -2.2]) {
          const q = new T.Vector3(
            car.x +
              side * 1.68 * Math.cos(car.yaw) +
              length * Math.sin(car.yaw),
            0,
            car.z -
              side * 1.68 * Math.sin(car.yaw) +
              length * Math.cos(car.yaw),
          );
          if (
            q.x >= 0 &&
            q.x <= 108 &&
            Math.abs(q.z) > 5.22 &&
            Math.abs(q.z) < 9
          )
            continue;
          const gap = Math.min(
            ...fleet.filter((v) => v !== car).map((v) => distance(v, q)),
          );
          const score =
            Math.min(gap, 2) +
            Math.min(Math.abs(q.z), 5) * 0.09 -
            Math.abs(length) * 0.13;
          if (gap > 0.45 && score > best) {
            best = score;
            exit = q;
          }
        }
      if (!exit) {
        hud.toast('Move to a clear spot to get out', 1500);
        return;
      }
      p.pos.copy(base).add(exit);
      p.yaw = car.yaw - Math.PI;
      p.pitch = -0.1;
    }
    car.speed = car.yawRate = car.steer = car.slip = car.breakaway = 0;
    car.braking = false;
    driver = null;
    delete p.vehicle;
    p.vel.set(0, 0, 0);
    p.speed = p.crouch = 0;
    p.grounded = true;
    p.mode = p.lastMode = oldMode;
    p.viewPan = 1;
    p.camOff.set(0, 0, 0);
    const dog = ctx.scene.getObjectByName('Maya');
    if (dog) {
      dog.visible = true;
      if (!reset) dog.position.copy(p.pos).addScaledVector(fwd, -0.85);
    }
    if (!reset) p.placeCamera(0.25);
  }
  function toggle() {
    if (driver) {
      leave();
      return true;
    }
    driver = candidate();
    if (!driver) return false;
    driver.auto = false;
    angle = driver.yaw;
    oldMode = p.mode;
    p.mode = p.lastMode = 'tp';
    p.viewPan = 1;
    p.vehicle = { tick, night: true };
    p.crouch = 0;
    const dog = ctx.scene.getObjectByName('Maya');
    if (dog) dog.visible = false;
    tick(0);
    hud.toast('Maya aboard · W + steer + tap Space to drift · V camera', 3200);
    return true;
  }
  function step(dt) {
    base.copy(root.position).add(root.parent.position);
    const q = local();
    traffic(fleet, driver, driver || Math.abs(q.y) > 0.7 ? null : q, dt);
    if (!driver && !p.vehicle && Math.abs(q.y) < 1.2) {
      const before = eye.copy(q);
      for (const car of fleet) {
        const dx = q.x - car.x,
          dz = q.z - car.z,
          s = Math.sin(car.yaw),
          c = Math.cos(car.yaw);
        const u = dx * s + dz * c,
          v = dx * c - dz * s;
        const a = 2.6 - Math.abs(u),
          b = 1.36 - Math.abs(v);
        if (a <= 0 || b <= 0) continue;
        const du = a < b ? a * Math.sign(u || 1) : 0,
          dv = a < b ? 0 : b * Math.sign(v || 1);
        q.x += du * s + dv * c;
        q.z += du * c - dv * s;
      }
      before.sub(q);
      p.pos.sub(before);
      camera.position.sub(before);
    }
  }
  return {
    fleet,
    step,
    toggle,
    candidate,
    get driver() {
      return driver;
    },
    reset() {
      leave(true);
    },
    dispose() {
      leave(true);
      remove();
    },
  };
}
