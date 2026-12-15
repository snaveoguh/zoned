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
  model.rotation.set(0, b.heading + Math.PI, b.roll, 'YXZ');
  const lean = 0.5 + (0.09 * b.speed) / 11;
  parts.Pelvis.position.set(0, 0.997, -0.117);
  parts.Pelvis.rotation.set(0, 0, 0);
  parts.Spine.rotation.set(lean, 0, 0.017 * Math.sin(b.phase));
  parts.Skull.rotation.set(
    -lean * 0.88 - 0.29 * p.pitch,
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
      0.997 - ankleY,
      ankleZ + 0.117,
      0.036 * d,
      1,
    );
    parts[key + 'Ankle'].rotation.set(
      -leg,
      0,
      -Math.atan2(0.036 * d, 0.997 - ankleY),
      'XZY',
    );
    const dx =
      d * 0.273 * Math.cos(b.steer) - 0.114 * Math.sin(b.steer) - d * 0.207;
    const dz =
      0.575 -
      0.114 * Math.cos(b.steer) -
      d * 0.273 * Math.sin(b.steer) -
      0.04 +
      0.117 -
      0.438 * Math.sin(lean);
    const dy = 0.997 + 0.075 + 0.438 * Math.cos(lean) - 1.105;
    const arm = chain(
      parts[key + 'Shoulder'],
      parts[key + 'Elbow'],
      0.301,
      0.28,
      dy * Math.cos(lean) - dz * Math.sin(lean),
      dz * Math.cos(lean) + dy * Math.sin(lean),
      dx,
      -1,
    );
    parts[key + 'Wrist'].rotation.set(-lean - 0.77 - arm, 0, 0);
  }
}
