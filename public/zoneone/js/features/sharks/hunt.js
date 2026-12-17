// A pass starts below the surface. Freeze the line of attack on the warning,
// then test only the leading edge, even on frames that skip past the swimmer.
export function hunt() {
  const state = { phase: 'clear', x: 0, z: 0, yaw: 0, lift: 0, passes: 0 };
  let time, x, z, dx, dz, struck;
  function reset() {
    state.phase = 'clear';
    state.passes = time = 0;
    struck = false;
  }
  reset();
  function step(dt, pos, outward) {
    if (time < 4) {
      const angle = outward + (state.passes % 2 ? -1 : 1) * (0.38 + 0.67 * (1 - time / 4));
      dx = Math.sin(angle);
      dz = Math.cos(angle);
      x = pos.x;
      z = pos.z;
    }
    time += dt;
    const d = time < 4 ? 14 - 1.5 * time : 8 - 5 * (time - 4);
    state.phase = time < 4 ? 'stalk' : d > -1 ? 'rush' : 'dive';
    state.x = x + dx * d;
    state.z = z + dz * d;
    state.yaw = Math.atan2(-dx, -dz);
    state.lift = Math.max(0, 1 - Math.abs(d) / 4) * 0.48 -
      Math.max(0, 1 - time, (time - 5.8) * 1.5);
    const hit = !struck && time > 4 && d > -1 &&
      Math.hypot(state.x - pos.x, state.z - pos.z) < 1.04;
    if (hit) struck = true;
    if (time >= 7.5) {
      time = 0;
      struck = false;
      state.passes++;
    }
    return hit;
  }
  return { state, step, reset };
}
