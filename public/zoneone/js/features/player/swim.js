// One alternating front crawl cycle, +Z forward. Shoulder pitch deliberately
// turns through a full revolution. Never interpolate those wrapped Euler angles.

const tau = 2 * Math.PI;
// Eight evenly timed keys: reach, catch, draw, push, exit and high elbow return.
// Angles in radians: shoulder, spread, elbow bend, forearm sweep, wrist flexion.
const keys = [
  [-3.02, 0.018, -0.15, -0.03, -0.03],
  [-2.56, 0.22, -0.41, -0.21, 0.12],
  [-1.34, 0.43, -1.07, -0.69, 0.2],
  [-0.61, 0.36, -0.78, -0.49, 0.14],
  [0.05, 0.22, -0.19, -0.18, -0.14],
  [0.85, 0.66, -1.14, -0.35, -0.21],
  [2.16, 0.66, -1.76, -0.38, -0.27],
  [2.98, 0.36, -0.94, -0.04, -0.17],
];
function stroke(phase, col) {
  const n = (phase * keys.length) / tau,
    i = Math.floor(n),
    t = n - i;
  const at = (k) =>
    keys[k & 7][col] + (col === 0 ? Math.floor(k / 8) * tau : 0);
  const a = at(i - 1),
    b = at(i),
    c = at(i + 1),
    d = at(i + 2);
  return (
    b +
    0.5 *
      t *
      (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  );
}

export function swimRig({ Euler, Quaternion, Vector3 }) {
  const angle = new Euler(),
    target = new Quaternion(),
    rest = new Quaternion();
  const outward = new Vector3(),
    direction = new Vector3(),
    scratch = new Vector3();
  function orient(joint, x, y, z, w) {
    target.setFromEuler(angle.set(x, y, z, 'XYZ'));
    joint.quaternion.slerp(target, w);
  }

  return function swimmingPose(parts, pose, fp, pitch) {
    const { water: w, crawl: k, strokePhase: q, bank } = pose;
    if (w < 0.0001) return;
    // Keep the shoulders near the surface as the pelvis rises from treading.
    // The bodycam sits just forward of the neck. Let the recovering arm clear it.
    const tilt = 0.27 + 0.99 * k,
      roll = 0.26 * k * Math.sin(q + 0.22);
    const hip = parts.Pelvis;
    const heading = (fp ? 0.29 : 0.72) * (pose.lateral || 0) * k;
    const offset = (fp ? 0.41 : 0.56) * Math.sin(tilt);
    hip.position.lerp(
      {
        x: -0.04 * bank - Math.sin(heading) * offset,
        y: 1.05 - 0.54 * Math.cos(tilt) + 0.022 * Math.sin(2 * q),
        z: -offset * Math.cos(heading),
      },
      w,
    );
    angle.set(tilt, roll * 0.41, 0.028 * Math.sin(2 * q), 'XYZ');
    target
      .setFromEuler(angle)
      .premultiply(rest.setFromEuler(angle.set(0, heading, 0)));
    hip.quaternion.slerp(target, w);
    orient(parts.Spine, -0.064, roll * 0.59, -0.055 * bank, w);
    orient(
      parts.Skull,
      -tilt * 0.72 - 0.26 * pitch,
      0.29 * k * Math.max(0, Math.sin(q)) - 0.45 * roll,
      -0.38 * roll,
      w,
    );
    for (const l of ['L', 'R']) {
      const s = l === 'L' ? -1 : 1;
      const a = q + (s > 0 ? Math.PI : 0);
      const wave = Math.sin(a),
        kick = Math.sin(3 * a);
      const arm = parts[l + 'Shoulder'];
      // Use the outward hemisphere for both poses. Interpolating shoulder
      // pitch directly makes a recovering arm flip at the wrap to the catch.
      outward.set(s, 0, 0);
      direction
        .set(0, -1, 0)
        .applyEuler(
          angle.set(
            -1.22 + 0.23 * wave,
            s * 0.16,
            s * (0.79 + 0.36 * Math.cos(a)),
          ),
        );
      scratch
        .set(0, -1, 0)
        .applyEuler(angle.set(stroke(a, 0), 0, s * stroke(a, 1)));
      direction.lerp(scratch, k).normalize();
      target.setFromUnitVectors(outward, direction);
      rest.setFromEuler(angle.set(0, 0, (s * Math.PI) / 2));
      arm.quaternion.slerp(target.multiply(rest), w);
      const recover = Math.max(0, -wave);
      orient(
        parts[l + 'Elbow'],
        (-0.49 + 0.26 * wave) * (1 - k) +
          k * stroke(a, 2) * (1 - 0.75 * recover),
        0,
        s * (-0.39 * (1 - k) + k * (stroke(a, 3) + 1.32 * recover)),
        w,
      );
      orient(
        parts[l + 'Wrist'],
        0.19 * Math.cos(a) * (1 - k) + k * stroke(a, 4),
        s * 0.31,
        -s * 0.08,
        w,
      );
      orient(
        parts[l + 'Hip'],
        (-0.45 + 0.41 * wave) * (1 - k) + k * (-0.11 + 0.21 * kick),
        0,
        s * (0.37 - 0.29 * k),
        w,
      );
      orient(
        parts[l + 'Knee'],
        (0.79 - 0.37 * Math.sin(a - 0.82)) * (1 - k) +
          k * (0.26 - 0.21 * Math.sin(3 * a - 0.7)),
        0,
        0,
        w,
      );
      orient(parts[l + 'Ankle'], 0.48 + 0.28 * k + 0.11 * wave, s * 0.11, 0, w);
    }
  };
}
