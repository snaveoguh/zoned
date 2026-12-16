import { MathUtils } from 'three';
import { solveLeg } from '../player/gait.js';

// Share the board's frame so the boots and deck always rise and bank together.
export function hoverFrame(root, b, p) {
  const t = b.progress ?? 1;
  root.position.copy(p.pos);
  root.position.y += (b.lift || 0) + (b.hover ?? 0.2) * t;
  root.rotation.set(
    (b.pitch || 0) - (b.nose || 0),
    b.heading + Math.PI,
    b.roll || 0,
    'YXZ',
  );
}

export function rider(parts, model, b, p) {
  hoverFrame(model, b, p);
  const t = MathUtils.smoothstep(b.progress ?? 1, 0, 1);
  const bank = MathUtils.clamp((b.roll || 0) * 3, -1, 1);
  const boost = b.stand || 0,
    speed = Math.min(1, Math.abs(b.speed) / 10);
  const load = b.squash || 0;
  const drop = 0.113 * boost + 0.09 * load + 0.042 * Math.abs(bank);
  const waist = t * (1.22 - 0.19 * bank),
    lean = t * (0.14 + 0.15 * speed + 0.22 * boost);
  const tilt = t * (0.07 * bank),
    shift = 0.054 * t * bank;
  const y = 0.92 - t * (0.142 + drop);
  const advance = t * (0.063 * boost - 0.048 * bank);
  parts.Pelvis.position.set(shift, y, advance);
  parts.Pelvis.rotation.set(0, waist, 0);
  parts.Spine.rotation.set(lean, -0.62 * waist, -lean - 0.26 * bank * t, 'YXZ');
  const look = MathUtils.clamp(
    Math.atan2(Math.sin(p.yaw - b.heading), Math.cos(p.yaw - b.heading)),
    -0.63,
    0.63,
  );
  parts.Skull.rotation.set(
    -0.78 * lean - 0.32 * p.pitch,
    -0.38 * waist + look,
    lean + 0.15 * bank * t,
    'YXZ',
  );
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? -1 : 1;
    // Foot pads sit along the centreline. Transform their positions into
    // the turning pelvis frame before solving each planted leg separately.
    const x = s * (0.1 - 0.092 * t) - shift,
      z = -s * 0.313 * t - advance;
    const across = x * Math.cos(waist) - z * Math.sin(waist) - s * 0.1;
    const forward = x * Math.sin(waist) + z * Math.cos(waist);
    const { hip, knee, roll } = solveLeg(y - 0.079, across, forward);
    parts[k + 'Hip'].rotation.set(hip, 0, roll, 'ZXY');
    parts[k + 'Knee'].rotation.set(knee, 0, 0);
    parts[k + 'Ankle'].rotation.set(
      -hip - knee,
      t * (s * 0.22 - 0.06),
      -roll,
      'XZY',
    );
    const wind = Math.sin((b.phase || 0) + s) * 0.048;
    const spread = t * (0.62 + 0.33 * s * bank - 0.27 * boost);
    parts[k + 'Shoulder'].rotation.set(
      t * (0.18 + 0.34 * boost + wind + s * 0.19),
      tilt,
      s * (0.17 + spread),
    );
    parts[k + 'Elbow'].rotation.set(
      -0.27 - t * (0.12 + 0.11 * s + wind),
      0.12 * s * t,
      0,
    );
    parts[k + 'Wrist'].rotation.set(-0.16 * t, 0.19 * s * t, s * 0.13 * t);
  }
}
