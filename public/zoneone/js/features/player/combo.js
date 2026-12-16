// A single buffered beat. The short recovery after the third motion cannot
// queue another opener. No wall clock, pending callbacks or saved contacts.
const durations = [0, 0.38, 0.42, 0.66];
export function chain(contact) {
  const state = { beat: 0, phase: 0, queued: false, hit: false };
  function reset() {
    Object.assign(state, { beat: 0, phase: 0, queued: false, hit: false });
  }
  function start(beat) {
    reset();
    state.beat = beat;
    // Preserve the route's immediate shove on the leading edge of Q.
    if (beat === 1) state.hit = contact(beat);
  }
  function press() {
    if (!state.beat) start(1);
    else if (state.beat < 3) state.queued = true;
  }
  function advance(dt) {
    while (state.beat && dt > 0) {
      const duration = durations[state.beat];
      const t = Math.min(dt, (1 - state.phase) * duration);
      const prev = state.phase;
      state.phase = Math.min(1, state.phase + t / duration);
      dt -= t;
      if (state.beat > 1 && prev < 0.44 && state.phase >= 0.44)
        state.hit = contact(state.beat);
      if (state.phase >= 1 - 1e-9) {
        if (state.queued) start(state.beat + 1);
        else reset();
      }
    }
  }
  return { state, press, reset, advance };
}

function ease(x) {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
}

// Overlay on the live IK solution. Blend out at both ends of every beat so
// a queued motion can start from the current walk, not a frozen bind pose.
export function comboPose(parts, model, ctx) {
  const state = ctx.state.route?.combo;
  if (
    !state?.beat ||
    ctx.state.parkour?.move ||
    !ctx.player.grounded ||
    ctx.player.vehicle ||
    ctx.player.bicycle ||
    !model.visible
  )
    return;
  const { beat, phase: t } = state;
  const kick = beat === 3;
  const sign = beat === 2 ? 1 : -1;
  const weight = ease(t / 0.25) * ease((1 - t) / 0.36);
  const accent = ease((t - 0.16) / 0.28) * ease((0.81 - t) / 0.37);
  const twist = sign * (0.29 * weight - 0.68 * accent);
  const blend = (from, to) => from + (to - from) * weight;
  const { Pelvis, Spine, Skull } = parts;
  Pelvis.position.y -= weight * (kick ? 0.048 : 0.026);
  Spine.rotation.y += twist;
  Skull.rotation.y -= twist * 0.77;
  Spine.rotation.x += kick ? -0.25 * accent : 0.17 * accent;
  Spine.rotation.z += sign * accent * (kick ? 0.29 : 0.08);
  for (const side of ['L', 'R']) {
    const d = side === 'L' ? -1 : 1;
    const reach = d === sign && !kick ? accent : 0;
    const arm = parts[side + 'Shoulder'].rotation;
    const elbow = parts[side + 'Elbow'].rotation;
    arm.x = blend(arm.x, -0.48 - 1.1 * reach);
    arm.z = blend(arm.z, d * (0.24 - reach * 0.2 + (kick ? accent * 0.65 : 0)));
    arm.y = blend(arm.y, -d * (0.27 - 0.18 * reach));
    elbow.x = blend(elbow.x, -1.76 + 1.61 * reach);
    elbow.z = blend(elbow.z, -d * 0.2 * (1 - reach));
  }
  if (kick) {
    const hip = parts.RHip.rotation;
    hip.x = blend(hip.x, -1.54 - 0.32 * accent);
    hip.z = blend(hip.z, 0.22 + 0.38 * accent);
    parts.RKnee.rotation.x = blend(
      parts.RKnee.rotation.x,
      1.67 - 1.45 * accent,
    );
    parts.RAnkle.rotation.x = blend(parts.RAnkle.rotation.x, 0.15);
  }
}
