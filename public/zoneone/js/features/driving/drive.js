// Metres, seconds, radians. Yaw is measured from the crossing toward +lateral.
export function advance(car, input, dt, constrain) {
  const steps = Math.ceil(dt * 120);
  for (let i = 0; i < steps; i++) {
    const h = dt / steps,
      v = car.speed,
      abs = Math.abs(v);
    const stop = input.brake || input.gas * v < 0;
    const accel = stop
      ? 18
      : input.gas
        ? input.sprint
          ? input.highway
            ? 15
            : 11
          : 7.5
        : 1.55;
    const target = input.brake
      ? 0
      : input.gas *
        (input.gas < 0
          ? 6
          : input.highway
            ? input.sprint
              ? 72
              : 44
            : input.sprint
              ? 35
              : 24);
    car.speed +=
      Math.sign(target - v) * Math.min(h * accel, Math.abs(target - v));
    const steer = (input.turn * 0.69) / (1 + 0.009 * v * v);
    car.steer += (steer - car.steer) * (1 - Math.exp(-10 * h));
    const yawRate = Math.max(
      -2.5,
      Math.min(2.5, (Math.tan(car.steer) * v) / 2.29),
    );
    car.yaw += yawRate * h;
    // Highway steering is relative to the lane tangent. Stabilise when
    // releasing the stick, without changing the free steering in town.
    if (input.highway && !input.turn && abs > 1)
      car.yaw -= Math.sin(car.yaw) * Math.min(1, 3.2 * h);
    car.slip +=
      (yawRate * Math.min(1, abs / 10) * (input.brake ? 0.22 : 0.078) -
        car.slip) *
      (1 - Math.exp(-7 * h));
    const theta = car.yaw - car.slip;
    const ds = Math.cos(theta) * car.speed * h,
      dx = Math.sin(theta) * car.speed * h;
    const next = constrain(car.s + ds, car.x + dx);
    const moved = Math.hypot(next.s - car.s, next.x - car.x);
    if (moved < Math.abs(car.speed * h) * 0.28) car.speed *= Math.exp(-22 * h);
    car.s = next.s;
    car.x = next.x;
    car.roll += (moved * Math.sign(car.speed)) / 0.318;
  }
}
