import * as T from 'three';
import { east, extent, fork } from '../outback/east.js';
import { streetBounds } from '../night/circuit.js';
import { constrain } from '../night/traffic.js';
import { advance } from './drive.js';

const clamp = T.MathUtils.clamp;
const half = Math.PI / 2;
export const coastHeight = (s, x) => east(s, x).y;
export const flatHeight = () => 3;
export function networkPosition(car) {
  if (car.network === 'east') return east(car.s, car.x);
  const p = new T.Vector3(car.x, 3, car.s);
  p.yaw = 0;
  return p;
}
function quay(s, x) {
  const dx = x - 640,
    dz = s - 650,
    r = Math.hypot(dx, dz);
  const scale = clamp(r, 357.4, 362.6) / r;
  const bridge = { x: Math.max(1000, x), s: clamp(s, 646, 654) };
  if (Math.hypot(x - bridge.x, s - bridge.s) < Math.abs(r * (1 - scale)))
    return bridge;
  return { x: 640 + dx * scale, s: 650 + dz * scale };
}
function streets(s, x) {
  return {
    s,
    x: Math.abs(s - 110) < 3 || Math.abs(s - 650) < 4 ? x : Math.max(1178, x),
  };
}
const ramp = (s, x) => ({ s, x: clamp(x, -2.55, 2.55) });

// Change coordinate frames only at the shared tangent. Preserve signed speed,
// wheel travel and heading, including when backing across a seam.
export function networkStep(car, input, dt, main, fleet) {
  const branch = car.network;
  const eastbound = branch === 'east';
  if (!branch || eastbound) {
    // At crawling speed the driver can turn around on the span. The normal
    // lane centring would otherwise hold the bonnet in the original direction.
    const turning =
      Math.abs(input.turn) > 0.6 && (Math.abs(car.speed) < 9 || car.turning);
    car.turning = turning;
    if (
      !branch &&
      car.s >= fork - 50 &&
      car.s < fork &&
      Math.cos(car.yaw) > 0
    ) {
      if (input.turn < -0.3) car.exitEast = true;
      if (input.turn > 0.3) car.exitEast = false;
      if (car.exitEast) input.turn = 0;
    }
    const heading = Math.round(car.yaw / Math.PI) * Math.PI;
    if (!turning)
      car.yaw =
        heading + (car.yaw - heading) * Math.exp(-dt * (input.turn ? 2.3 : 6));
    advance(car, input, dt, eastbound ? ramp : main);
    if (!branch && car.exitEast && car.s >= fork) {
      car.exitEast = false;
      car.s -= fork;
      car.network = 'east';
    } else if (eastbound && car.s < 0) {
      car.s += fork;
      car.network = null;
    } else if (eastbound && car.s >= extent) {
      const p = east(car.s, car.x);
      car.s = p.z;
      car.x = p.x;
      car.yaw += half;
      car.network = 'fold';
    }
    return;
  }
  if (!input.turn) {
    const diff = Math.round(car.yaw / half) * half - car.yaw;
    if (Math.abs(diff) < 0.22 && (branch === 'fold' || car.x > 1004))
      car.yaw += diff * (1 - Math.exp(-7 * dt));
  }
  advance(car, input, dt, branch === 'quay' ? quay : streets);
  if (branch === 'quay') {
    if (car.x >= 1180) car.network = 'fold';
    return;
  }
  car.x -= 1576;
  car.z = car.s - 110;
  if (car.x >= -396) streetBounds(car);
  if (fleet) constrain(car, fleet, true, true);
  car.x += 1576;
  car.s = car.z + 110;
  if (car.x < 1180 && Math.abs(car.s - 650) < 4.01) car.network = 'quay';
  else if (car.x < 1180 && Math.abs(car.s - 110) < 3.01) {
    const s = extent + car.x - 1180;
    car.x = 110 - car.s;
    car.s = s;
    car.yaw -= half;
    car.network = 'east';
  }
}

// Exchange the detailed drive mesh and the instanced fleet slot. Both vehicles
// retain their own paint and pose. Only the player-controlled one needs a rig.
export function takeWheel(car, other, enamel) {
  const parked = {
    x: car.x - 1576,
    z: car.s - 110,
    yaw: car.yaw,
    spin: car.roll,
    speed: 0,
    steer: 0,
    auto: false,
    paint: enamel.getHex(),
  };
  Object.assign(car, {
    network: 'fold',
    x: other.x + 1576,
    s: other.z + 110,
    yaw: other.yaw,
    speed: other.speed,
    roll: other.spin || 0,
    steer: other.steer || 0,
    slip: 0,
    exitEast: false,
    turning: false,
  });
  enamel.setHex(other.paint);
  Object.assign(other, parked);
}
