// A missed beat breaks the chain. Time comes from the simulation so the
// impact freeze and the low posture survive a pause without wall timers.
export function stagger() {
  const pose = { beat: 0, time: 0, down: 0, kick: 0, side: 1, broken: false };
  function reset() {
    Object.assign(pose, {
      beat: 0,
      time: 0,
      down: 0,
      kick: 0,
      side: 1,
      broken: false,
    });
  }
  function strike(beat, style) {
    if (pose.broken || (beat !== 1 && pose.beat + 1 !== beat)) return false;
    pose.beat = beat;
    pose.time = 0;
    pose.side = style === 'left' ? -1 : style === 'right' ? 1 : -pose.side;
    pose.broken = beat === 3;
    pose.kick = pose.side * (beat === 1 ? 0.55 : 1);
    return true;
  }
  function advance(dt) {
    if (!pose.beat) return pose;
    pose.time += dt;
    const t = Math.max(0, pose.time - (pose.broken ? 0.092 : 0.05));
    const u = Math.min(1, t / 0.32);
    pose.kick =
      pose.side *
      (pose.beat === 1 ? 0.55 : 1) *
      Math.cos(t * 15) *
      Math.exp(-7 * t);
    pose.down = pose.broken
      ? u * u * (3 - 2 * u) -
        0.11 *
          Math.max(0, Math.sin(Math.max(0, t - 0.32) * 18)) *
          Math.exp(-10 * Math.max(0, t - 0.32))
      : 0;
    if (!pose.broken && t > 0.72) reset();
    return pose;
  }
  return { strike, reset, advance, pose };
}
