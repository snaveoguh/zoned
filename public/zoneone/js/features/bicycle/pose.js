import { MathUtils } from 'three';

// Solve the leg and arm in the sagittal plane, then rotate that plane
// outwards to align with the pedal or the swept-back handlebar.
function chain(first, second, a, b, drop, reach, spread, sign) {
  const down = Math.hypot(drop, spread);
  const hinge =
    sign *
    Math.acos(
      MathUtils.clamp(
        (down * down + reach * reach - a * a - b * b) / (2 * a * b),
        -0.999,
        0.999,
      ),
    );
  const top =
    -Math.atan2(reach, down) -
    Math.atan2(b * Math.sin(hinge), a + b * Math.cos(hinge));
  first.rotation.set(top, 0, Math.atan2(spread, drop), 'YZX');
  second.rotation.set(hinge, 0, 0);
  return top + hinge;
}

export function rider(parts, model, b, p) {
  model.position.copy(p.pos);
  model.position.y += b.lift || 0;
  model.rotation.set((b.pitch || 0) - (b.nose || 0), b.heading + Math.PI, b.roll, 'YXZ');
  const t = b.progress ?? 1;
  const sit = MathUtils.smoothstep(t, 0.72, 1);
  const bend = Math.sin(Math.PI * MathUtils.smoothstep(t, 0.18, 0.84));
  const reach = Math.sin(Math.PI * MathUtils.smoothstep(t, 0, 0.53));
  const swing = Math.sin(Math.PI * sit);
  const stand = (b.stand || 0) * sit;
  const push = Math.sin(b.phase);
  const load = (b.squash || 0) * sit;
  const rise = stand * (0.073 + 0.036 * push * push) - load * (0.045 + stand * 0.065),
    lead = 0.1 * stand - 0.036 * load,
    rock = stand * 0.037 * push;
  const lean = 0.5 + (0.09 * b.speed) / 11 + 0.046 * stand + 0.22 * load;
  parts.Pelvis.position.set(
    -0.08 * swing + rock,
    0.925 + 0.072 * sit - 0.129 * bend + 0.075 * swing + rise,
    -0.117 * sit + lead,
  );
  parts.Pelvis.rotation.set(0, 0, 0);
  parts.Spine.rotation.set(
    lean * sit + 0.48 * bend,
    -0.47 * reach + 0.34 * bend,
    0.017 * Math.sin(b.phase) * sit - 0.19 * bend + 1.55 * rock,
  );
  parts.Skull.rotation.set(
    -lean * 0.88 * sit + 0.19 * bend - 0.29 * p.pitch,
    MathUtils.clamp(
      Math.atan2(Math.sin(p.yaw - b.heading), Math.cos(p.yaw - b.heading)),
      -0.65,
      0.65,
    ),
    0,
  );
  for (const key of ['L', 'R']) {
    const d = key === 'L' ? -1 : 1;
    const ankleY = 0.307 + 0.164 * d * Math.cos(b.phase) + 0.087;
    const ankleZ = 0.018 + 0.164 * d * Math.sin(b.phase) - 0.07;
    const leg = chain(
      parts[key + 'Hip'],
      parts[key + 'Knee'],
      0.43,
      0.421,
      0.997 + rise - ankleY,
      ankleZ + 0.117 - lead,
      0.036 * d - rock,
      1,
    );
    parts[key + 'Ankle'].rotation.set(
      -leg,
      0,
      -Math.atan2(0.036 * d - rock, 0.997 + rise - ankleY),
      'XZY',
    );
    const x = d * 0.273 * Math.cos(b.steer) - 0.114 * Math.sin(b.steer) - rock;
    const dz =
      0.575 -
      0.114 * Math.cos(b.steer) -
      d * 0.273 * Math.sin(b.steer) -
      0.04 +
      0.117 -
      lead -
      0.438 * Math.sin(lean);
    const dy = 0.997 + rise + 0.075 + 0.438 * Math.cos(lean) - 1.105;
    // Rotate the grip into the rocking torso's frame before solving the elbow.
    const tilt = parts.Spine.rotation.z;
    const y = dy * Math.cos(lean) - dz * Math.sin(lean) - 0.438;
    const arm = chain(
      parts[key + 'Shoulder'],
      parts[key + 'Elbow'],
      0.301,
      0.28,
      y * Math.cos(tilt) + x * Math.sin(tilt) + 0.438,
      dz * Math.cos(lean) + dy * Math.sin(lean),
      x * Math.cos(tilt) - y * Math.sin(tilt) - d * 0.207,
      -1,
    );
    parts[key + 'Wrist'].rotation.set(-lean - 0.77 - arm, 0, 0);
    if (sit < 1) {
      const blend = (joint, x, y, z) => {
        const r = parts[key + joint].rotation;
        r.set(
          MathUtils.lerp(x, r.x, sit),
          MathUtils.lerp(y, r.y, sit),
          MathUtils.lerp(z, r.z, sit),
        );
      };
      const step = d > 0 ? swing : 0;
      blend('Hip', -0.36 * bend - 0.17 * step, 0, d * 0.09 + 1.72 * step);
      blend('Knee', 0.72 * bend + 0.71 * step, 0, 0);
      blend('Ankle', -0.36 * bend - 0.35 * step, 0, -d * 0.09);
      blend(
        'Shoulder',
        d > 0 ? 0.64 * reach - 0.23 * bend : -0.82 * bend,
        0.18 * reach,
        d * (0.14 + 0.83 * reach + 0.26 * bend),
      );
      blend('Elbow', -0.21 - 0.67 * bend - 0.49 * reach, 0, 0);
      blend('Wrist', -0.08, 0, 0);
    }
  }
}
