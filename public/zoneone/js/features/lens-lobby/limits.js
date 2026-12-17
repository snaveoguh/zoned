export function available(remaining, lateral, height, paid) {
  return (
    paid === 4 &&
    remaining >= 0 &&
    remaining < 3.1 &&
    Math.abs(lateral) < 4 &&
    Math.abs(height) < 0.65
  );
}
export function station(x, z, stage, paid) {
  if (stage === 'roof' && Math.hypot(x, z) < 3.1) return 'archive';
  if (Math.abs(x) > 2.5) return null;
  if (z < -12.5) return stage === 'roof' ? 'down' : 'window';
  if (stage === 'roof') return null;
  if (z > 14.5) return 'exit';
  if (!paid && z >= 9 && z < 12.5) return 'gate';
  return null;
}

// Facing +Z, screen left increases local X. Every second grip returns to centre.
export function grip(n) {
  return [0, 2, 0, -2][n % 4];
}
export function climbStep(info, k, dt) {
  info.eyeOff = Math.max(0, info.eyeOff - dt);
  const n = Math.floor(info.height / 12);
  const left = grip(n + 1) > grip(n);
  info.direction = left ? 'A' : 'D';
  const eye = n % 4 === 3 && info.eyeOff <= 0;
  info.blocked = eye;
  if (
    !eye &&
    !!(k.KeyA || k.ArrowLeft) !== !!(k.KeyD || k.ArrowRight) &&
    (k.KeyW || k.ArrowUp) &&
    (left ? k.KeyA || k.ArrowLeft : k.KeyD || k.ArrowRight)
  ) {
    info.height = Math.min(12 * (n + 1), info.height + dt * 8.5);
  }
  return info.height >= 144;
}
export function climbPose(parts, info) {
  const stride = Math.sin(info.height * 1.44);
  parts.Spine.rotation.x = 0.14;
  parts.Skull.rotation.x = -0.34;
  for (const side of ['L', 'R']) {
    const reach = side === 'L' ? stride : -stride;
    parts[side + 'Shoulder'].rotation.set(
      -2.5 - 0.45 * reach,
      0,
      side === 'L' ? -0.18 : 0.18,
    );
    parts[side + 'Elbow'].rotation.x = -0.48 + 0.35 * reach;
    parts[side + 'Hip'].rotation.x = -0.72 + 0.44 * reach;
    parts[side + 'Knee'].rotation.x = 1 - 0.55 * reach;
  }
}
