import { registerSystem } from '../systems.js';
import { CEIL, FLAT, ROOF_HOLES } from '../build.js';
import { ease, lowVault, vaultPoint } from './parkour/path.js';

registerSystem({
  id: 'parkour',
  init(ctx) {
    const { player: p, O, builder: B } = ctx;
    const roof = CEIL + 0.3;
    const [west, east, north, south] = ROOF_HOLES[1];
    const cx = (west + east) / 2,
      cz = (north + south) / 2;
    const X = FLAT.x1,
      Z = FLAT.z1;
    // Match the existing visual parapet, lift housing and water tank.
    const bounds = [
      [-0.3, roof, -0.3, X + 0.3, roof + 0.95, 0],
      [-0.3, roof, Z, X + 0.3, roof + 0.95, Z + 0.3],
      [-0.3, roof, 0, 0, roof + 0.95, Z],
      [X, roof, 0, X + 0.3, roof + 0.95, Z],
      [3.4, roof, -3.6, 6.7, CEIL + 3.4, 0.6],
      [7.5, CEIL + 1.6, 1, 10, CEIL + 3.2, 2.6],
    ].map((b) => B.addColliderLocal(...b));
    const state = (ctx.state.parkour = { move: '', phase: 0 });
    let jumping = false,
      crouching = false,
      active = null;
    function reset() {
      active = null;
      state.move = '';
      state.phase = 0;
    }
    const off = ctx.events.on('run:started', reset);
    function opening() {
      if (!p.enabled || !p.grounded || active) return '';
      const x = p.pos.x - O.x,
        y = p.pos.y - O.y,
        z = p.pos.z - O.z;
      if (
        Math.abs(y) < 0.08 &&
        x > west + 0.23 &&
        x < east - 0.23 &&
        z > north + 0.23 &&
        z < south - 0.23
      )
        return 'climb';
      if (
        Math.abs(y - roof) < 0.08 &&
        x > west - 1.15 &&
        x <= west + 0.12 &&
        Math.abs(z - cz) < 0.65
      )
        return 'descend';
      return '';
    }
    function begin(move, duration, v) {
      active = {
        start: p.pos.clone(),
        duration,
        dx: -Math.sin(p.yaw),
        dz: -Math.cos(p.yaw),
        v,
        yaw: p.yaw,
      };
      state.move = move;
      state.phase = 0;
    }
    this.prompt = () =>
      ({ climb: 'PULL UP TO ROOF', descend: 'DROP INTO FLAT' })[opening()] ||
      null;
    this.onInteract = () => {
      if (active) return true;
      const action = opening();
      if (!action) return false;
      begin(action, action === 'climb' ? 1.42 : 1.05);
      return true;
    };
    p.traverse = (dt, gp) => {
      const jump = !!(p.keys.Space || gp?.jump),
        down = !!(p.keys.KeyC || p.keys.ControlLeft || gp?.crouch);
      p.jumpEdge = jump && !jumping;
      const slide = down && !crouching;
      jumping = jump;
      crouching = down;
      if (!p.enabled) {
        reset();
        return false;
      }
      if (!active && p.grounded) {
        if (p.jumpEdge && opening() === 'climb') begin('climb', 1.42);
        else if (p.jumpEdge && (p.keys.KeyW || gp?.mz > 0.5)) {
          const v = lowVault(p.col, p.pos, -Math.sin(p.yaw), -Math.cos(p.yaw));
          if (v) begin('vault', 0.48 + 0.11 * v.length, v);
        } else if (
          slide &&
          p.speed > 3 &&
          p.vel.x * -Math.sin(p.yaw) - p.vel.z * Math.cos(p.yaw) > 2.5
        )
          begin('slide', 0.62);
      }
      if (!active) return false;
      const { start, duration, dx, dz, v, yaw } = active;
      const t = (state.phase = Math.min(1, state.phase + dt / duration));
      const move = state.move;
      p.vel.set(0, 0, 0);
      p.speed = 0;
      p.grounded = move === 'slide';
      if (move === 'slide') {
        const dist = dt * (4.9 - 3.8 * t);
        const q = p.pos.clone();
        q.x += dx * dist;
        q.z += dz * dist;
        const hit = {};
        p._blocked(q, q.y + 0.32, q.y + 1.23, hit);
        if (hit.hit || Math.abs(p._ground(q, q.y) - q.y) > 0.1) {
          reset();
          return false;
        }
        p.pos.copy(q);
        p.crouch = ease(t * 5) * (down ? 1 : 1 - ease((t - 0.74) / 0.26));
      } else if (move === 'vault') {
        const [d, h] = vaultPoint(v, t);
        p.pos.set(start.x + dx * d, start.y + h, start.z + dz * d);
        p.crouch = ease(t / 0.25) * (1 - ease((t - 0.67) / 0.33));
      } else {
        const up = move === 'climb';
        const f = up ? t : 1 - t;
        // Feet stay under the opening until they clear the lip.
        const near = 1 - ease(f / 0.19),
          far = ease((f - 0.7) / 0.3);
        const lip = O.x + west - 0.43;
        const reach = O.x + west + 0.32;
        const angle = Math.PI / 2 - yaw;
        p.yaw =
          yaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * ease(t / 0.23);
        p.pos.x =
          reach +
          (up ? start.x - reach : O.x + cx - reach) * near +
          ((up ? lip : start.x) - reach) * far;
        p.pos.z = O.z + cz + (start.z - O.z - cz) * (up ? near : far);
        p.pos.y =
          O.y +
          0.66 * ease(f / 0.26) +
          (roof - 0.66) * ease((f - 0.31) / 0.42) +
          0.09 * Math.sin(Math.PI * f);
        p.crouch = ease((f - 0.46) / 0.23) * (1 - ease((f - 0.8) / 0.2));
      }
      if (t >= 1) {
        p.grounded = true;
        if (move === 'vault') {
          p.vel.set(dx * 2.7, 0, dz * 2.7);
        }
        reset();
      }
      return true;
    };
    this.dispose = () => {
      off();
      delete p.traverse;
      bounds.forEach((b) => B.removeCollider(b));
      reset();
    };
  },
});
