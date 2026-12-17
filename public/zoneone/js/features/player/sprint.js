// Alternate a high launch off the right foot with a shorter catch step.
// These offsets affect the pelvis before the stance IK solve. They never
// move the collider, bob the camera, or consume the player's jump.
export function bound(phase, weight, sprint, burst) {
  const strength = weight * (0.51 + 0.49 * sprint);
  const lead = Math.sin(phase);
  const load = Math.cos(phase - 0.24);
  const flight = lead * lead;
  return {
    strength,
    height:
      strength * (flight * (0.103 + 0.021 * lead + 0.017 * burst) - 0.021),
    sway: strength * (0.029 * load + 0.014 * lead + 0.009),
    surge: strength * (0.017 * Math.sin(2 * phase - 0.35) + 0.009 * lead),
  };
}

// The returning heel folds high behind the hip, then flicks down and
// forward. Use only the free portion of this leg's cycle, leaving the
// planted arc unmodified even as stride length changes on acceleration.
export function recovery(phase, arc, strength, side) {
  const contact = Math.PI * arc;
  const t = Math.atan2(Math.sin(phase), Math.cos(phase));
  if (!strength || Math.abs(t) <= contact)
    return { reach: 0, rise: 0, pitch: 0, flare: 0 };
  const u =
    ((t < 0 ? t + 2 * Math.PI : t) - contact) / (2 * (Math.PI - contact));
  const roll = Math.cos(u * Math.PI);
  const swing = Math.sin(u * Math.PI) ** 2;
  const fold = strength * (1 - (1 - swing) ** 3);
  return {
    reach: -fold * (0.165 * Math.max(0, roll) + 0.022 * Math.min(0, roll)),
    rise: (0.212 + 0.078 * roll + 0.023 * side) * fold,
    pitch: (0.195 + 0.245 * roll) * fold,
    flare: (0.042 + 0.014 * side) * strength * swing,
  };
}

export function sprintPose(parts, gait, player, fp) {
  const w = gait.sprint * gait.move * (1 - gait.air);
  if (w < 0.001) return;
  const bank = player.sprintLean || 0;
  const burst = gait.burst;
  const transfer = Math.cos(gait.phase - 0.47);
  const coil = 0.5 + 0.5 * Math.cos(2 * gait.phase - 0.52);
  const lean = 0.07 + 0.13 * coil + 0.19 * burst + 0.05 * Math.abs(bank);
  const twist = 0.043 * Math.sin(gait.phase - 0.24);
  // Drop one shoulder past the supporting foot. Let the eyes recover
  // before the hips, and catch the turn with the outside forearm.
  const roll = 0.35 * bank - 0.13 * transfer - 0.049;
  const spine = parts.Spine.rotation;
  spine.x += w * lean;
  spine.z += w * roll;
  spine.y += w * (bank * 0.12 - twist);
  const head = parts.Skull.rotation;
  head.x -= w * lean * 0.77;
  head.z -= w * roll * 0.64;
  head.y -= w * (bank * 0.26 - twist);
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const outside = Math.max(0, bank * s);
    const arm = parts[side + 'Shoulder'].rotation;
    const elbow = parts[side + 'Elbow'].rotation;
    const hand = parts[side + 'Wrist'].rotation;
    const pump = s * Math.sin(gait.phase - 0.27);
    const reach = Math.max(0, -pump);
    // Keep the bodycam clear. Third person gets a wider loose left arm,
    // a tucked right elbow and a hand that lags through the extension.
    const trail = fp ? 0.02 : 0.12 + 0.22 * burst;
    const span = fp ? 0.44 : 0.81 - 0.18 * outside;
    arm.x += w * (trail - pump * span - arm.x);
    arm.z +=
      w * (s * (0.19 + 0.46 * outside + reach * (0.23 - s * 0.14)) - arm.z);
    elbow.x += w * (-0.79 - 0.48 * pump - 0.11 * s + 0.14 * burst - elbow.x);
    hand.x += w * (0.14 - 0.21 * s * Math.sin(gait.phase - 0.84) - hand.x);
  }
}
