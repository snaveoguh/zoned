// Metres, seconds, radians. Steering changes world heading. The road frame
// only converts displacement into the local coordinates used by collisions.
const clamp = (v, r) => Math.max(-r, Math.min(r, v));
const approach = (v, target, rate, dt) =>
  v + (target - v) * (1 - Math.exp(-rate * dt));

export function advance(car, input, dt, constrain, frame) {
  car.yawRate ??= 0;
  car.breakaway ??= 0;
  const steps = Math.ceil(dt * 120);
  const turn = clamp(input.turn || 0, 1);
  const gas = input.gas || 0;
  const lock = !!input.brake;
  const top = input.highway ? (input.sprint ? 72 : 44) : input.sprint ? 35 : 24;
  let tangent = frame?.(car.s).yaw ?? 0;
  for (let i = 0; i < steps; i++) {
    const h = dt / steps,
      v = car.speed,
      abs = Math.abs(v);
    const braking = gas * v < 0;
    const fast = Math.max(0, Math.min(1, (v - 3) / 5));
    const counter = turn * car.slip < -0.02;
    const flick = lock && Math.abs(turn) > 0.1 && !counter;
    const power =
      gas > 0 && car.breakaway > 0.35 && !counter && Math.abs(turn) > 0.1;
    const steer = (turn * 0.72) / (1 + 0.009 * v * v);
    car.steer = approach(car.steer, steer, counter ? 19 : turn ? 11 : 17, h);
    if (!car.airborne) {
      car.breakaway = approach(
        car.breakaway,
        fast * (flick ? 1 : power ? 0.78 : 0),
        flick ? 23 : counter || braking ? 12 : gas ? 4 : 9,
        h,
      );
      const loose = car.breakaway;
      const scrub = loose * Math.abs(Math.sin(car.slip));
      // A straight handbrake application stops the car. When cornering it
      // locks the rear axle while the driven wheels can keep pulling.
      const stop = lock || braking;
      const accel = braking
        ? 16
        : lock
          ? 15 - loose * (gas > 0 ? 12 : 8)
          : gas
            ? input.sprint
              ? input.highway
                ? 15
                : 11
              : 7.5
            : 1.55;
      const target = stop ? 0 : gas * (gas < 0 ? 6 : top);
      car.speed += clamp(target - v, h * accel);
      if (!stop && (abs > 0.4 || gas))
        car.speed -= 9.81 * Math.sin(Math.atan(car.grade || 0)) * h;
      car.speed -= clamp(car.speed, h * 6 * scrub);
      const rate = (Math.tan(car.steer) * car.speed) / 2.35;
      const cap = Math.min(
        2.45,
        (braking ? 8 : input.highway ? 16 : 12) / Math.max(abs, 1),
      );
      const yaw = clamp(rate, cap) * (1 + loose * (lock ? 1.5 : 0.65));
      car.yawRate = approach(car.yawRate, yaw, counter ? 16 : 12, h);
      if (Math.abs(car.speed) < 0.02) car.yawRate = 0;
    }
    const delta = car.yawRate * h;
    const old = car.slip;
    const traction = 11 * Math.pow(lock ? 0.12 : 0.19, car.breakaway);
    const travelTurn = car.airborne
      ? 0
      : delta * (1 - Math.min(1, abs / 8)) +
        h * clamp(old * traction, 17 / Math.max(abs, 1));
    car.slip = clamp(old + delta - travelTurn, 0.91);
    if (Math.abs(car.speed) < 0.02) car.slip = 0;
    const theta = car.yaw + (delta - old - car.slip) * 0.5;
    const ds = Math.cos(theta) * car.speed * h,
      dx = Math.sin(theta) * car.speed * h;
    const next = constrain(car.s + ds, car.x + dx);
    const moved = Math.hypot(next.s - car.s, next.x - car.x);
    const blocked = Math.hypot(next.s - car.s - ds, next.x - car.x - dx);
    if (blocked > 1e-6) {
      const incidence = Math.min(
        1,
        blocked / Math.max(0.001, Math.abs(car.speed * h)),
      );
      car.speed *= Math.exp(-22 * incidence ** 3 * h);
    }
    car.yaw += delta;
    if (frame) {
      const a = frame(next.s).yaw;
      car.yaw += Math.atan2(Math.sin(tangent - a), Math.cos(tangent - a));
      tangent = a;
    }
    car.s = next.s;
    car.x = next.x;
    car.roll += (moved * Math.sign(car.speed)) / 0.318;
  }
}
