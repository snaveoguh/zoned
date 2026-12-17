// Spring displacement is measured from the loaded ride height. Axle centres
// match motors/coupe.js. Axle order is rear -X, rear +X, front -X, front +X.
const gravity = 9.81;
const travel = 0.105;
// ~1.7 Hz at ride height. Let the wheel rise quickly on the bump and
// damp the rebound a little harder so the body takes one set and settles.
const stiffness = 116;
const axleCentre = 0.005;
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
    // A drifting car can pivot while momentum continues straight. Tyre
    // force follows the change of travel direction, not the steering rack.
    const travelYaw = yaw - (car.slip || 0);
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
      heading = travelYaw;
      q.y = q.cameraY = mean;
      q.vy = q.vp = q.vb = q.acceleration = 0;
      q.pitch = q.cameraPitch = -Math.atan(grade);
      q.bank = Math.atan(camber);
      q.airborne = false;
      for (let i = 0; i < 4; i++) old[i] = floor[i];
    }
    if (dt > 0) {
      const acceleration = limit((car.speed - speed) / dt, 22);
      const lateral = limit((car.speed * wrap(travelYaw - heading)) / dt, 17);
      const steps = Math.ceil(dt * 120),
        h = dt / steps;
      q.acceleration +=
        (acceleration - q.acceleration) * (1 - Math.exp(-9 * dt));
      for (let j = 1; j <= steps; j++) {
        let up = 0,
          pitch = 0,
          bank = 0,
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
          // A sharp seam or a parcel height change must not impart the
          // entire step velocity to the sprung mass.
          const damping = rate > 0 ? 7 : 10;
          const load =
            d < -travel
              ? 0
              : Math.max(
                  0,
                  gravity +
                    stiffness * Math.min(d, travel) +
                    damping * limit(rate, 3.5) +
                    720 * Math.max(0, Math.min(d, travel) - 0.067),
                );
          up += load / 4;
          pitch -= ((z - axleCentre) * load) / 4;
          bank += (x * load) / 4;
        }
        q.airborne = up < 0.01;
        q.vy += (up - gravity) * h;
        const grip = Math.min(1, up / gravity);
        q.vp += (pitch - grip * acceleration * 0.56 - 1.2 * q.vp) * h;
        q.vb += ((bank + grip * lateral * 0.47 - 1.2 * q.vb) * h) / 0.48;
        q.vp = limit(q.vp, 1.5);
        q.vb = limit(q.vb, 1);
        if (q.airborne) {
          q.vp += (-4 * q.vp - 7 * q.pitch) * h;
          q.vb += (-4 * q.vb - 7 * q.bank) * h;
        }
        q.y += q.vy * h;
        q.pitch = limit(q.pitch + q.vp * h, 0.48);
        q.bank = limit(q.bank + q.vb * h, 0.23);
        // Resolve bottoming after integration so the wheel never sinks
        // through a rising kerb for one render frame at low frame rates.
        const nose = Math.sin(q.pitch),
          side = Math.sin(q.bank);
        for (let i = 0; i < 4; i++) {
          const ground = old[i] + ((floor[i] - old[i]) * j) / steps;
          const minimum = ground + forward(i) * nose - left(i) * side - travel;
          if (q.y < minimum) {
            q.y = minimum;
            q.vy = Math.max(q.vy, limit(roadVelocity, 2));
          }
        }
        q.cameraY += (q.y - q.cameraY) * (1 - Math.exp(-14 * h));
        q.cameraY = q.y + limit(q.cameraY - q.y, 0.22);
        q.cameraPitch += (q.pitch - q.cameraPitch) * (1 - Math.exp(-7 * h));
      }
      speed = car.speed;
      heading = travelYaw;
    }
    for (let i = 0; i < 4; i++) {
      q.wheels[i] = limit(
        floor[i] -
          q.y +
          forward(i) * Math.sin(q.pitch) -
          left(i) * Math.sin(q.bank),
        travel,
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
