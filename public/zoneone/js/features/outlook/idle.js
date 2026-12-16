import * as T from 'three';
import { coords, isQuarter } from '../route/path.js';

const smooth = T.MathUtils.smoothstep;
const tau = 2 * Math.PI;
const wait = 6,
  duration = 28;
const held = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyE',
  'KeyQ',
  'KeyX',
  'KeyC',
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
];

// Only contribute a relative offset over the ordinary live shoulder camera.
// Even during a blend out the player can steer and turn immediately.
export function idleOrbit(ctx, info) {
  const { player: p, camera, state } = ctx;
  const aim = new T.Vector3(),
    offset = new T.Vector3(),
    ray = new T.Vector3();
  const origin = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const base = new T.Quaternion();
  let clock = 0,
    blend = 0,
    angle = 0,
    yaw,
    pitch,
    distance = Infinity;
  function cancel() {
    info.orbit = false;
    clock = blend = angle = 0;
    distance = Infinity;
  }
  function interrupt() {
    clock = 0;
    info.orbit = false;
    angle = Math.atan2(Math.sin(angle), Math.cos(angle));
  }
  function update(dt) {
    if (!dt) return;
    if (
      !ctx.run.active ||
      ctx.run.dying ||
      !state.awake ||
      !p.enabled ||
      p.reducePan ||
      state.hud?.paused ||
      p.mode !== 'tp' ||
      p.viewPan < 1 ||
      p.vehicle ||
      p.bicycle ||
      p.swimming ||
      state.parkour?.move ||
      state.lobby?.inside ||
      state.grapple?.active ||
      state.route?.combo?.beat ||
      state.pulse?.warning ||
      state.wanted ||
      state.route?.hostiles?.some((h) => h.active) ||
      p.pos.y < 62.5 ||
      p.pos.y > 66 ||
      !p.grounded
    ) {
      cancel();
      return;
    }
    const { s, lateral } = coords(p.pos);
    // Market facades use a projected street footprint rather than ray colliders.
    const clear =
      p.pos.x >= -0.3 || Math.abs(lateral) < (isQuarter(s) ? 0.65 : 2.4);
    const still =
      clear &&
      p.speed < 0.06 &&
      p.crouch < 0.05 &&
      (!state.worker || state.worker.action === 'idle') &&
      !held.some((key) => p.keys[key]) &&
      yaw === p.yaw &&
      pitch === p.pitch &&
      origin.distanceToSquared(p.pos) < 0.0001;
    yaw = p.yaw;
    pitch = p.pitch;
    origin.copy(p.pos);
    if (!still) interrupt();
    else clock += dt;
    if (clock > wait) {
      const t = (clock - wait) / duration;
      if (t >= 1) {
        cancel();
        return;
      }
      info.orbit = true;
      angle = tau * smooth(t, 0, 1);
      blend = Math.min(1, t * 12, (1 - t) * 12);
    } else if (blend > 0) {
      const prev = blend;
      blend = Math.max(0, blend - dt / (0.29 + 0.14 * Math.abs(angle)));
      angle *= blend / prev;
    }
    if (!blend) {
      distance = Infinity;
      return;
    }
    const weight = smooth(blend, 0, 1);
    aim.copy(p.pos);
    aim.y += 1.03;
    offset.subVectors(camera.position, aim);
    const radius = Math.hypot(offset.x, offset.z);
    if (radius < 0.15) {
      cancel();
      return;
    }
    const desired = 2.55 + 0.48 * Math.sin(angle * 2 - 0.4);
    const radiusScale = 1 + weight * (desired / radius - 1);
    offset.x *= radiusScale;
    offset.z *= radiusScale;
    offset.y += weight * (0.28 + 0.56 * Math.cos(angle + 0.4) - offset.y);
    offset.applyAxisAngle(up, angle);
    const len = offset.length();
    ray.copy(offset).normalize();
    const limit = p.rayDist(aim, ray, len + 0.25) - 0.24;
    if (limit < 0.7) {
      cancel();
      return;
    }
    distance = Math.min(limit, len, distance + dt * 2);
    camera.position.copy(aim).addScaledVector(ray, distance);
    camera.rotateOnWorldAxis(up, angle);
    base.copy(camera.quaternion);
    camera.lookAt(aim);
    camera.rotateY(0.104 * weight * Math.sin(angle + 0.8));
    camera.quaternion.slerp(base, 1 - weight);
  }
  return { cancel, interrupt, update };
}
