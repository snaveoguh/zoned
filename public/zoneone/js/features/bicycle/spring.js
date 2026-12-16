// The motor remains on the navigable road, including gate and shop clamps.
// Integrate the rider's vertical travel against the changing road elevation.
const gravity = 9.81;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function bikeSpring() {
  let rise, velocity, slope, travel, load, compression, rebound, armed, held;
  function reset(b, key = false) {
    rise = velocity = slope = travel = load = compression = rebound = 0;
    held = !!key;
    armed = false;
    b.lift = b.squash = b.nose = 0;
  }

  function tick(b, dt, distance, elevationChange, key) {
    if (!(dt > 0)) return;
    const rolling = clamp(distance / dt, 0, 11);
    const road =
      distance > 1e-5 ? clamp(elevationChange / distance, -0.32, 0.32) : 0;
    const crest = rolling * (slope - road);
    const grounded = rise <= 0;

    if (grounded && key && !held) armed = true;
    if (armed && key) load = Math.min(1, load + dt / 0.55);
    const jump = armed && !key;
    held = !!key;
    // Carry vertical momentum across a break in grade, including a downhill lip.
    // Ignore small grade changes at walking speed and deceleration on a slope.
    const launch =
      jump || (rolling > 4 && crest > Math.max(0.42, gravity * dt));
    if (grounded && launch) {
      velocity = rolling * slope + (jump ? 1.82 + 2.38 * load : 0);
      armed = false;
      load = 0;
    }
    if (!grounded || launch) {
      rise += dt * (velocity - 0.5 * gravity * dt) - elevationChange;
      velocity -= gravity * dt;
      if (rise <= 0) {
        // The tyre takes the first impulse. A damped spring lets the rider
        // settle behind it instead of snapping upright on the contact frame.
        rebound += clamp((rolling * road - velocity) * 8, 0, 35);
        rise = velocity = 0;
      }
    }

    travel += distance;
    slope = road;
    const steps = Math.ceil(dt * 120),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      rebound += ((load - compression) * 390 - 29 * rebound) * h;
      compression += rebound * h;
    }
    if (!load && Math.abs(compression) + Math.abs(rebound) < 0.0001)
      compression = rebound = 0;

    // Two overlapping wavelengths of joins in the deck, sampled at the
    // tyres. Their amplitude disappears at rest and when leaving the deck.
    const rumble = (rolling / 11) * (1 - clamp(rise * 14, 0, 1));
    const seams =
      0.5 + 0.29 * Math.sin(travel * 3.12) + 0.21 * Math.sin(travel * 5.78);
    b.lift = rise + 0.012 * seams * rumble;
    b.squash = clamp(compression + 0.052 * rumble * (1 - seams), 0, 1);
    const tilt = clamp(
      (velocity - rolling * road) * 0.084 + 0.035,
      -0.14,
      0.23,
    );
    b.nose =
      tilt * clamp(rise * 6.8, 0, 1) + 0.008 * rumble * Math.sin(travel * 3.12);
  }
  return { reset, tick };
}
