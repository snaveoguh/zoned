import { crosses } from './path.js';

const speed = 6.6;
const gravity = 9.81;

// The caller supplies the forward sprint. Only supply an initial impulse:
// the ordinary player motor handles gravity, impact, and air steering.
export function gapJump(p, blocked) {
  if (!p.grounded || p.gliding || p.swimming) return 0;
  const start = p.pos;
  const dx = -Math.sin(p.yaw),
    dz = -Math.cos(p.yaw);
  const probe = start.clone();
  function sample(d, side = 0) {
    probe.x = start.x + dx * d - dz * side;
    probe.z = start.z + dz * d + dx * side;
    probe.y = start.y;
    return p._ground(probe, start.y + 0.4);
  }

  // Cheap rejection on continuous ground, including ordinary downhill steps.
  if (sample(0.46) >= start.y - 0.62) return 0;
  let lip = 0,
    floor;
  for (let i = 1; i <= 45; i++) {
    const d = 0.46 + i * 0.09;
    floor = sample(d);
    if (floor < start.y - 0.62) continue;
    if (floor > start.y + 0.55 || d < 0.82) return 0;
    lip = d;
    break;
  }
  if (!lip) return 0;

  // The ground sampler already inflates support by part of a foot radius.
  // Reserve room on both sides and beyond the landing for a braking stride.
  const distance = Math.max(3.1, lip + 1.04);
  for (let d = distance - 0.48; d <= distance + 0.64; d += 0.16) {
    for (const side of [-0.39, 0, 0.39]) {
      if (Math.abs(sample(d, side) - floor) > 0.08) return 0;
      probe.y = floor;
      if (blocked(probe, false)) return 0;
    }
  }

  const duration = distance / speed;
  const impulse = (gravity * duration) / 2 + (floor - start.y) / duration;
  // Sweep the full standing capsule. Include the launch correction in the
  // headroom envelope, but check foot clearance against the lower parabola.
  const prev = start.clone();
  for (let i = 1; i <= 48; i++) {
    const t = (duration * i) / 48;
    probe.x = start.x + dx * speed * t;
    probe.z = start.z + dz * speed * t;
    probe.y = start.y + t * (impulse - (gravity * t) / 2);
    if (blocked(probe, false) || crosses(p.col, prev, probe, 1.98)) return 0;
    prev.copy(probe);
  }
  // Semi-implicit gravity runs before translation. Compensate for the
  // maximum 50 ms frame, leaving faster frames within the landing buffer.
  return impulse + gravity * 0.025;
}
