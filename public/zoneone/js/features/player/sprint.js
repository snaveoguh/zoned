// Ground contact stays under the gait solver. Carve above the waist, open
// the outside shoulder and let each wrist trail its elbow through the turn.
export function sprintPose(parts, gait, player, fp) {
  const w = gait.sprint * gait.move * (1 - gait.air);
  if (w < 0.001) return;
  const bank = player.sprintLean || 0;
  const burst = gait.burst;
  const lean = 0.19 + 0.24 * burst + 0.07 * Math.abs(bank);
  const twist = 0.08 * Math.sin(gait.phase - 0.24);
  const spine = parts.Spine.rotation;
  spine.x += w * lean;
  spine.z += w * bank * 0.36;
  spine.y += w * (bank * 0.12 + twist);
  const head = parts.Skull.rotation;
  head.x -= w * lean * 0.77;
  head.z -= w * bank * 0.22;
  head.y -= w * (bank * 0.26 + twist);
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const outside = Math.max(0, bank * s);
    const arm = parts[side + 'Shoulder'].rotation;
    const elbow = parts[side + 'Elbow'].rotation;
    const hand = parts[side + 'Wrist'].rotation;
    const pump = s * Math.sin(gait.phase - 0.27);
    const sweep = Math.max(outside, burst);
    // First-person shoulders stay low and clear of the near plane.
    const trail = fp ? 0.02 : 0.19 + 0.24 * sweep;
    arm.x += w * (trail - pump * (0.51 - 0.32 * sweep) - arm.x);
    arm.z += w * (s * (0.21 + 0.46 * outside + 0.14 * burst) - arm.z);
    elbow.x += w * (-0.59 - 0.29 * pump + 0.28 * sweep - elbow.x);
    hand.x += w * (0.16 - 0.08 * s * Math.sin(gait.phase - 0.71) - hand.x);
  }
}
