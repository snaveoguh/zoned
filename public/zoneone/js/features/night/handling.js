import { suspension } from '../driving/suspension.js';

// SI units. The coupe's local nose is +Z, its left wheel is on +X.
const wheelbase = 2.35 * 1.14;
const tyre = 0.314 * 1.08;
const rigs = new WeakMap();
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
const approach = (x, target, rate, h) =>
  x + (target - x) * (1 - Math.exp(-rate * h));

// Match the crown, drains and kerbs of road.js. The tyre contact patch
// smooths the lip over a wheel radius. Crosswalk seams load each axle in turn.
function pavement(x, z) {
  const edge = Math.abs(z);
  const blend = clamp(
    Math.min((x + 2) / 2, (110 - x) / 2, (6 - edge) / 0.25),
    0,
    1,
  );
  const kerb = clamp((edge - 3.63) / 0.34, 0, 1);
  const seam = Math.min(Math.abs(x - 25), Math.abs(x - 61), Math.abs(x - 97));
  return (
    blend *
      (0.031 -
        Math.min(edge, 3.7) * 0.0029 +
        0.061 * kerb +
        0.017 * Math.max(0, 1 - seam / 0.43)) +
    0.002 * Math.sin(2.7 * x + z) * Math.cos(z * 4.3) -
    0.037 -
    0.004 * 1.08
  );
}

function chassis(car) {
  // Sample the shared four-spring solver in chassis space. Its nominal
  // contact locations are those of the unscaled delivery coupe.
  const local = { s: 0, x: 0, yaw: 0, speed: car.speed };
  const springs = suspension();
  const height = (nose, left) => {
    const s = Math.sin(car.yaw),
      c = Math.cos(car.yaw);
    return pavement(
      car.x + 1.14 * nose * s + 1.18 * left * c,
      car.z + 1.14 * nose * c - 1.18 * left * s,
    );
  };
  return (h) => {
    local.speed = car.speed;
    // Include body rotation as well as tyre slip in the axle load.
    local.slip = 0.45 * car.slip;
    const q = springs.update(local, car.yaw, h, height);
    car.y = q.y;
    car.roll = q.bank;
    car.pitch = q.pitch;
    car.airborne = q.airborne;
    car.wheels = q.wheels;
    car.acceleration = q.acceleration;
  };
}

export function drive(car, inputs, dt) {
  let settle = rigs.get(car);
  if (!settle) {
    settle = chassis(car);
    rigs.set(car, settle);
    car.spin ??= 0;
    car.steer ??= 0;
    car.yawRate ??= 0;
    car.slip ??= 0;
    car.breakaway = 0;
    car.reverseDelay = 0;
    settle(0);
  }
  const gas = clamp(inputs.gas || 0, 0, 1);
  const brake = clamp(inputs.brake || 0, 0, 1);
  const turn = clamp(inputs.steer || 0, -1, 1);
  const lock = !!inputs.handbrake;
  const elapsed = clamp(dt, 0, 0.25);
  const steps = Math.ceil(elapsed * 120);
  car.braking =
    lock || (brake > 0 && car.speed >= 0) || (gas > 0 && car.speed < 0);
  for (let i = 0; i < steps; i++) {
    const h = elapsed / steps;
    const speed = car.speed,
      v = Math.abs(speed);
    const braking =
      (brake && speed > 0) || (gas && speed < 0) || (gas && brake);
    // S brakes first. Leave a distinct stopped interval before selecting
    // reverse so a small overrun on the brake key cannot turn into a launch.
    if (!brake) car.reverseDelay = 0;
    else if (speed > 0) car.reverseDelay = 0.2;
    else car.reverseDelay = Math.max(0, car.reverseDelay - h);
    // The rear tyres can stay loose under power after a quick handbrake
    // tap. Require steering and forward speed to break traction. Opposite
    // lock catches the tail and letting off the throttle plants it again.
    const fast = clamp((speed - 3.5) / 3.5, 0, 1);
    const catchSlide = turn * car.slip > 0.024;
    const flick = lock && Math.abs(turn) > 0.13 && !catchSlide;
    const power =
      !braking && !catchSlide && car.breakaway > 0.4
        ? gas *
          clamp(Math.abs(car.slip) * 4, 0.61, 1) *
          Math.min(1, Math.abs(turn) * 2)
        : 0;
    if (!car.airborne)
      car.breakaway = approach(
        car.breakaway,
        fast * (flick ? 1 : 0.85 * power),
        flick ? 22 : catchSlide || braking ? 12 : gas ? 4 : 9,
        h,
      );
    const loose = car.breakaway * fast;
    const scrub = loose * Math.abs(Math.sin(car.slip));
    const drag = 0.63 + 0.009 * v * v + 5.5 * scrub;
    const stopping =
      braking || lock || (!gas && !brake) || car.reverseDelay > 0;
    const limit = lock
      ? 6.5 - 4 * gas * loose
      : braking
        ? 11.4 * Math.max(gas, brake)
        : drag;
    const engine = gas ? (gas * 7.7) / (1 + 0.0025 * v * v) : -brake * 4.1;
    if (!car.airborne) {
      car.speed = stopping
        ? Math.sign(speed) * Math.max(0, v - h * limit)
        : clamp(
            speed + (engine - Math.sign(speed) * drag) * h,
            gas ? 0 : -6,
            gas ? 25 : 0,
          );
    }
    const angle = (-turn * 0.82) / (1 + 0.013 * v * v);
    car.steer = approach(car.steer, angle, turn ? 10 : 16, h);
    const rate = (car.speed * Math.tan(car.steer)) / wheelbase;
    const traction = braking ? 7.1 : 9.5;
    const cap = Math.min(2.35, traction / Math.max(v, 1));
    // Unload the rear axle for turn-in. Rotation can outrun the direction
    // of travel until grip returns. Never swivel a stationary car.
    const spin = loose * (lock ? 1.38 : 0.55);
    const target = clamp(rate, -cap, cap) * (1 + spin);
    const oldSlip = car.slip;
    if (!car.airborne) {
      car.yawRate = approach(car.yawRate, target, catchSlide ? 15 : 12, h);
      if (Math.abs(car.speed) < 0.02) car.yawRate = 0;
    }
    const delta = car.yawRate * h;
    // Integrate the difference between the body angle and the momentum
    // vector. Limit lateral tyre acceleration while grip is recovering.
    const grip = 10.5 * Math.pow(lock ? 0.135 : 0.21, loose);
    const sideways = clamp(
      oldSlip * grip,
      -16 / Math.max(v, 1),
      16 / Math.max(v, 1),
    );
    const travelTurn = car.airborne
      ? 0
      : delta * (1 - Math.min(1, v / 8)) + sideways * h;
    car.slip = clamp(oldSlip + delta - travelTurn, -0.83, 0.83);
    if (!car.airborne && Math.abs(car.speed) < 0.02) car.slip = 0;
    const heading = car.yaw + (delta - oldSlip - car.slip) * 0.5;
    const travel = 0.5 * (speed + car.speed) * h;
    car.x += Math.sin(heading) * travel;
    car.z += Math.cos(heading) * travel;
    car.yaw += delta;
    car.spin += travel / tyre;
    settle(h);
  }
}
