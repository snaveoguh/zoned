// Travel is measured after collision resolution. Pushing against a wall
// should settle the gait instead of leaving the legs on a treadmill.
const tau = Math.PI * 2;
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const clamp = (v, max = 1) => Math.max(-max, Math.min(max, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function gait() {
  const pose = {
    phase: 0,
    sprint: 0,
    burst: 0,
    step: 0,
    pivot: 0,
    turn: 0,
    move: 0,
    run: 0,
    air: 0,
    compression: 0,
    lateral: 0,
    forward: 0,
    lean: 0,
    brake: 0,
    cut: 0,
    bank: 0,
    lift: 0,
    water: 0,
    crawl: 0,
    strokePhase: 0,
  };
  const feet = [foot(), foot()];
  let x,
    z,
    angle,
    speed = 0,
    riding = false,
    airborne = false,
    fallSpeed = 0,
    impact = 0;
  function reset() {
    x = undefined;
    speed = fallSpeed = impact = 0;
    riding = airborne = false;
    for (const ankle of feet) ankle.planted = false;
    for (const k in pose) pose[k] = 0;
  }
  function advance(p, dt, swimming = false, passenger = false) {
    // The ferry moves and turns the whole deck under locked controls.
    // Discard the shore anchors and rebase travel on the first frame ashore.
    if (passenger) {
      if (x !== undefined) reset();
      return pose;
    }
    const yaw = p.yaw + Math.PI;
    // Keep measuring velocity for the coat while riding, but start a fresh
    // stance when the pedals release, including interrupted dismounts.
    if ((riding && !p.bicycle) || x === undefined || Math.hypot(p.pos.x - x, p.pos.z - z) > 0.6) {
      reset();
      x = p.pos.x;
      z = p.pos.z;
      angle = yaw;
    }
    riding = !!p.bicycle;
    if (swimming || !p.grounded || riding)
      for (const ankle of feet) ankle.planted = false;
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
    // Brace briefly when planting against a change of direction. A turn of
    // the view alone should never trigger the braking response.
    const reverse = -(pose.forward * f + pose.lateral * r) / stride;
    const cross = (pose.forward * r - pose.lateral * f) / stride;
    pose.brake = ease(
      pose.brake,
      Math.max(0, reverse * pose.move, -accel),
      14,
      dt,
    );
    pose.cut = ease(pose.cut, cross * pose.move, 9, dt);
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
    pose.bank = ease(pose.bank, clamp(delta * 2.4) * pose.move, 8, dt);
    pose.water = ease(pose.water, swimming ? 1 : 0, swimming ? 11 : 13, dt);
    // Sideways motion yaws the stroke. Back-pedalling stays upright, sculling.
    const drive = clamp((pose.forward + 0.68) * 1.36);
    pose.crawl = ease(
      pose.crawl,
      swimming ? Math.max(0, drive) * Math.min(1, speed / 0.97) : 0,
      6.5,
      dt,
    );
    if (swimming || pose.water > 0.0001)
      pose.strokePhase =
        (pose.strokePhase + dt * (2.35 + 2.16 * pose.crawl + 0.47 * speed)) %
        tau;

    const vy = p.vel?.y ?? 0;
    const inFlight = !p.grounded && !swimming;
    pose.air = ease(pose.air, inFlight ? 1 : 0, inFlight ? 14 : 21, dt);
    pose.lift = ease(pose.lift, inFlight ? clamp(vy / 3.4) : 0, 18, dt);
    if (inFlight) fallSpeed = Math.max(fallSpeed, -vy);
    if (airborne && p.grounded && !swimming)
      impact = p.vel ? 0.034 + 0.112 * Math.min(1, fallSpeed / 5) : 0.105;
    if (!inFlight) fallSpeed = 0;
    airborne = inFlight;
    pose.compression = ease(pose.compression, impact, 33, dt);
    impact *= Math.exp(-10 * dt);
    // 0.76 m walking step, shorter in crouch and on lateral steps.
    const sprint = p.sprinting && p.grounded && !riding && !swimming;
    pose.sprint = ease(pose.sprint, sprint ? 1 : 0, 12, dt);
    pose.burst = ease(pose.burst, sprint ? p.sprintBurst || 0 : 0, 16, dt);
    // A longer airborne stride keeps fast dashes below four contacts/sec.
    // The rendering rig shortens the support phase to preserve leg reach.
    const extra = clamp((dist / dt - 4.4) / 4.6) * 1.04;
    const step = pose.step = 0.76 + 0.6 * pose.run - 0.15 * p.crouch -
      0.13 * Math.abs(pose.lateral) + Math.max(0, extra);
    pose.phase =
      (pose.phase +
        Math.PI * (dist / step + pivot * dt * 2 * (1 - pose.move)) * (1 - 0.8 * pose.air)) %
      tau;
    return pose;
  }
  return { advance, reset, feet };
}

// A narrower contact arc lets the heel release before an overextended
// leg forces the pelvis to dip. Keep the travel per step unchanged.
export function contactArc(run) {
  return 0.465 - 0.215 * run - 0.052 * run * (1 - run);
}
export function hipTravel(phase, run) {
  const flight = Math.sin(phase) ** 2;
  return (-0.031 - 0.032 * flight) * (1 - run) + (-0.074 + 0.028 * flight) * run;
}

// The stance half of a stride travels backwards at walking speed. The
// returning ankle swings through smoothly, then settles at heel strike.
export function cycle(phase, run, arc = 0.5 - 0.18 * run) {
  const a = wrap(phase);
  const contact = Math.PI * arc;
  // Roll over the toe before the swing. Ease the final 18 percent of
  // contact to meet the swing's zero endpoint velocity without a pop.
  const t = Math.abs(a) / contact;
  if (t <= 1) {
    const u = Math.max(0, (t - 0.82) / 0.18);
    return [-Math.sign(a) * (t + 0.18 * u * u * (1 - u)), 0];
  }
  const u = ((a < 0 ? a + tau : a) - contact) / (tau - 2 * contact);
  return [-Math.cos(Math.PI * u), Math.sin(Math.PI * u) ** 2];
}

function foot() {
  return {
    planted: false,
    heading: 0,
    correction: 0,
    x: 0,
    z: 0,
    width: 0,
    reach: 0,
    rise: 0,
    pitch: 0,
  };
}

// Hold the stance ankle in world space. Cap the correction on hard reversals,
// then hand back to the swing arc before toe-off. Offsets refer to the hip
// joint after the root translation, hip shift and pelvis turn have been applied.
export function plant(foot, phase, run, lock, x, z, yaw, width, reach, arc = 0.5 - 0.18 * run) {
  const stance = Math.abs(wrap(phase)) / (Math.PI * arc);
  foot.correction = 0;
  if (stance >= 1 || lock <= 0) {
    foot.planted = false;
  } else {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    if (!foot.planted) {
      foot.heading = yaw;
      foot.x = x + width * cos + reach * sin;
      foot.z = z - width * sin + reach * cos;
      foot.planted = true;
    }
    const dx = foot.x - x,
      dz = foot.z - z;
    const across = dx * cos - dz * sin - width;
    const along = dx * sin + dz * cos - reach;
    const end = Math.min(1, (1 - stance) / 0.26);
    const amount =
      lock *
      end *
      end *
      (3 - 2 * end) *
      Math.min(1, 0.085 / Math.max(1e-5, Math.hypot(across, along)));
    foot.correction = clamp(wrap(foot.heading - yaw), 0.21) * amount;
    width += across * amount;
    reach += along * amount;
  }
  foot.width = width;
  foot.reach = reach;
}

// Upper arms lead the wrists and flex at the elbow on the drive forwards.
// At rest, the weight changes sides much more slowly than the breathing cycle.
export function armSwing(phase, sign, move, run, forward) {
  const drive = move * (0.19 + 0.81 * forward);
  const beat = phase - 0.14;
  const swing = -sign * (Math.sin(beat) - 0.074 * Math.sin(3 * beat)) * drive;
  const lag = -sign * Math.sin(beat - 0.49) * drive;
  return {
    shoulder:
      swing * (0.38 + 0.33 * run) + 0.054 * move * Math.cos(2 * beat - 0.35),
    elbow:
      (0.135 + 0.12 * run) * lag - 0.054 * move * Math.cos(phase * 2 - 0.73),
    wrist: 0.104 * sign * move * Math.sin(beat - 0.82),
  };
}

// The GLB's knee sits 10 mm ahead of the hip and 15 mm ahead of the
// ankle in bind pose. Solve between those pivots, then undo their angles.
const thigh = Math.hypot(0.43, 0.01),
  calf = Math.hypot(0.421, 0.015);
const upperBind = Math.atan2(-0.01, 0.43),
  lowerBind = Math.atan2(0.015, 0.421);
export function solveLeg(drop, width, reach) {
  const vertical = Math.hypot(drop, width);
  const cosine =
    (vertical ** 2 + reach ** 2 - thigh ** 2 - calf ** 2) / (2 * thigh * calf);
  const hinge = Math.acos(clamp(cosine));
  const hip =
    -Math.atan2(reach, vertical) -
    Math.atan2(calf * Math.sin(hinge), thigh + calf * Math.cos(hinge)) -
    upperBind;
  return {
    hip,
    knee: hinge + upperBind - lowerBind,
    roll: Math.atan2(width, drop),
  };
}

// Weight settles on one side, the far shoulder swings through a beat later.
// Forward walking only. Preserve the reach of the sprint and interaction rigs.
export function stroll(phase, amount) {
  const load = Math.cos(phase - 0.32);
  const trail = Math.sin(phase - 0.46);
  return {
    sway: amount * (0.021 * load + 0.007),
    turn: amount * 0.065 * trail,
    shoulder: amount * (0.068 * load + 0.028),
    nod: amount * (0.038 - 0.009 * Math.cos(2 * phase - 0.73)),
    settle: amount * 0.005 * (1 + Math.sin(phase - 0.21)),
  };
}
