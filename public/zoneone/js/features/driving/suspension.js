// Spring displacement is measured from the loaded ride height. Axle centres
// match motors/coupe.js. Axle order is rear -X, rear +X, front -X, front +X.
const gravity = 9.81;
const limit = (v, range) => Math.max(-range, Math.min(range, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const left = (i) => (i % 2 ? 0.715 : -0.715);
const forward = (i) => (i < 2 ? -1.17 : 1.18);

export function suspension() {
  const q = {
    y: 0,
    pitch: 0,
    bank: 0,
    vy: 0,
    vp: 0,
    vb: 0,
    wheels: [0, 0, 0, 0],
    airborne: false,
    acceleration: 0,
    cameraY: 0,
    cameraPitch: 0,
  };
  const old = [0, 0, 0, 0],
    floor = [0, 0, 0, 0];
  let previous, speed, heading;
  function update(car, yaw, dt, height) {
    const c = Math.cos(car.yaw),
      s = Math.sin(car.yaw);
    for (let i = 0; i < 4; i++) {
      const z = forward(i),
        x = left(i);
      floor[i] = height(car.s + c * z - s * x, car.x + s * z + c * x);
    }
    const mean = (floor[0] + floor[1] + floor[2] + floor[3]) / 4;
    const grade = (floor[2] + floor[3] - floor[0] - floor[1]) / 4.7;
    const camber = (floor[1] + floor[3] - floor[0] - floor[2]) / 2.86;
    car.grade = grade;
    if (previous !== car) {
      previous = car;
      speed = car.speed;
      heading = yaw;
      q.y = q.cameraY = mean;
      q.vy = q.vp = q.vb = q.acceleration = 0;
      q.pitch = q.cameraPitch = -Math.atan(grade);
      q.bank = Math.atan(camber);
      q.airborne = false;
      for (let i = 0; i < 4; i++) old[i] = floor[i];
    }
    if (dt > 0) {
      const acceleration = limit((car.speed - speed) / dt, 22);
      const lateral = limit((car.speed * wrap(yaw - heading)) / dt, 17);
      const steps = Math.ceil(dt * 120),
        h = dt / steps;
      q.acceleration +=
        (acceleration - q.acceleration) * (1 - Math.exp(-9 * dt));
      for (let j = 1; j <= steps; j++) {
        let up = 0,
          pitch = 0,
          bank = 0,
          stop = -Infinity,
          roadVelocity = 0;
        const p = Math.sin(q.pitch),
          b = Math.sin(q.bank);
        for (let i = 0; i < 4; i++) {
          const x = left(i),
            z = forward(i),
            diff = floor[i] - old[i];
          roadVelocity += (diff / dt) * 0.25;
          const d = old[i] + (diff * (j - 1)) / steps - q.y + z * p - x * b;
          const rate = diff / dt - q.vy + z * q.vp - x * q.vb;
          // A tyre can push but never pull on the road. Short bump stops
          // catch hard landings and the opposite limit lets wheels droop.
          const load =
            d < -0.105
              ? 0
              : Math.max(
                  0,
                  gravity + 145 * d + 12 * rate + 600 * Math.max(0, d - 0.055),
                );
          up += load / 4;
          pitch -= (z * load) / 4;
          bank += (x * load) / 4;
          stop = Math.max(stop, d - 0.105);
        }
        q.airborne = up < 0.01;
        q.vy += (up - gravity) * h;
        const grip = Math.min(1, up / gravity);
        q.vp += (pitch - grip * acceleration * 0.38 - 1.7 * q.vp) * h;
        q.vb += ((bank + grip * lateral * 0.35 - 1.8 * q.vb) * h) / 0.48;
        if (stop > 0) q.vy = Math.max(q.vy, roadVelocity);
        q.vp = limit(q.vp, 1.5);
        q.vb = limit(q.vb, 1);
        if (q.airborne) {
          q.vp += (-4 * q.vp - 7 * q.pitch) * h;
          q.vb += (-4 * q.vb - 7 * q.bank) * h;
        }
        q.y += q.vy * h + Math.max(0, stop);
        q.pitch = limit(q.pitch + q.vp * h, 0.48);
        q.bank = limit(q.bank + q.vb * h, 0.23);
        q.cameraY += (q.y - q.cameraY) * (1 - Math.exp(-14 * h));
        q.cameraY = q.y + limit(q.cameraY - q.y, 0.22);
        q.cameraPitch += (q.pitch - q.cameraPitch) * (1 - Math.exp(-7 * h));
      }
      speed = car.speed;
      heading = yaw;
    }
    for (let i = 0; i < 4; i++) {
      q.wheels[i] = limit(
        floor[i] -
          q.y +
          forward(i) * Math.sin(q.pitch) -
          left(i) * Math.sin(q.bank),
        0.105,
      );
      old[i] = floor[i];
    }
    car.airborne = q.airborne;
    return q;
  }
  return {
    update,
    reset() {
      previous = null;
    },
  };
}
