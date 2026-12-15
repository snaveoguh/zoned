import { point, coords, length, gates, width } from '../route/path.js';

const axis = point(1).sub(point(0)),
  side = point(0, 1).sub(point(0));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const deck = point(0).y,
  lane = (s) => Math.min(2.88, width(s) - 0.46);

export function drive(ctx) {
  const p = ctx.player;
  const stop = () => (gates[ctx.state.route?.paid ?? 0] ?? length) - 1.18;
  const b = {
    speed: 0,
    heading: 0,
    steer: 0,
    roll: 0,
    spin: 0,
    phase: 0,
    brake: false,
    canRide() {
      const { s, lateral } = coords(p.pos);
      return (
        ctx.run.active &&
        !ctx.run.dying &&
        !!ctx.state.route &&
        p.enabled &&
        p.grounded &&
        !ctx.state.parkour?.move &&
        !p.swimming &&
        Math.abs(p.pos.y - deck) < 0.08 &&
        s >= 5 &&
        s <= stop() + 0.7 &&
        Math.abs(lateral) <= lane(s)
      );
    },
    mount() {
      if (!this.canRide()) return false;
      p.bicycle = this;
      this.heading = p.yaw;
      this.speed = this.roll = this.steer = this.spin = this.phase = 0;
      this.brake = false;
      p.crouch = p.compression = p.speed = 0;
      p.vel.set(0, 0, 0);
      return true;
    },
    dismount() {
      if (p.bicycle !== this) return;
      delete p.bicycle;
      this.speed = p.speed = 0;
      p.vel.set(0, 0, 0);
    },
    tick(dt, gp) {
      const k = p.keys;
      if (
        !p.enabled ||
        !ctx.run.active ||
        ctx.run.dying ||
        !ctx.state.route ||
        Math.abs(p.pos.y - deck) > 0.12
      ) {
        this.dismount();
        return;
      }
      const input =
        Number(!!(k.KeyA || k.ArrowLeft)) -
        Number(!!(k.KeyD || k.ArrowRight)) -
        (gp?.mx || 0);
      const maxTurn = 2.4 / (1 + this.speed * 0.14);
      const angle =
        wrap(p.yaw - this.heading) +
        dt * (input * maxTurn - (gp?.lx || 0) * 2.4);
      const turn = clamp(angle, -maxTurn * dt, maxTurn * dt);
      this.heading += turn;
      // Carry residual mouse input across ticks, limited to a quarter turn.
      p.yaw = this.heading + clamp(angle - turn, -1.5, 1.5);
      const yawRate = dt ? turn / dt : 0;
      this.steer +=
        (clamp((yawRate * 1.1) / Math.max(this.speed, 3), -0.45, 0.45) -
          this.steer) *
        (1 - Math.exp(-14 * dt));
      this.roll +=
        (clamp(-this.speed * yawRate * 0.038, -0.31, 0.31) - this.roll) *
        (1 - Math.exp(-8 * dt));
      const pedal = k.KeyW || k.ArrowUp || gp?.mz > 0.2;
      this.brake = !!(
        k.KeyS ||
        k.ArrowDown ||
        k.Space ||
        gp?.mz < -0.2 ||
        gp?.jump
      );
      const max = k.ShiftLeft || gp?.run ? 11 : 7.4;
      const accel = this.brake
        ? -10
        : pedal
          ? clamp((max - this.speed) * 1.8, -2, 3.7)
          : -0.54 - 0.013 * this.speed ** 2;
      this.speed = clamp(this.speed + dt * accel, 0, 11);
      const dx = -Math.sin(this.heading),
        dz = -Math.cos(this.heading);
      const prev = coords(p.pos),
        travel = this.speed * dt;
      const ds = dx * axis.x + dz * axis.z,
        dl = dx * side.x + dz * side.z;
      const s = clamp(prev.s + ds * travel, 4.8, stop()),
        margin = lane(s),
        x = clamp(prev.lateral + dl * travel, -margin, margin);
      const moved = Math.hypot(s - prev.s, x - prev.lateral);
      if (moved + 0.0001 < travel) this.speed = moved < 1e-6 ? 0 : moved / dt;
      this.spin = (this.spin + moved / 0.349) % (2 * Math.PI);
      if (pedal && !this.brake)
        this.phase =
          (this.phase + Math.min(moved * 1.02, 9.4 * dt)) % (2 * Math.PI);
      p.pos.copy(point(s, x));
      p.speed = this.speed;
      p.vel.set(dx * p.speed, 0, dz * p.speed);
      p.grounded = true;
    },
  };
  return b;
}
