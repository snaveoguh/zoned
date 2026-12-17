// A single buffered beat. The short recovery after the third motion cannot
// queue another opener. No wall clock, pending callbacks or saved contacts.
const durations = [0, 0.38, 0.42, 0.66];
export function chain(contact) {
  const state = { guard: 0, rest: 0, riposte: 0, style: 'straight' };
  let next;
  function clearBeat() {
    Object.assign(state, { beat: 0, phase: 0, queued: false, hit: false });
  }
  // Timed guard. A successful read unlocks a separate counter animation.
  function guard() {
    if (state.rest || state.beat) return false;
    state.guard = 0.46;
    state.rest = 0.98;
    return true;
  }
  function reset() {
    clearBeat();
    state.guard = state.rest = state.riposte = 0;
  }
  reset();
  function start(beat, style) {
    clearBeat();
    state.beat = beat;
    state.style = style;
    // Preserve the route's immediate shove on the leading edge of Q.
    if (beat === 1) state.hit = contact(beat, style);
  }
  function press(style = 'straight') {
    state.guard = 0;
    if (!state.beat) {
      start(1, state.riposte ? 'reversal' : style);
      state.riposte = 0;
    } else if (state.beat < 3 && !state.queued) {
      state.queued = true;
      next = style;
    }
  }
  function advance(dt) {
    for (const field of ['guard', 'rest', 'riposte'])
      state[field] = Math.max(0, state[field] - dt);
    while (state.beat && dt > 0) {
      const duration = durations[state.beat];
      const t = Math.min(dt, (1 - state.phase) * duration);
      const prev = state.phase;
      state.phase = Math.min(1, state.phase + t / duration);
      dt -= t;
      if (state.beat > 1 && prev < 0.44 && state.phase >= 0.44)
        state.hit = contact(state.beat, state.style);
      if (state.phase >= 1 - 1e-9) {
        if (state.queued) start(state.beat + 1, next);
        else clearBeat();
      }
    }
  }
  return { state, press, reset, advance, guard, clearBeat };
}

export function defend(ctx) {
  const { route, parkour } = ctx.state;
  const a = route?.combo;
  if (
    !a ||
    a.riposte ||
    ctx.player.bicycle ||
    ctx.player.vehicle ||
    ctx.player.skate
  )
    return false;
  const evade =
    parkour?.move === 'dash' && parkour.phase >= 0.08 && parkour.phase <= 0.78;
  if (!evade && !(a.guard > 0.08 && a.guard < 0.45)) return false;
  a.riposte = 0.68;
  ctx.hud.toast(evade ? 'SLIP  ·  Q REVERSAL' : 'GUARD  ·  Q REVERSAL', 750);
  ctx.sound.burst(460, 3, 0.15, 0.26);
  return true;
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
    (!state?.beat && !state?.guard) ||
    ctx.state.parkour?.move ||
    !ctx.player.grounded ||
    ctx.player.vehicle ||
    ctx.player.bicycle ||
    !model.visible
  )
    return;
  const { beat, phase: t } = state;
  const close = ctx.player.mode === 'fp';
  const guarding = !beat;
  const lateral = state.style === 'left' ? -1 : state.style === 'right' ? 1 : 0;
  const sweep = !!lateral && !guarding;
  const reverse = state.style === 'reversal' && !guarding;
  const knee = state.style === 'rise' && !guarding && beat !== 3;
  const kick = beat === 3 || knee;
  const sign = sweep ? lateral : beat === 2 ? 1 : -1;
  const weight = guarding
    ? ease((0.46 - state.guard) / 0.1) * ease(state.guard / 0.11)
    : ease(t / 0.25) * ease((1 - t) / 0.36);
  const accent = guarding ? 0 : ease((t - 0.16) / 0.28) * ease((0.81 - t) / 0.37);
  const twist = guarding
    ? 0
    : sign *
      (0.29 * weight - (sweep ? 1.06 : 0.68) * accent) *
      (close ? 0.6 : 1);
  const blend = (from, to) => from + (to - from) * weight;
  const { Pelvis, Spine, Skull } = parts;
  Pelvis.position.y -= weight * (kick ? 0.048 : 0.026);
  Spine.rotation.y += twist;
  Skull.rotation.y -= twist * 0.77;
  Spine.rotation.x += kick ? -0.25 * accent : 0.17 * accent;
  Spine.rotation.z += sign * accent * (kick ? 0.29 : 0.08);
  if (sweep) Spine.rotation.z += lateral * 0.18 * weight;
  if (reverse) Spine.rotation.x -= 0.32 * weight;
  for (const side of ['L', 'R']) {
    const d = side === 'L' ? -1 : 1;
    const reach = !kick && (d === sign || reverse) ? accent : 0;
    const arm = parts[side + 'Shoulder'].rotation;
    const elbow = parts[side + 'Elbow'].rotation;
    arm.x = blend(
      arm.x,
      (close ? -0.94 : -0.55) -
        (close ? 0.86 : 1.1) * reach -
        (guarding ? 0.3 : 0),
    );
    arm.z = blend(arm.z, d * (0.24 - reach * 0.2 + (kick ? accent * 0.65 : 0)));
    arm.y = blend(
      arm.y,
      -d * (0.27 - 0.18 * reach) + (sweep ? d * (0.52 - 1.01 * accent) : 0),
    );
    elbow.x = blend(elbow.x, -1.76 + (sweep ? 1.04 : 1.61) * reach);
    elbow.z = blend(elbow.z, -d * 0.2 * (1 - reach));
    const wrist = parts[side + 'Wrist'].rotation;
    // Keep the centre clear. Show the glove backs in guard and rotate
    // the leading knuckles over just before contact.
    wrist.y = blend(wrist.y, -d * (guarding ? 1.13 : .32 + .95 * reach));
    if (guarding) {
      arm.x = blend(arm.x, -1.06 + d * .056);
      elbow.x = blend(elbow.x, -1.63 - d * .052);
      wrist.x = blend(wrist.x, -.21);
    }
  }
  if (kick) {
    const leg = lateral < 0 ? 'L' : 'R';
    const hip = parts[leg + 'Hip'].rotation;
    hip.x = blend(hip.x, -1.54 - 0.32 * accent);
    hip.z = blend(
      hip.z,
      (leg === 'L' ? -1 : 1) * (0.22 + (sweep ? 0.82 : 0.38) * accent),
    );
    parts[leg + 'Knee'].rotation.x = blend(
      parts[leg + 'Knee'].rotation.x,
      1.67 - (knee ? 0.17 : 1.45) * accent,
    );
    parts[leg + 'Ankle'].rotation.x = blend(
      parts[leg + 'Ankle'].rotation.x,
      0.15,
    );
  }
}
