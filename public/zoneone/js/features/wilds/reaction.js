// Crowd state lives on the pedestrian, never the pooled model. Heading follows
// +Z for walkers. A fall tips backwards around the feet in that local space.
const ease = (t) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
};

export function streetReactions(ctx, root) {
  const { player: p, state } = ctx;
  const people = [];
  let px, pz, car, sin, cos, travel, slide, sameLevel, alarm;
  let strikeDelay = 0,
    shoutDelay = 0;
  function knock(a, heading, vehicle) {
    a.fall = {
      heading,
      age: 0,
      slide: vehicle ? Math.min(1.6, p.speed * 0.12) : 0.42,
    };
    a.talk = 0;
    a.pace = 0;
    a.angry = 5.6;
    alarm = true;
    for (const b of people)
      if (b !== a && b.distance < 42 && !b.fall)
        b.angry = 2.1 + (b.profile.id % 7) * 0.12;
    if (!shoutDelay) {
      const outcry = vehicle
        ? ['Watch the road!', 'Get out of that car!', 'You nearly killed me!']
        : ['Back off!', 'What is wrong with you?', 'Get away from me!'];
      ctx.hud.toast(a.profile.name + ' · ' + outcry[a.profile.id % 3], 2100);
      shoutDelay = 1.3;
    }
    state.streetAlarm?.(vehicle ? 'car' : 'melee', a.profile);
  }
  function hit() {
    const w = state.wilds;
    if (
      !w?.inside ||
      w.interior ||
      w.climbing ||
      p.vehicle ||
      !p.enabled ||
      !sameLevel ||
      strikeDelay ||
      state.hud?.paused ||
      !ctx.run.active
    )
      return false;
    let nearest,
      best = Infinity;
    for (const a of people) {
      if (a.fall || a.distance > 2.05 ** 2) continue;
      const dot = -(
        Math.sin(p.yaw) * (a.X - px) +
        Math.cos(p.yaw) * (a.Z - pz)
      );
      if (dot < 0.46 * Math.sqrt(a.distance)) continue;
      const score = a.distance - 0.7 * dot;
      if (score < best) {
        nearest = a;
        best = score;
      }
    }
    if (!nearest) return false;
    strikeDelay = 0.37;
    knock(nearest, p.yaw, false);
    return true;
  }
  state.streetHit = hit;
  return {
    begin(dt) {
      alarm = false;
      strikeDelay = Math.max(0, strikeDelay - dt);
      shoutDelay = Math.max(0, shoutDelay - dt);
      px = p.pos.x - root.position.x;
      pz = p.pos.z - root.position.z;
      sameLevel = Math.abs(p.pos.y - root.position.y) < 1.25;
      car =
        sameLevel &&
        (p.vehicle?.night
          ? state.quayRide?.driver
          : state.driving?.active && state.driving.roadCar);
      if (car) {
        sin = Math.sin(car.yaw);
        cos = Math.cos(car.yaw);
        const path = Math.min(0.2, dt) * car.speed;
        travel = path * Math.cos(car.slip || 0);
        slide = -path * Math.sin(car.slip || 0);
      }
      people.length = 0;
    },
    visit(a, dt) {
      if (a.distance < 80) people.push(a);
      if (car && !a.fall && a.distance < 80) {
        const rx = a.X - px,
          rz = a.Z - pz;
        const side = rx * cos - rz * sin;
        const along = rx * sin + rz * cos;
        // Intersect the time intervals in both axes for a swept box.
        // This includes reverse and sideways travel in a handbrake drift.
        const entry =
          travel > 0
            ? (-2.42 - along) / travel
            : travel < 0
              ? (2.42 - along) / travel
              : 0;
        const exit =
          travel > 0
            ? (2.42 - along) / travel
            : travel < 0
              ? (-2.42 - along) / travel
              : 1;
        const start = Math.max(0, entry),
          end = Math.min(1, exit);
        if (
          (travel || Math.abs(along) <= 2.42) &&
          start <= end &&
          side + Math.min(slide * start, slide * end) < 1.25 &&
          side + Math.max(slide * start, slide * end) > -1.25
        ) {
          const sign = Math.sign(side) || 1;
          if (p.speed > 2.1) {
            const forward = Math.sign(car.speed) * 0.74;
            knock(
              a,
              Math.atan2(
                -sign * cos - forward * sin,
                sign * sin - forward * cos,
              ),
              true,
            );
          } else {
            // Step around a stopped coupe instead of walking through it.
            const shift = sign * 1.31 - side;
            a.X += cos * shift;
            a.Z -= sin * shift;
          }
        }
      }
      const f = a.fall;
      if (!f) return;
      const t = (f.age += dt);
      const land = ease(t / 0.36),
        rise = ease((t - 1.08) / 0.77);
      const weight = land * (1 - rise);
      a.down = weight;
      a.lift = 0.23 * weight + 0.24 * Math.sin(land * Math.PI);
      a.brace = Math.sin(rise * Math.PI);
      const drag = f.slide * ease(t / 0.59) * (1 - rise);
      a.X -= Math.sin(f.heading) * drag;
      a.Z -= Math.cos(f.heading) * drag;
      const turn = f.heading - a.heading;
      a.heading +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) *
        ease(t / 0.18) *
        (1 - rise);
      if (t >= 1.85) a.fall = null;
    },
    finish() {
      // Include witnesses evaluated after the contact in this parcel pass.
      if (alarm)
        for (const a of people)
          if (!a.fall && a.distance < 42 && !a.angry) a.angry = 2.1;
    },
    reset() {
      strikeDelay = shoutDelay = 0;
      people.length = 0;
    },
    dispose() {
      if (state.streetHit === hit) delete state.streetHit;
    },
  };
}
