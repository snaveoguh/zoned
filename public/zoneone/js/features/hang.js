import { airborneLip, lipPoint, canPull } from './parkour/ledge.js';
import { crosses } from './parkour/path.js';
import { registerSystem } from '../systems.js';

const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
function ease(x) {
  const f = clamp(x, 0, 1);
  return f * f * (3 - 2 * f);
}

// Signed normal points away from the wall. The tangent is camera-right when
// facing the wall. Keep both hands inside the same face at the corners.
export function lip(p, b, base, height, parapet = 0) {
  const x = p.x - base.x - b.x,
    z = p.z - base.z - b.z;
  const ax = Math.abs(x) - b.w / 2,
    az = Math.abs(z) - b.d / 2;
  const gap = Math.max(ax, az);
  if (gap < -1.17 || gap > 0.69 || Math.min(ax, az) > 0.01) return null;
  const nx = ax > az ? Math.sign(x) : 0,
    nz = ax > az ? 0 : Math.sign(z);
  const limit = Math.max(0, (nx ? b.d : b.w) / 2 - 0.33);
  return {
    nx,
    nz,
    limit,
    along: clamp(nz * x - nx * z, -limit, limit),
    x: base.x + b.x + (nx * b.w) / 2,
    z: base.z + b.z + (nz * b.d) / 2,
    top: base.y + height + parapet,
    parapet,
    depth: nx ? b.w : b.d,
  };
}

export function grappleEdge(ctx) {
  const p = ctx.player,
    state = ctx.state;
  const info = (state.hang = { active: false, stage: '' });
  let edge,
    old,
    start,
    time,
    angle,
    pitch,
    phase = 0,
    side = 0,
    model,
    parts;
  function release() {
    if (p.traverse === move) p.traverse = old;
    info.active = false;
    info.stage = '';
    edge = null;
  }
  function capture() {
    if (
      !p.enabled ||
      !ctx.run.active ||
      state.hud?.paused ||
      state.parkour?.move ||
      p.bicycle ||
      p.skate ||
      p.vehicle ||
      p.swimming
    )
      return false;
    const w = state.wilds;
    if (w?.inside) {
      const path = w.ledge?.();
      if (!path || (!p.grounded && !w.climbing)) return false;
      edge = lip(p.pos, path.roof, w.base, path.height);
      if (!edge) return false;
      edge.path = path;
      edge.fromClimb = w.climbing;
      path.releaseClimb();
    } else {
      // Holloway Heights. Exclude the west crossing and north service hut.
      if (!p.grounded || Math.abs(p.pos.y - ctx.O.y - 2.75) > 0.11)
        return false;
      edge = lip(p.pos, { x: 6.5, z: 4.5, w: 13.6, d: 9.6 }, ctx.O, 2.75, 0.95);
      if (!edge || edge.nx < 0 || edge.nz < 0) {
        edge = null;
        return false;
      }
      edge.limit -= 0.55;
      edge.along = clamp(edge.along, -edge.limit, edge.limit);
    }
    return take();
  }
  info.grab = (box, axis, normal, blocked) => {
    if (
      edge ||
      !p.enabled ||
      !ctx.run.active ||
      state.hud?.paused ||
      p.vehicle ||
      p.bicycle ||
      p.skate ||
      p.swimming ||
      state.grapple?.active
    )
      return false;
    edge = airborneLip(p, box, axis, normal, blocked);
    if (!edge) return false;
    return take();
  };
  function take() {
    side = phase = 0;
    angle = p.yaw;
    pitch = p.pitch;
    time = 0;
    start = p.pos.clone();
    info.active = true;
    info.stage = 'catch';
    info.blend = info.pull = 0;
    p.grounded = false;
    p.vel.set(0, 0, 0);
    p.speed = 0;
    old = p.traverse;
    p.traverse = move;
    return true;
  }
  function drop() {
    edge.path?.reset();
    p.vel.set(edge.nx * 1.22, -1, edge.nz * 1.22);
    release();
    return true;
  }
  function swing(dt, gp) {
    const k = p.keys;
    const forward = k.KeyW || k.ArrowUp || gp?.mz > 0.5;
    const sprint = k.ShiftLeft || k.ShiftRight || gp?.run;
    if (info.stage !== 'pull' && (k.KeyS || k.ArrowDown || gp?.mz < -0.5))
      return drop();
    const q = p.pos.clone();
    const count = Math.max(1, Math.ceil(dt / 0.015));
    for (let i = 0; i < count; i++) {
      const h = dt / count;
      time += h;
      const catching = info.stage === 'catch';
      const f = catching ? ease(time / 0.17) : 1;
      const pull =
        info.stage === 'pull' ? clamp(time / edge.duration, 0, 1) : 0;
      const oldAlong = edge.along;
      side = 0;
      if (info.stage === 'hang') {
        side = clamp(
          Number(!!(k.KeyD || k.ArrowRight)) -
            Number(!!(k.KeyA || k.ArrowLeft)) +
            (gp?.mx || 0),
          -1,
          1,
        );
        edge.along = clamp(
          edge.along + side * h * 1.78,
          -edge.limit,
          edge.limit,
        );
      }
      lipPoint(edge, pull, q);
      if (catching) q.lerp(start, 1 - f);
      if (edge.blocked(q, false) || crosses(p.col, p.pos, q, 1.75)) {
        edge.along = oldAlong;
        if (info.stage === 'hang') return true;
        return drop();
      }
      p.pos.copy(q);
      phase += side * h * 9;
      info.pull = pull;
      info.blend = f * (1 - ease((pull - 0.61) / 0.39));
      // Spread the turn across the catch and first part of the pull.
      const desired = Math.atan2(edge.nx, edge.nz);
      edge.age = (edge.age || 0) + h;
      const turn = ease(edge.age / 0.42);
      p.yaw =
        angle +
        Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle)) * turn;
      p.pitch = pitch * (1 - turn) + (0.09 - 0.19 * ease(pull)) * turn;
      if (catching && f === 1) {
        info.stage = 'hang';
        if (!forward && !edge.buffered)
          ctx.hud.toast('A / D  SHIMMY    W / SPACE  CLIMB    S  DROP', 1900);
      }
      if (info.stage === 'hang' && (forward || edge.buffered)) {
        edge.buffered = false;
        if (canPull(p, edge)) {
          edge.duration = sprint ? 0.46 : 0.61;
          info.stage = 'pull';
          time = 0;
        }
      }
      if (pull === 1) {
        if (Math.abs(p._ground(p.pos, edge.top) - edge.top) > 0.01)
          return drop();
        p.grounded = true;
        p.speed = forward ? (sprint ? clamp(edge.speed, 4.8, 7.2) : 1.6) : 0;
        p.vel.set(-edge.nx * p.speed, 0, -edge.nz * p.speed);
        p.keys.Space = false;
        release();
        break;
      }
    }
    return true;
  }
  function move(dt, gp) {
    if (!p.enabled || state.hud?.paused) return true;
    if (edge.airborne) return swing(dt, gp);
    const { nx, nz, top, parapet, limit } = edge;
    const k = p.keys;
    time += dt;
    if (info.stage === 'hang') {
      side =
        Number(!!(k.KeyD || k.ArrowRight)) - Number(!!(k.KeyA || k.ArrowLeft));
      edge.along = clamp(edge.along + dt * side * 1.45, -limit, limit);
      phase += dt * side * 8.6;
    } else side = 0;
    const catching = info.stage === 'catch';
    const f = catching ? ease(time / (edge.fromClimb ? 0.26 : 0.58)) : 1;
    const pull = info.stage === 'pull' ? clamp(time / 0.81, 0, 1) : 0;
    const advance = ease((pull - 0.37) / 0.56);
    const stand = ease((pull - 0.74) / 0.26);
    const desired = Math.atan2(nx, nz);
    p.yaw =
      angle +
      Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle)) *
        ease(f * 1.8);
    p.pitch = pitch * (1 - f) + (0.19 - 0.34 * advance) * f;
    p.crouch = 0;
    const inset = Math.min(edge.depth * 0.5, 0.64 + parapet * 0.38);
    const along = edge.along;
    const out = 0.36 - (0.36 + inset) * advance;
    const lift = 1.91 * ease(pull / 0.72) - parapet * stand;
    const over = parapet && !edge.fromClimb;
    const reach = over ? ease(f * 2) : f;
    const down = over ? ease((f - 0.52) / 0.48) : f;
    p.pos.x = start.x + (edge.x + nx * out + nz * along - start.x) * reach;
    p.pos.z = start.z + (edge.z + nz * out - nx * along - start.z) * reach;
    const wall = top - 1.91 + lift;
    p.pos.y = over
      ? start.y + parapet * reach + (wall - top) * down
      : start.y + (wall - start.y) * down;
    info.pull = pull;
    info.blend = (edge.fromClimb ? 1 : f) * (1 - stand);
    if (catching && f === 1) {
      info.stage = 'hang';
      ctx.hud.toast('A / D  SHIMMY    W / SPACE  CLIMB    S  DROP', 3900);
    }
    if (pull === 1) {
      p.grounded = true;
      p.keys.Space = false;
      release();
    }
    return true;
  }
  function key(e) {
    if (e.repeat) return false;
    if (!edge)
      return (e.code === 'KeyC' || e.code === 'ControlLeft') && capture();
    if (!p.enabled || state.hud?.paused) return false;
    if (edge.airborne && info.stage !== 'pull' && e.code === 'Space') {
      edge.buffered = true;
      return true;
    }
    if (info.stage !== 'hang') return false;
    if (['KeyS', 'ArrowDown'].includes(e.code)) {
      return drop();
    }
    if (['Space', 'KeyW', 'ArrowUp'].includes(e.code)) {
      if (edge.airborne) {
        edge.buffered = true;
        return true;
      }
      info.stage = 'pull';
      time = 0;
      return true;
    }
    return false;
  }
  function update(_, dt, t) {
    if (!edge) return;
    if (
      !ctx.run.active ||
      p.traverse !== move ||
      p.bicycle ||
      p.skate ||
      p.vehicle ||
      (edge.path && !state.wilds?.inside)
    ) {
      release();
      return;
    }
    const body = ctx.scene.getObjectByName('Worker');
    if (!body) return;
    if (body !== model) {
      model = body;
      parts = {};
      model.traverse((o) => {
        if (o.isBone) parts[o.name] = o;
      });
    }
    const { blend, pull } = info;
    const wave = Math.sin(phase) * Math.abs(side);
    const lift = ease(pull / 0.65);
    const bend = Math.sin(Math.PI * pull);
    // A high catch arrives with the chest already above the rim. Angle
    // the arms down towards the lip and trail the free knee through the arc.
    const elbowHeight = edge.airborne ? Math.atan2(edge.grip - 1.44, 0.36) : 0;
    const reach = edge.airborne ? -Math.PI / 2 - elbowHeight + 0.19 : -2.33;
    const swing = edge.airborne ? Math.sin(2 * Math.PI * pull) * 0.41 : 0;
    const pose = (joint, x, y = 0, z = 0) => {
      const r = parts[joint].rotation;
      r.x += (x - r.x) * blend;
      r.y += (y - r.y) * blend;
      r.z += (z - r.z) * blend;
    };
    model.position.copy(p.pos);
    // Hands meet the edge before the slower tracking camera finishes turning.
    const face = Math.atan2(edge.nx, edge.nz) - angle;
    const heading =
      edge.airborne && p.mode !== 'fp'
        ? angle +
          Math.atan2(Math.sin(face), Math.cos(face)) *
            ease((edge.age || 0) / 0.17)
        : p.yaw;
    model.rotation.set(0, heading + Math.PI, 0, 'YXZ');
    parts.Pelvis.position.set(
      0.027 * wave,
      0.925 - 0.28 * bend + 0.008 * Math.sin(3 * t),
      -0.075 * bend,
    );
    pose('Pelvis', 0, 0.09 * wave);
    pose('Spine', -0.03 + 0.77 * bend, 0, -0.036 * wave);
    pose('Skull', -0.36 + 0.23 * lift);
    for (const s of [-1, 1]) {
      const b = s < 0 ? 'L' : 'R';
      pose(
        b + 'Shoulder',
        reach + (0.15 - reach) * lift + 0.14 * s * wave,
        0,
        0.08 * s,
      );
      pose(b + 'Elbow', -0.35 - 1.14 * bend - 0.12 * s * wave);
      pose(b + 'Wrist', 0.95 - 1.13 * lift);
      pose(
        b + 'Hip',
        -0.39 - 0.23 * s - 1.21 * bend + 0.23 * s * wave + s * swing,
        0,
        0.11 * s,
      );
      pose(b + 'Knee', 0.86 + 0.26 * s + 0.95 * bend - 0.29 * s * wave);
      pose(b + 'Ankle', -0.32);
    }
    if (state.worker) state.worker.action = info.stage;
  }
  ctx.hud.addKeyHint?.('C at roof edge · hang');
  const off = ctx.events.on('run:started', release);
  return {
    key,
    update,
    dispose() {
      off();
      release();
      delete state.hang;
    },
  };
}
registerSystem({
  id: 'hang',
  init(ctx) {
    const feature = grappleEdge(ctx);
    this.onKey = (_, e) => feature.key(e);
    this.update = feature.update;
    this.dispose = feature.dispose;
  },
});
