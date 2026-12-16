// Horizontal board motor. Vertical integration and collision stay with
// Player so a board encounters the same hills, rooms and patrol gates.
const turn = Math.PI * 2;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export function skating(p, s, slope, onLand) {
  let held = false,
    power = 0,
    rhythm = 0,
    bearing = p.yaw;
  let spin = 0,
    roll = 0,
    duration = 0,
    air = 0,
    angle = 0;
  Object.assign(s, {
    trick: '',
    lean: 0,
    pitch: 0,
    crouch: 0,
    push: 0,
    load: 0,
    tuck: 0,
    flip: 0,
    spin: 0,
    impact: 0,
    combo: 0,
    clock: 0,
  });
  function trick(side, shove) {
    if (!side && !shove) return;
    roll = side;
    spin = shove ? 1 : 0;
    duration = roll && spin ? 0.68 : roll ? 0.52 : 0.41;
    s.trick =
      roll && spin
        ? 'Varial'
        : roll > 0
          ? 'Kickflip'
          : roll < 0
            ? 'Heelflip'
            : 'Shove-it';
    air = 0;
  }
  return (dt, gp) => {
    if (!(dt > 0)) return;
    const k = p.keys;
    const down = !!(k.Space || gp?.jump);
    const left =
      Number(!!(k.KeyA || k.ArrowLeft)) - Number(!!(k.KeyD || k.ArrowRight));
    const steer = clamp(left - (gp?.mx || 0), -1, 1);
    const brake = k.KeyS || k.ArrowDown || gp?.mz < -0.3;
    const push = !brake && (k.KeyW || k.ArrowUp || gp?.mz > 0.3);
    const sprint = k.ShiftLeft || k.ShiftRight || gp?.run;
    let speed = Math.hypot(p.vel.x, p.vel.z);
    s.clock = Math.max(0, s.clock - dt);
    if (!s.clock) s.combo = 0;
    s.impact *= Math.exp(-dt * 8);
    s.push = 0;
    if (p.grounded) {
      if (s.trick) {
        const clean = air >= duration && Math.abs(angle) < 0.93;
        s.impact = clean ? 0.6 : 1;
        s.combo = clean ? Math.min(8, 1 + s.combo) : 0;
        const score = (100 + Math.abs(roll) * 180 + spin * 145) * s.combo;
        s.total += score;
        s.clock = clean ? 2.25 : 0;
        if (!clean) speed *= 0.22;
        onLand(s.trick, score);
        s.trick = '';
        s.flip = s.spin = s.tuck = 0;
      }
      if (down) power = Math.min(1, power + dt * 2.3);
      p.yaw += steer * dt * (2.3 - 0.12 * Math.min(speed, 11));
      bearing = p.yaw;
      const grade = clamp(slope(bearing), -0.6, 0.6);
      s.pitch += (-Math.atan(grade) - s.pitch) * (1 - Math.exp(-dt * 12));
      if (push && !down) {
        rhythm = (rhythm + dt * (sprint ? 2.15 : 1.58)) % 1;
        s.push = Math.sin(Math.PI * rhythm) ** 2;
        speed +=
          dt *
          (sprint ? 16 : 12) *
          s.push *
          Math.max(0, 1 - speed / (sprint ? 12 : 8));
      } else rhythm = 0;
      speed = clamp(
        speed -
          dt * (0.31 + 0.009 * speed * speed + 8.4 * grade + (brake ? 12 : 0)),
        0,
        15,
      );
      if (held && !down) {
        p.grounded = false;
        p.vel.y = 3.05 + power * 1.77;
        s.trick = 'Ollie';
        air = angle = spin = roll = duration = 0;
        trick(left, !!brake);
        power = 0;
      }
    } else {
      if (down && !held && s.trick === 'Ollie') trick(left || 1, !!brake);
      p.yaw += steer * dt * 0.87;
      angle = Math.atan2(Math.sin(p.yaw - bearing), Math.cos(p.yaw - bearing));
      s.pitch *= Math.exp(-dt * 6);
    }
    if (!p.grounded && s.trick) {
      air += dt;
      const t = duration ? Math.min(1, air / duration) : 1;
      const ease = t * t * (3 - 2 * t);
      s.flip = roll * turn * ease;
      s.spin = spin * Math.PI * ease;
      s.tuck = Math.min(1, air * 9) * clamp((p.vel.y + 4) / 3, 0.22, 1);
    }
    s.crouch += (power - s.crouch) * (1 - Math.exp(-dt * 16));
    s.lean +=
      (steer * clamp(speed / 6, 0, 1) - s.lean) * (1 - Math.exp(-dt * 8));
    held = down;
    p.crouch = 0.15 + 0.4 * s.crouch + 0.29 * s.impact;
    p.vel.x = -Math.sin(bearing) * speed;
    p.vel.z = -Math.cos(bearing) * speed;
    p.vel.y -= 9.81 * dt;
  };
}
