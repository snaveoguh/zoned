import * as T from 'three';

// Each route records its actual wall and a safe point to step back onto.
export function ascent(ctx, w) {
  const p = ctx.player;
  let path,
    up = false,
    progress = 0,
    previous;
  const local = new T.Vector3(),
    temp = new T.Vector3();
  function find() {
    if (path) return path;
    if (
      !w.parcel ||
      !p.grounded ||
      p.bicycle ||
      p.skate ||
      ctx.state.parkour?.move
    )
      return;
    local.copy(p.pos).sub(w.base);
    if (Math.abs(local.y) > 0.34) return;
    if (w.parcel.village && Math.hypot(local.x - 18, local.z - 21.3) < 2.3)
      return { tree: true, x: 18, z: 21.65, nx: 0, nz: 1, h: 24 };
    for (const b of w.parcel.plots) {
      const dx = local.x - b.x,
        dz = local.z - b.z;
      const ax = Math.abs(dx) - b.w / 2,
        az = Math.abs(dz) - b.d / 2;
      if (Math.max(ax, az) > 1.65) continue;
      const nx = ax > az ? Math.sign(dx) : 0,
        nz = az >= ax ? Math.sign(dz) : 0;
      const x =
        b.x +
        (nx
          ? nx * (b.w / 2 + 0.56)
          : T.MathUtils.clamp(dx, 1 - b.w / 2, b.w / 2 - 1));
      const z =
        b.z +
        (nz
          ? nz * (b.d / 2 + 0.56)
          : T.MathUtils.clamp(dz, 1 - b.d / 2, b.d / 2 - 1));
      // Follow the highest wing above the podium, not the bounding rectangle.
      const kit = w.parcel.buildings[w.parcel.plots.indexOf(b)];
      const [a, c, width, depth] = kit.parts.find((part) => part[4] === 1);
      const roof = {
        x: b.x + a * b.w,
        z: b.z + c * b.d,
        w: width * b.w,
        d: depth * b.d,
      };
      return {
        b: roof,
        plot: b,
        x,
        z,
        nx,
        nz,
        h: b.h + 0.105,
        lip: Math.min(3.92, b.h * 0.68),
        tx: roof.x + nx * (roof.w / 2 + 0.56),
        tz: roof.z + nz * (roof.d / 2 + 0.56),
        name: kit.name,
      };
    }
  }
  function step(dt) {
    const k = p.keys;
    if (!p.enabled || ctx.state.hud?.paused) return true;
    const dir =
      Number(!!(k.KeyW || k.ArrowUp)) - Number(!!(k.KeyS || k.ArrowDown));
    progress = T.MathUtils.clamp(progress + dir * dt * 5.25, 0, path.h);
    const top = T.MathUtils.smoothstep(progress, path.h - 1, path.h);
    const shift = path.tree
      ? 0
      : T.MathUtils.smoothstep(progress, path.lip - 0.1, path.lip + 1.1);
    const reach = path.tree
      ? -0.5 * top
      : Math.min(1.14, (path.nx ? path.b.w : path.b.d) * 0.5 + 0.56) * top;
    const x = T.MathUtils.lerp(path.x, path.tx ?? path.x, shift),
      z = T.MathUtils.lerp(path.z, path.tz ?? path.z, shift);
    p.pos
      .copy(w.base)
      .add(temp.set(x - path.nx * reach, progress, z - path.nz * reach));
    p.vel.set(0, 0, 0);
    p.speed = 0;
    p.grounded = false;
    w.height = progress;
    if ((progress === path.h && dir > 0) || (progress === 0 && dir < 0)) {
      up = progress > 0;
      w.climbing = false;
      w.deck = progress;
      p.grounded = true;
      p.traverse = previous;
      if (!up) path = null;
    }
    return true;
  }
  function toggle() {
    if (w.climbing) {
      progress = 0;
      up = false;
      w.deck = 0;
      w.climbing = false;
      p.traverse = previous;
      p.pos.copy(w.base).add(temp.set(path.x, 0, path.z));
      p.grounded = true;
      path = null;
      return true;
    }
    if (!up) path = find();
    if (!path) return false;
    previous = p.traverse;
    p.traverse = step;
    w.climbing = true;
    p.yaw = Math.atan2(path.nx, path.nz);
    p.pitch = up ? -0.38 : 0.24;
    step(0);
    return true;
  }
  function reset() {
    if (w.climbing) p.traverse = previous;
    up = w.climbing = false;
    w.deck = progress = w.height = 0;
    path = null;
  }
  function constrain(v) {
    if (w.climbing || ctx.state.hang?.active) return;
    if (up && !path.tree) {
      const b = path.b;
      // A roof is supported by the wing itself. Allow jumps to adjacent
      // roofs, retiring the ladder only after leaving its landing.
      if (
        Math.abs(v.x - b.x) > b.w / 2 + 0.16 ||
        Math.abs(v.z - b.z) > b.d / 2 + 0.16 ||
        !w.parcel.plots.includes(path.plot)
      )
        reset();
    } else if (w.parcel.village) {
      const x = v.x - 18,
        z = v.z - 18,
        r = Math.hypot(x, z);
      const limit = T.MathUtils.clamp(r, 2.77, up ? 11.58 : Infinity);
      if (limit !== r) {
        v.x = 18 + limit * (r ? x / r : 1);
        v.z = 18 + limit * (r ? z / r : 0);
      }
    }
  }
  // Hand off just the top wing. The normal descent path is retained if
  // the player pulls back up and retired if they drop to the street.
  w.ledge = () => {
    if (
      !path ||
      path.tree ||
      (!up && !w.climbing) ||
      Math.abs(progress - path.h) > 2.06
    )
      return null;
    return {
      roof: path.b,
      plot: path.plot,
      height: path.h,
      reset,
      releaseClimb() {
        if (w.climbing) p.traverse = previous;
        up = true;
        w.climbing = false;
        w.deck = w.height = progress = path.h;
      },
    };
  };
  return {
    reset,
    toggle,
    constrain,
    prompt() {
      if (w.climbing) return 'RELEASE · RETURN TO STREET';
      if (up)
        return path.tree || !ctx.state.hang
          ? 'DESCEND · HOLD S'
          : 'DESCEND · C AT EDGE TO HANG';
      const near = find();
      return near
        ? (near.tree
            ? 'CLIMB TO THE TREE HOUSES'
            : 'SCALE ' + near.name.toUpperCase()) + ' · HOLD W'
        : null;
    },
  };
}
