// Coordinates are local to the Night Swim street, in metres. Keep the lane
// centre independent of the parked cars' current poses after a player takes one.
const half = 2.28,
  width = 1.04,
  end = 138,
  start = -30;
const bends = [
  [-6, 0],
  [10, -0.99],
  [23, 0.99],
  [48, -0.99],
  [85, 0.99],
  [102, 0],
];

function lane(x, dir, through) {
  if (through) return 2.85;
  let offset = 0;
  for (let i = 1; i < bends.length; i++) {
    const [a, from] = bends[i - 1],
      [b, to] = bends[i];
    if (x >= a && x < b) {
      const t = (x - a) / (b - a);
      offset = from + (to - from) * t * t * (3 - 2 * t);
      break;
    }
  }
  return 1.26 * dir + offset;
}
function align(car, x) {
  const dir = car.dir;
  car.x = x;
  car.z = lane(x, dir, car.through);
  car.yaw =
    (dir * Math.PI) / 2 -
    Math.atan(
      lane(x + 0.5, dir, car.through) - lane(x - 0.5, dir, car.through),
    );
}
export function createFleet(through = false) {
  const fleet = bends.slice(1, -1).map(([x, offset]) => ({
    x,
    z: through ? -2.85 : -2.7 * Math.sign(offset),
    yaw: (-Math.sign(offset) * Math.PI) / 2,
    speed: 0,
    auto: false,
  }));
  for (const [x, dir, cruise] of [
    [32, -1, 5.6],
    [55, 1, 7.1],
    [101, -1, 6.4],
    [-16, 1, 6.3],
  ]) {
    const car = {
      through,
      dir: through ? 1 : dir,
      cruise,
      speed: cruise,
      auto: true,
      spin: 0,
    };
    align(car, x);
    fleet.push(car);
  }
  return fleet;
}

function extent(car, x, z) {
  const s = Math.sin(car.yaw),
    c = Math.cos(car.yaw);
  return half * Math.abs(s * x + c * z) + width * Math.abs(c * x - s * z);
}

// Oriented rectangle contact, including glancing impacts on angled doors.
function contact(a, b) {
  const dx = a.x - b.x,
    dz = a.z - b.z;
  if (dx * dx + dz * dz > 26) return null;
  let depth = Infinity,
    nx,
    nz;
  for (const body of [a, b]) {
    const s = Math.sin(body.yaw),
      c = Math.cos(body.yaw);
    for (let axis = 0; axis < 2; axis++) {
      const x = axis ? c : s,
        z = axis ? -s : c;
      const d = dx * x + dz * z;
      const overlap = extent(a, x, z) + extent(b, x, z) - Math.abs(d);
      if (overlap <= 0) return null;
      if (overlap < depth) {
        depth = overlap;
        nx = d < 0 ? -x : x;
        nz = d < 0 ? -z : z;
      }
    }
  }
  return { depth, nx, nz };
}
function absorb(car, nx, nz) {
  const approach = Math.sin(car.yaw) * nx + Math.cos(car.yaw) * nz;
  if (approach * car.speed < 0)
    car.speed *= Math.max(0, 1 - 1.08 * approach * approach);
}
export function constrain(car, fleet, openEnds = false, openSides = false) {
  let hit = false;
  const maxZ = 4.3 - extent(car, 0, 1),
    pad = extent(car, 1, 0);
  for (let pass = 0; pass < 4; pass++) {
    let corrected = false;
    for (const other of fleet) {
      if (other === car) continue;
      const c = contact(car, other);
      if (!c) continue;
      car.x += c.nx * (c.depth + 0.001);
      car.z += c.nz * (c.depth + 0.001);
      absorb(car, c.nx, c.nz);
      corrected = true;
    }
    const x = openEnds
      ? car.x
      : Math.min(end - pad, Math.max(start + pad, car.x));
    const z = openSides ? car.z : Math.min(maxZ, Math.max(-maxZ, car.z));
    if (x !== car.x) {
      absorb(car, Math.sign(x - car.x), 0);
      corrected = true;
    }
    if (z !== car.z) {
      absorb(car, 0, Math.sign(z - car.z));
      corrected = true;
    }
    car.x = x;
    car.z = z;
    if (!corrected) break;
    hit = true;
  }
  return hit;
}

function run(car, fleet, driver, ped, dt) {
  const dir = car.dir;
  let gap = Infinity;
  if (ped) {
    const ahead = (ped.x - car.x) * dir;
    if (ahead > 0 && Math.abs(lane(ped.x, dir, car.through) - ped.z) < 1.6)
      gap = ahead - half - 0.87;
  }
  for (const other of fleet) {
    if (car === other) continue;
    const ahead = (other.x - car.x) * dir;
    if (ahead <= 0 || ahead > 25) continue;
    if (other.auto && other !== driver && other.dir !== dir) continue;
    if (
      Math.abs(lane(other.x, dir, car.through) - other.z) <
      width + extent(other, 0, 1) + 0.14
    )
      gap = Math.min(gap, ahead - half - extent(other, 1, 0) - 0.85);
  }
  // Keep a reaction margin and cap the stopping distance on the wet surface.
  const target = Math.min(car.cruise, Math.sqrt(8 * Math.max(0, gap)));
  const speed = Math.max(
    car.speed - 5 * dt,
    Math.min(target, car.speed + 2.5 * dt),
  );
  car.braking = speed < car.speed || target === 0;
  const step = Math.max(0, Math.min(gap, speed * dt));
  const oldX = car.x,
    oldYaw = car.yaw;
  let x = oldX + dir * step;
  const wraps = x > end + 10 || x < start - 10;
  if (wraps) x = dir > 0 ? start - 10 : end + 10;
  align(car, x);
  if (
    fleet.some((other) => other !== car && contact(car, other)) ||
    (wraps && ped && Math.hypot(x - ped.x, car.z - ped.z) < 4)
  ) {
    align(car, oldX);
    car.speed = 0;
    car.braking = true;
    return;
  }
  car.speed = speed;
  car.spin += step / (0.314 * 1.08);
  car.steer =
    wraps || step < 0.001 ? 0 : Math.atan((2.68 * (car.yaw - oldYaw)) / step);
  car.pitch =
    (car.pitch || 0) * Math.exp(-8 * dt) +
    (car.braking ? 0.014 : 0) * (1 - Math.exp(-8 * dt));
}

export function traffic(fleet, driver, ped, dt) {
  if (driver) driver.auto = false;
  const frames = Math.ceil(dt * 30);
  for (let k = 0; k < frames; k++)
    for (const car of fleet)
      if (car.auto) run(car, fleet, driver, ped, dt / frames);
}
