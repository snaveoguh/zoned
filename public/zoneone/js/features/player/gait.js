// Travel is measured after collision resolution. Pushing against a wall
// should settle the gait instead of leaving the legs on a treadmill.
const tau = Math.PI * 2;
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const clamp = (v, max = 1) => Math.max(-max, Math.min(max, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function gait() {
  const pose = {
    phase: 0,
    pivot: 0,
    turn: 0,
    move: 0,
    run: 0,
    air: 0,
    compression: 0,
    lateral: 0,
    forward: 0,
    lean: 0,
  };
  let x,
    z,
    angle,
    speed = 0,
    airborne = false,
    impact = 0;
  function reset() {
    x = undefined;
    speed = impact = 0;
    airborne = false;
    for (const k in pose) pose[k] = 0;
  }
  function advance(p, dt) {
    const yaw = p.yaw + Math.PI;
    if (x === undefined || Math.hypot(p.pos.x - x, p.pos.z - z) > 0.6) {
      reset();
      x = p.pos.x;
      z = p.pos.z;
      angle = yaw;
    }
    if (!dt) return pose;
    const dx = p.pos.x - x,
      dz = p.pos.z - z;
    x = p.pos.x;
    z = p.pos.z;
    const dist = Math.hypot(dx, dz);
    const v = Math.min(4.4, dist / dt);
    const accel = clamp((v - speed) / 2);
    speed = ease(speed, v, 13, dt);
    const f = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
    const r = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
    const stride = Math.max(0.25 * dt, dist);
    pose.lateral = ease(pose.lateral, r / stride, 14, dt);
    pose.forward = ease(pose.forward, f / stride, 14, dt);
    pose.move = ease(pose.move, Math.min(1, v / 1.25), v > 0.05 ? 14 : 10, dt);
    pose.run = ease(pose.run, Math.max(0, (v - 1.8) / 2.6), 9, dt);
    pose.lean = ease(pose.lean, accel, 12, dt);
    // The head follows the camera first. Hips turn into a side step.
    const delta = wrap(yaw - angle);
    angle = yaw - clamp(delta * Math.exp(-10 * dt), 0.85);
    pose.turn = wrap(angle - yaw) + pose.lateral * pose.move * 0.62;
    const pivot = Math.min(1, Math.abs(delta) * 2);
    pose.pivot = ease(pose.pivot, pivot, 13, dt);
    pose.air = ease(pose.air, p.grounded ? 0 : 1, 14, dt);
    if (airborne && p.grounded) impact = 0.105;
    airborne = !p.grounded;
    pose.compression = ease(pose.compression, impact, 33, dt);
    impact *= Math.exp(-10 * dt);
    // 0.68 m walking step, shorter in crouch and on lateral steps.
    const step =
      0.68 + 0.39 * pose.run - 0.15 * p.crouch - 0.13 * Math.abs(pose.lateral);
    pose.phase =
      (pose.phase +
        Math.PI * (dist / step + pivot * dt * 2) * (1 - 0.8 * pose.air)) %
      tau;
    return pose;
  }
  return { advance, reset };
}

// The stance half of a stride travels backwards at walking speed. The
// returning ankle swings through smoothly, then settles at heel strike.
export function cycle(phase, run) {
  const a = wrap(phase);
  const contact = Math.PI * (0.5 - 0.18 * run);
  if (Math.abs(a) <= contact) return [-a / contact, 0];
  const u = ((a < 0 ? a + tau : a) - contact) / (tau - 2 * contact);
  return [-Math.cos(Math.PI * u), Math.sin(Math.PI * u) ** 2];
}
