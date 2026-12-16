import { bikeSpring } from './spring.js';
import {
  point,
  streetY,
  grade,
  coords,
  length,
  gates,
  width,
  isQuarter,
  quarterClamp,
} from '../route/path.js';

const axis = point(1).sub(point(0)),
  side = point(0, 1).sub(point(0));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lane = (s) => (isQuarter(s) ? 32 : Math.min(2.88, width(s) - 0.46));

export function drive(ctx) {
  const p = ctx.player;
  const suspension = bikeSpring();
  const stop = () => (gates[ctx.state.route?.paid ?? 0] ?? length) - 1.18;
  const b = {
    progress: 0,
    direction: 0,
    speed: 0,
    heading: 0,
    steer: 0,
    roll: 0,
    spin: 0,
    phase: 0,
    brake: false,
    stand: 0,
    canRide() {
      if (
        !ctx.run.active || ctx.run.dying || !p.enabled || !p.grounded ||
        ctx.state.parkour?.move || p.swimming || p.skate || p.vehicle
      ) return false;
      if (ctx.state.wilds?.inside) return Math.abs(p.pos.y - 3) < 0.08;
      const { s, lateral } = coords(p.pos);
      if (isQuarter(s)) {
        const target = quarterClamp(s, lateral);
        if (Math.hypot(s - target.s, lateral - target.lateral) > 0.01)
          return false;
      }
      return (
        !!ctx.state.route &&
        Math.abs(p.pos.y - streetY(p.pos)) < 0.08 &&
        s >= 5 &&
        s <= stop() + 0.7 &&
        Math.abs(lateral) <= lane(s)
      );
    },
    mount() {
      if (!this.canRide()) return false;
      p.bicycle = this;
      suspension.reset(this, p.keys.KeyJ);
      this.progress = 0;
      this.direction = 1;
      this.heading = p.yaw;
      this.pitch = 0;
      this.speed = this.roll = this.steer = this.spin = this.phase = 0;
      this.brake = false;
      this.stand = 0;
      p.crouch = p.compression = p.speed = 0;
      p.vel.set(0, 0, 0);
      return true;
    },
    dismount() {
      if (p.bicycle !== this) return;
      delete p.bicycle;
      suspension.reset(this);
      this.phase = this.spin = this.steer = this.roll = this.stand = 0;
      this.progress = this.direction = 0;
      this.speed = p.speed = 0;
      p.vel.set(0, 0, 0);
    },
    tick(dt, gp) {
      const k = p.keys;
      const open = ctx.state.wilds?.inside;
      if (
        !p.enabled ||
        !ctx.run.active ||
        ctx.run.dying ||
        (!open && !ctx.state.route) ||
        Math.abs(p.pos.y - (open ? 3 : streetY(p.pos))) > 0.12
      ) {
        this.dismount();
        return;
      }
      if (this.direction) {
        suspension.reset(this, k.KeyJ);
        this.speed = p.speed = this.roll = this.steer = 0;
        this.stand *= Math.exp(-13 * dt);
        p.vel.set(0, 0, 0);
        this.progress = clamp(
          this.progress + (this.direction * dt) / 1.8,
          0,
          1,
        );
        if (this.progress <= 1e-6 && this.direction < 0) this.dismount();
        else if (this.progress >= 1 - 1e-6 && this.direction > 0) {
          this.progress = 1;
          this.direction = 0;
        }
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
      const sprint =
        pedal && !this.brake && (k.ShiftLeft || k.ShiftRight || gp?.run);
      const max = sprint ? 11 : 7.4;
      const accel = this.brake
        ? -10
        : pedal
          ? clamp((max - this.speed) * 1.8, -2, 3.7 + this.stand * 1.5)
          : -0.54 - 0.013 * this.speed ** 2;
      this.speed = clamp(this.speed + dt * accel, 0, 11);
      const dx = -Math.sin(this.heading),
        dz = -Math.cos(this.heading);
      const travel = this.speed * dt;
      const previousHeight = p.pos.y;
      let moved = travel;
      if (open) {
        // Keep full world-space direction outside the crossing's lane network.
        p.pos.x += dx * travel;
        p.pos.z += dz * travel;
        p.pos.y = 3;
        this.pitch = 0;
      } else {
        const prev = coords(p.pos);
        const ds = dx * axis.x + dz * axis.z,
          dl = dx * side.x + dz * side.z;
        let s = clamp(prev.s + ds * travel, 4.8, stop()),
          margin = lane(s),
          x = clamp(prev.lateral + dl * travel, -margin, margin);
        if (isQuarter(s)) ({ s, lateral: x } = quarterClamp(s, x));
        moved = Math.hypot(s - prev.s, x - prev.lateral);
        p.pos.copy(point(s, x));
        this.pitch = grade(s, x, ds, dl, 0.51);
      }
      if (moved + 0.0001 < travel) this.speed = moved < 1e-6 ? 0 : moved / dt;
      const goal = sprint ? clamp(this.speed / 1.7, 0, 1) : 0;
      this.stand += (goal - this.stand) * (1 - Math.exp(-dt * 8));
      this.spin = (this.spin + moved / 0.213) % (2 * Math.PI);
      if (pedal && !this.brake)
        this.phase =
          (this.phase +
            Math.min(
              moved * (1.02 + 0.15 * this.stand),
              (9.4 + 1.5 * this.stand) * dt,
            )) %
          (2 * Math.PI);
      suspension.tick(this, dt, moved, p.pos.y - previousHeight, k.KeyJ);
      p.speed = this.speed;
      p.vel.set(dx * p.speed, 0, dz * p.speed);
      p.grounded = true;
    },
  };
  suspension.reset(b);
  return b;
}
