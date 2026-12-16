// Forward stumble authored against the runner's 15-joint bind pose. Time is
// the remaining simulation time, so a pause holds both the wrists and eye.
import { solveLeg } from './gait.js';

function ease(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}
const mix = (from, to, amount) => from + (to - from) * amount;

export function tumble(parts, camera, player, remaining, fp) {
  const t = 1.65 - remaining;
  const w = ease(t / 0.19) * ease(remaining / 0.27);
  const collapse = ease((t - 0.075) / 0.39);
  const rise = ease((t - 0.96) / 0.63);
  const down = collapse * (1 - rise);
  const thrust = ease((t - 0.8) / 0.28) * (1 - ease((t - 1.08) / 0.31));
  const bounce = Math.sin(Math.min(Math.PI, Math.max(0, t - 0.47) * 19));
  const catchFall = ease((t - 0.1) / 0.24) * (1 - ease((t - 0.81) / 0.56));
  const lean = 0.22 + 0.98 * down - 0.24 * thrust - 0.075 * bounce;
  const y = 0.872 - 0.461 * down + 0.029 * bounce;
  const pelvis = parts.Pelvis;
  pelvis.position.y = mix(pelvis.position.y, y, w);
  pelvis.position.z = mix(pelvis.position.z, -0.12 * down, w);
  pelvis.position.x = mix(pelvis.position.x, 0.05 * thrust - 0.031 * down, w);

  function pose(joint, x, y, z) {
    const r = parts[joint].rotation;
    r.set(mix(r.x, x, w), mix(r.y, y, w), mix(r.z, z, w));
  }

  pose('Pelvis', 0, 0, 0);
  pose('Spine', lean, -0.12 * thrust, 0.065 * down - 0.093 * thrust);
  pose('Skull', -0.37 * down + 0.09 * bounce, 0.065 * down, -0.084 * down);
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    // Drop onto the shins and step one foot forward under the pushing arm.
    const plant =
      s === 1 ? ease((t - 0.86) / 0.31) * (1 - ease((t - 1.23) / 0.31)) : 0;
    const foot = solveLeg(
      y - 0.081 - 0.034 * down * (1 - plant),
      0.063 * s,
      -0.164 * down + 0.36 * plant + 0.025 * s,
    );
    pose(side + 'Hip', foot.hip, 0, foot.roll);
    pose(side + 'Knee', foot.knee, 0, 0);
    pose(
      side + 'Ankle',
      -foot.hip - foot.knee + 0.19 * down * (1 - plant),
      s * 0.12,
      -foot.roll,
    );

    // Throw the hands out before landing, absorb the contact at the elbows,
    // then push up with the right arm a fraction earlier than the left.
    const reach =
      ease((t - 0.035 - s * 0.016) / 0.27) *
      (1 - ease((t - 0.93 + s * 0.044) / 0.47));
    const absorb = ease((t - 0.31) / 0.15) * (1 - ease((t - 0.78) / 0.28));
    pose(
      side + 'Shoulder',
      -0.18 - 1.52 * reach + 0.61 * absorb,
      0,
      s * (0.51 - 0.38 * reach),
    );
    pose(side + 'Elbow', -0.25 - 0.46 * absorb - 0.16 * thrust, -s * 0.11, 0);
    pose(side + 'Wrist', -0.91 * catchFall, 0, s * 0.11);
  }
  // The controller rebuilds the camera each frame. Never rotate the player's
  // look direction or move the collision capsule when the body goes down.
  const view = w * down;
  if (fp) {
    camera.position.y = mix(
      camera.position.y,
      player.pos.y + 0.79 + 0.03 * bounce,
      view,
    );
    camera.rotateX((-0.84 - player.pitch) * view);
    if (!player.reducePan) camera.rotateZ(0.068 * view);
  } else if (!player.reducePan) camera.rotateX(-0.155 * view);
}
