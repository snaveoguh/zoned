// Bank through the pelvis. The head counters the pitch and the wrists lag
// behind the shoulders. Only the skeleton moves, never the flight camera.
export function glidePose(parts, w, time, bank, lateral, fp) {
  if (w < 0.001) return;
  const roll = Math.max(-1, Math.min(1, bank * 0.72 + lateral * 0.44));
  const gust = Math.sin(time * 3.9) * 0.038 + Math.sin(time * 7.3) * 0.016;
  function pose(bone, x, y, z) {
    const r = parts[bone].rotation;
    r.set(r.x + (x - r.x) * w, r.y + (y - r.y) * w, r.z + (z - r.z) * w);
  }
  const hip = parts.Pelvis.position;
  hip.y += ((fp ? 1.06 : 0.96) - hip.y) * w;
  hip.z += (-0.19 - hip.z) * w;
  pose('Pelvis', fp ? 0.42 : 0.72, 0, -0.21 * roll);
  pose('Spine', 0.29 + gust, 0.12 * roll, -0.19 * roll);
  pose('Skull', fp ? -0.55 : -0.81 - gust, -0.08 * roll, 0.23 * roll);
  for (const side of ['L', 'R']) {
    const s = side === 'R' ? 1 : -1;
    const trail = s * (0.14 + 0.07 * Math.sin(time * 3.45));
    pose(side + 'Hip', 0.06 - trail, 0, s * 0.16);
    pose(side + 'Knee', 0.87 + trail + gust, 0, 0);
    pose(side + 'Ankle', 0.23, s * 0.09, 0);
    const reach = fp ? -1.91 : -0.34;
    const spread = fp ? 0.43 : 1.12;
    pose(side + 'Shoulder', reach + s * roll * 0.26, 0, s * (spread + gust));
    pose(side + 'Elbow', -0.29 - gust, -s * 0.09, 0);
    pose(side + 'Wrist', 0.22 + 0.04 * Math.sin(time * 4.3 + s), s * 0.3, 0);
  }
}
