import { crosses, ease } from './path.js';

const clamp = (v, a, b) => Math.max(a, Math.min(v, b));

// Resolve a real face, including which way is camera-right when looking at it.
// A flush continuation above the wall must never turn into a phantom lip.
export function airborneLip(p, box, axis, normal, blocked = () => false) {
  const { min, max } = box;
  const tangent = axis === 'x' ? 'z' : 'x';
  const nx = axis === 'x' ? normal : 0,
    nz = axis === 'z' ? normal : 0;
  const mid = (min[tangent] + max[tangent]) * 0.5;
  const face = (normal > 0 ? max : min)[axis];
  const distance = normal * (p.pos[axis] - face);
  const height = max.y - p.pos.y;
  const depth = max[axis] - min[axis];
  const limit = (max[tangent] - min[tangent]) * 0.5 - 0.32;
  if (
    distance < 0.259 ||
    distance > 0.98 ||
    height < 0.999 ||
    height > 2.041 ||
    depth < 0.62 ||
    limit < 0 ||
    Math.abs(p.pos[tangent] - mid) > limit + 0.22
  )
    return null;
  const along = (p.pos[tangent] - mid) * (nz - nx);
  const glide = (p.vel.x * nz - p.vel.z * nx) * 0.062;
  const edge = {
    nx,
    nz,
    top: max.y,
    depth,
    limit,
    x: nx ? face : mid,
    z: nz ? face : mid,
    along: clamp(along + glide, -limit, limit),
    airborne: true,
    blocked,
    speed: Math.hypot(p.vel.x, p.vel.z),
    grip: Math.min(1.91, height + 0.14),
  };
  // Carry the incoming stride into the grab. Discard sideways travel if a
  // pillar obstructs the intended hand placement.
  const hold = p.pos.clone();
  for (const target of [edge.along, clamp(along, -limit, limit)]) {
    edge.along = target;
    lipPoint(edge, 0, hold);
    if (
      !blocked(hold, false) &&
      !crosses(p.col, p.pos, hold, 1.75) &&
      canPull(p, edge)
    )
      return edge;
  }
  return null;
}

// Lift outside the facade, vault just above the rim, then plant the feet.
// The same path is swept before accepting a lip and during the transition.
export function lipPoint(edge, t, out) {
  const advance = ease((t - 0.48) / 0.52);
  const depth = 0.36 - (0.36 + Math.min(edge.depth * 0.5, 0.85)) * advance;
  const top =
    edge.top -
    edge.grip * (1 - ease(t / 0.54)) +
    0.12 * Math.sin(Math.PI * ease((t - 0.36) / 0.64));
  return out.set(
    edge.x + edge.nx * depth + edge.nz * edge.along,
    top,
    edge.z + edge.nz * depth - edge.nx * edge.along,
  );
}

export function canPull(p, edge) {
  const a = lipPoint(edge, 0, p.pos.clone()),
    b = a.clone();
  for (let i = 1; i <= 20; i++) {
    lipPoint(edge, i / 20, b);
    if (edge.blocked(b, false) || crosses(p.col, a, b, 1.75)) return false;
    a.copy(b);
  }
  return Math.abs(p._ground(b, edge.top) - edge.top) < 0.01;
}
