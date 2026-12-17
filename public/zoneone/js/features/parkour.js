import { catchWall, rideWall, reachLip } from './parkour/contact.js';
import { gapJump } from './parkour/gaps.js';
import { plan } from './parkour/acrobatics.js';
import {
  coords,
  gates,
  length,
  width,
  isQuarter,
  quarterClamp,
} from './route/path.js';
import { registerSystem } from '../systems.js';
import { swimming } from './parkour/swim.js';
import { WATER_Y } from '../exterior.js';
import { CEIL, FLAT, ROOF_HOLES } from '../build.js';
import { crosses, ease, lowVault, vaultPoint } from './parkour/path.js';

registerSystem({
  id: 'parkour',
  keys: ['KeyZ'],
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
      // Match the tower below the flat so steering back during a fall
      // cannot put the player inside the shell.
      [-0.3, WATER_Y - O.y, -0.3, X + 0.3, -0.3, Z + 0.3],
      // The west living-room sills are only 35 cm high. Without a backstop
      // a rejected vault becomes a regular jump out into the unloaded city.
      [-0.3, 0.35, 3.9, -0.3, 2.2, 6.15],
      [-0.3, 0.35, 6.55, -0.3, 2.2, 8.7],
      [-0.3, roof, -0.3, X + 0.3, roof + 0.95, 0],
      [-0.3, roof, Z, X + 0.3, roof + 0.95, Z + 0.3],
      [-0.3, roof, 0, 0, roof + 0.95, 5.8],
      [-0.3, roof, 8.4, 0, roof + 0.95, Z],
      [X, roof, 0, X + 0.3, roof + 0.95, Z],
      [3.4, roof, -3.6, 6.7, CEIL + 3.4, 0.6],
      [7.5, CEIL + 1.6, 1, 10, CEIL + 3.2, 2.6],
    ].map((b) => B.addColliderLocal(...b));
    const state = (ctx.state.parkour = { move: '', phase: 0, swimming: false });
    let cooldown = 0,
      sequence = 0,
      wallLock = false,
      probeDelay = 0;
    function stuntPlan(mode) {
      // Independent low-discrepancy cycles avoid consecutive identical poses
      // and keep collision preflight reproducible. Count committed moves only.
      const n = sequence + 1;
      const flair = 2 * ((n * 0.618033989) % 1) - 1;
      const rhythm = 2 * ((n * 0.414213562) % 1) - 1;
      const stunt = plan(p, blocked, mode, flair, rhythm);
      if (!stunt) return false;
      sequence = n;
      const slow = mode === 'walk';
      begin(stunt.name, stunt.duration * (slow ? 1.52 : 1));
      active.path = stunt.path;
      state.extraSteps =
        stunt.name === 'wallcrest'
          ? Math.max(0, Math.round((stunt.path[64].y - p.pos.y - 3) / 1.6)) * 2
          : 0;
      state.side = stunt.side;
      state.plant = n % 2 ? 1 : -1;
      state.flair = flair;
      state.slowClimb = slow;
      state.stunt = true;
      wallLock = stunt.name.startsWith('wall');
      return true;
    }
    // Only a ground take-off earns an aerial impulse. Walking off an edge,
    // packing a bicycle or finishing a scripted move cannot manufacture one.
    let airReady = false;
    let jumping = false,
      crouching = false,
      active = null;
    function clearFlight() {
      state.flight = null;
      p.wallCarry = false;
    }
    function reset() {
      clearFlight();
      airReady = false;
      state.airFlip = false;
      active = null;
      state.stunt = false;
      state.wallStride = 0;
      state.wallYaw = undefined;
      state.timeScale = 1;
      state.move = '';
      state.phase = 0;
    }
    function facingEdge() {
      const x = p.pos.x - O.x,
        z = p.pos.z - O.z;
      const dx = -Math.sin(p.yaw),
        dz = -Math.cos(p.yaw);
      return (
        x >= 0 &&
        x <= X &&
        z >= 0 &&
        z <= Z &&
        Math.abs(p.pos.y - O.y - roof) < 0.08 &&
        ((x < 1.6 && (z < 5.8 || z > 8.4) && dx < -0.6) ||
          (x > X - 1.6 && dx > 0.6) ||
          (z < 1.6 && dz < -0.6) ||
          (z > Z - 1.6 && dz > 0.6))
      );
    }
    p.swimming = false;
    const swim = swimming(ctx, bounds);
    let falling = false;
    this.exitWater = () => {
      cooldown = probeDelay = 0;
      wallLock = false;
      p.swimming = state.swimming = falling = jumping = crouching = false;
      reset();
    };
    const off = ctx.events.on('run:started', this.exitWater);
    this.update = () => {
      if (!ctx.run?.active) return;
      // The bicycle motor bypasses traverse(). Track the Space brake there
      // too, so packing the bike cannot turn a held brake into a fresh jump.
      if (p.bicycle || p.vehicle || p.skate || ctx.state.hang?.active) {
        jumping = !!(p.keys.Space || p.keys.Pad12);
        airReady = false;
        if (state.airFlip || active?.wall || state.flight) reset();
      }
      if (p.grounded && (state.airFlip || state.flight)) reset();
      if (state.swimming) {
        swim.camera();
        return;
      }
      if (!p.grounded && p.vel.y < -10 && p.pos.y < O.y - 2) falling = true;
      if (p.pos.y <= WATER_Y && !p.grounded) {
        const speed = Math.max(0, -p.vel.y);
        reset();
        falling = false;
        p.swimming = state.swimming = true;
        swim.enter();
        swim.camera();
        ctx.events.emit('water:entry', { speed });
      } else if (falling && p.grounded) {
        p.vel.set(0, 0, 0);
        p.speed = 0;
        ctx.run.end('fall', { text: 'You fell from the tower' });
      }
    };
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
      airReady = false;
      active = {
        start: p.pos.clone(),
        duration,
        elapsed: 0,
        dx: -Math.sin(p.yaw),
        dz: -Math.cos(p.yaw),
        v,
        yaw: p.yaw,
      };
      state.move = move;
      state.phase = 0;
    }
    function blocked(q, wall) {
      if (
        ctx.state.outback?.active ||
        !ctx.state.route ||
        q.x >= -0.3 ||
        q.y < O.y + roof - 0.12
      )
        return false;
      const { s, lateral } = coords(q);
      if (s < 0) return false;
      if (!wall && s > (gates[ctx.state.route.paid] ?? length) - 0.55)
        return true;
      if (!isQuarter(s)) return !wall && Math.abs(lateral) > width(s) - 0.31;
      const next = quarterClamp(s, lateral);
      return (
        Math.abs(next.s - s) > 0.001 || Math.abs(next.lateral - lateral) > 0.001
      );
    }
    ctx.hud?.addKeyHint?.(
      'W climb · Shift+W wall run · Space kick off · Z wall flip',
    );
    this.onKey = (_, e) => {
      if (ctx.state.outback?.fall) return false;
      if (
        e.code !== 'KeyZ' ||
        e.repeat ||
        active ||
        cooldown ||
        !p.enabled ||
        !p.grounded ||
        p.vehicle ||
        p.bicycle ||
        p.skate ||
        p.crouch > 0.15 ||
        state.swimming ||
        ctx.state.lobby?.inside ||
        !ctx.run.active ||
        ctx.state.hud?.paused
      )
        return false;
      if (!stuntPlan('manual')) ctx.hud.toast('Need a clear landing', 850);
      return true;
    };
    this.opening = opening;
    const maya = () => ctx.systems?.live?.('maya') && ctx.systems.get('maya');
    const together = () => maya() && !ctx.state.maya.roof;
    function carry(up) {
      const low = O.clone().add({ x: cx - 0.16, y: 0, z: cz });
      const high = O.clone().add({ x: west - 0.91, y: roof, z: cz - 0.48 });
      const path = maya().carry(up, low, high, roof);
      begin(up ? 'boost' : 'lower', path.duration);
      active.path = path;
      active.pitch = p.pitch;
      ctx.hud.toast(up ? 'MAYA FIRST' : 'EASY, MAYA', 1400);
    }
    function climb() {
      if (together()) carry(true);
      else begin('climb', 1.42);
    }
    this.prompt = () =>
      opening() === 'climb' && together()
        ? 'LIFT MAYA & CLIMB'
        : { climb: 'PULL UP TO ROOF', descend: 'DROP INTO FLAT' }[opening()] ||
          null;
    this.onInteract = () => {
      if (active) return true;
      const action = opening();
      if (!action) return false;
      if (action === 'climb') climb();
      else begin(action, 1.05);
      return true;
    };
    p.traverse = (dt, gp) => {
      if (ctx.state.outback?.fall) {
        p.vel.set(0, 0, 0);
        p.speed = 0;
        return true;
      }
      if (ctx.run?.over && ctx.run.last?.cause === 'fall') return true;
      if (state.swimming) {
        swim.move(dt, gp);
        return true;
      }
      cooldown = Math.max(0, cooldown - dt);
      const jump = !!(p.keys.Space || p.keys.Pad12 || gp?.jump),
        down = !!(p.keys.KeyC || p.keys.ControlLeft || gp?.crouch);
      p.jumpEdge = jump && !jumping;
      const slide = down && !crouching;
      jumping = jump;
      crouching = down;
      if (!p.enabled) {
        reset();
        return false;
      }
      if (ctx.state.hang?.active || ctx.state.grapple?.active) {
        airReady = false;
        p.jumpEdge = false;
        if (state.airFlip || active?.wall || state.flight) reset();
        return false;
      }
      const straight =
        (p.keys.KeyW || p.keys.ArrowUp || gp?.mz > 0.85) &&
        !(
          p.keys.KeyS ||
          p.keys.KeyA ||
          p.keys.KeyD ||
          p.keys.ArrowDown ||
          p.keys.ArrowLeft ||
          p.keys.ArrowRight ||
          Math.abs(gp?.mx || 0) > 0.15
        );
      const sprint = p.keys.ShiftLeft || p.keys.ShiftRight || gp?.run;
      if (!straight) wallLock = false;
      probeDelay = Math.max(0, probeDelay - dt);
      const strafe =
        Number(!!(p.keys.KeyD || p.keys.ArrowRight)) -
        Number(!!(p.keys.KeyA || p.keys.ArrowLeft)) +
        (gp?.mx || 0);
      const forward =
        (p.keys.KeyW || p.keys.ArrowUp || gp?.mz > 0.5) &&
        !p.keys.KeyS &&
        !p.keys.ArrowDown;
      const running =
        forward && sprint && !down && !ctx.state.hud?.paused && ctx.run?.active;
      const outside =
        !ctx.state.outback?.interior &&
        !ctx.state.wilds?.interior &&
        !ctx.state.lobby?.inside;
      if (state.flight) {
        const flight = state.flight;
        flight.time += dt;
        flight.buffer = p.jumpEdge ? 0.15 : Math.max(0, flight.buffer - dt);
        if (
          p.grounded ||
          !outside ||
          down ||
          !ctx.run?.active ||
          ctx.state.hud?.paused ||
          flight.time > 1.08
        )
          clearFlight();
        else p.wallCarry = running && flight.time < 0.94;
      }
      const flight = state.flight;
      // An intentional airborne approach may catch a lip even if forward
      // was just released to stay hanging. Never catch the departure wall.
      if (
        !p.grounded &&
        outside &&
        !down &&
        !falling &&
        !state.airFlip &&
        (!active || active.wall) &&
        (flight || (running && !cooldown)) &&
        p.vel.y > -7 &&
        (!active?.wall || (!p.jumpEdge && active.wall.time > 0.09)) &&
        reachLip(p, ctx.state.hang, blocked, active?.wall, flight)
      ) {
        reset();
        cooldown = 0.26;
        return true;
      }
      if (
        !active &&
        running &&
        !state.airFlip &&
        (!cooldown || flight) &&
        (!p.jumpEdge || flight) &&
        !falling &&
        outside &&
        p.crouch < 0.1 &&
        p.vel.y > -5 &&
        Math.hypot(p.vel.x, p.vel.z) > 2.4
      ) {
        const wall = catchWall(p, strafe, flight);
        if (wall) {
          wall.buffered = flight?.buffer > 0;
          wall.chain = (flight?.chain || 0) + 1;
          clearFlight();
          begin('wallrun', 1.22);
          active.wall = wall;
          state.stunt = true;
          state.side = wall.side;
          state.flair = 2 * ((++sequence * 0.618033989) % 1) - 1;
          p.grounded = false;
        }
      }
      if (
        active &&
        state.move === 'wallcrest' &&
        (p.jumpEdge || down) &&
        state.phase < 0.67
      ) {
        const push = p.jumpEdge ? 4.8 : 1.25;
        p.vel.set(-active.dx * push, p.jumpEdge ? 4.25 : 0, -active.dz * push);
        p.grounded = false;
        reset();
        cooldown = 0.32;
        return true;
      }
      if (active?.wall) {
        const w = active.wall;
        if (p.jumpEdge) w.buffered = true;
        // A buffered kick waits for the foot to plant on the new face.
        const kick = w.buffered && w.time >= 0.075;
        const facing =
          w.sign * (w.along === 'x' ? -Math.sin(p.yaw) : -Math.cos(p.yaw));
        if (gp?.lx) p.yaw -= gp.lx * dt * 2.4;
        // Turn into a wall mid-stride to transfer directly into an ascent.
        if (
          running &&
          !kick &&
          facing < 0.65 &&
          w.normal * (w.axis === 'x' ? -Math.sin(p.yaw) : -Math.cos(p.yaw)) <
            -0.74 &&
          stuntPlan('transfer')
        ) {
          state.wallStride = 0;
          state.wallYaw = undefined;
          return true;
        }
        if (
          !kick &&
          running &&
          facing > 0.38 &&
          strafe * w.side > -0.4 &&
          w.time < active.duration &&
          rideWall(p, w, dt, blocked)
        ) {
          state.phase = Math.min(1, w.time / active.duration);
          state.wallStride = w.time * w.speed * 2.38;
          state.wallYaw =
            w.along === 'x'
              ? (w.sign * Math.PI) / 2
              : w.sign === 1
                ? 0
                : Math.PI;
          state.timeScale = p.reducePan
            ? 1
            : 1 - 0.1 * Math.sin(Math.PI * state.phase) ** 4;
          return true;
        }

        p.vel[w.axis] = w.normal * (kick ? 7.6 : 1.35);
        p.vel[w.along] = w.sign * w.speed * (kick ? 0.88 : 1);
        p.vel.y = kick ? 5.85 : Math.min(w.rise, 1.2);
        const stride = state.wallStride;
        const phase = state.phase;
        const yaw = state.wallYaw;
        reset();
        if (kick) {
          state.flight = {
            stride,
            phase,
            yaw,
            axis: w.axis,
            normal: w.normal,
            side: w.side,
            time: 0,
            buffer: 0,
            chain: w.chain,
          };
          p.wallCarry = running;
        }
        cooldown = kick ? 0.28 : 0.38;
        return true;
      }
      if (!active && p.grounded) {
        if (
          !wallLock &&
          straight &&
          !jump &&
          !down &&
          !cooldown &&
          !probeDelay &&
          p.crouch < 0.1 &&
          ctx.run?.active &&
          !ctx.state.outback?.interior &&
          !ctx.state.wilds?.interior &&
          !ctx.state.hud?.paused &&
          !ctx.state.lobby?.inside
        ) {
          probeDelay = 0.055;
          if (stuntPlan(sprint ? 'run' : 'walk')) return true;
        }
        if (state.airFlip) reset();
        airReady = p.jumpEdge;
        if (p.jumpEdge && opening() === 'climb') climb();
        else if (
          p.jumpEdge &&
          (p.keys.KeyW || p.keys.ArrowUp || gp?.mz > 0.5)
        ) {
          // An explicit outward jump within a stride of the roof edge
          // gets enough lift to clear 95 cm of concrete even at 144 Hz.
          if (facingEdge()) {
            const dx = -Math.sin(p.yaw),
              dz = -Math.cos(p.yaw);
            const push = Math.max(3.8, p.speed);
            p.vel.set(dx * push, 5.3, dz * push);
            p.grounded = false;
            return false;
          }
          const v = lowVault(p.col, p.pos, -Math.sin(p.yaw), -Math.cos(p.yaw));
          if (v) begin('vault', 0.48 + 0.11 * v.length, v);
        } else if (
          slide &&
          p.speed > 3 &&
          p.vel.x * -Math.sin(p.yaw) - p.vel.z * Math.cos(p.yaw) > 2.5
        )
          begin('slide', 0.62);
        else if (
          !down &&
          !jump &&
          !cooldown &&
          !ctx.state.hud?.paused &&
          p.sprinting &&
          p.speed > 4 &&
          p.crouch < 0.1 &&
          (p.keys.ShiftLeft || p.keys.ShiftRight || gp?.run) &&
          (p.keys.KeyW || p.keys.ArrowUp || gp?.mz > 0.9) &&
          !(
            p.keys.KeyA ||
            p.keys.KeyD ||
            p.keys.KeyS ||
            p.keys.ArrowLeft ||
            p.keys.ArrowRight ||
            p.keys.ArrowDown ||
            Math.abs(gp?.mx || 0) > 0.1
          )
        ) {
          const dx = -Math.sin(p.yaw),
            dz = -Math.cos(p.yaw);
          if (dx * p.vel.x + dz * p.vel.z > 0.95 * p.speed) {
            const launch = gapJump(p, blocked);
            if (launch) {
              p.vel.set(dx * 6.6, launch, dz * 6.6);
              p.grounded = false;
              airReady = true;
              return false;
            }
            const v = lowVault(p.col, p.pos, dx, dz);
            if (
              v &&
              !blocked(
                p.pos.clone().add({ x: dx * v.length, y: 0, z: dz * v.length }),
                false,
              )
            ) {
              begin('vault', 0.29 + 0.08 * v.length, v);
              active.running = true;
            }
          }
        }
      }
      if (!active && !p.grounded) {
        if (airReady && p.jumpEdge && !falling && !ctx.state.hud?.paused) {
          // The motor still owns gravity, horizontal steering and collisions.
          // Leave room for the full arc under the nearest ceiling.
          const clearance = p._ceiling(p.pos, p.pos.y) - p.pos.y - 1.75;
          if (clearance >= 0.53) {
            const reverse = p.keys.KeyS || p.keys.ArrowDown || gp?.mz < -0.25;
            airReady = false;
            sequence++;
            state.flair = 2 * ((sequence * 0.618033989) % 1) - 1;
            state.plant = sequence % 2 ? 1 : -1;
            state.move = reverse ? 'backflip' : 'frontflip';
            state.stunt = state.airFlip = true;
            state.side = state.phase = 0;
            p.vel.y = Math.min(4.2, Math.sqrt(2 * 9.81 * clearance));
          }
        }
        if (state.airFlip) {
          state.phase = Math.min(1, state.phase + dt / 0.59);
          if (state.phase >= 1) reset();
        }
      }
      if (!active) return false;
      const { start, duration, dx, dz, v, yaw } = active;
      const elapsed = Math.min(duration, active.elapsed + dt);
      const t = (state.phase = elapsed / duration);
      const move = state.move;
      p.vel.set(0, 0, 0);
      p.speed = 0;
      p.grounded = move === 'slide';
      if (state.stunt) {
        const pos = t * 64;
        const i = Math.min(63, Math.floor(pos));
        const q = active.path[i].clone().lerp(active.path[i + 1], pos - i);
        if (crosses(p.col, p.pos, q, 1.75) || blocked(q, false)) {
          reset();
          return true;
        }
        active.elapsed = elapsed;
        p.pos.copy(q);
        p.grounded = move === 'dash';
        state.timeScale = p.reducePan
          ? 1
          : 1 - (move === 'dash' ? 0.09 : 0.23) * Math.sin(Math.PI * t) ** 4;
        if (t >= 1) {
          p.grounded = true;
          const end = active.path[64],
            prev = active.path[63];
          p.vel
            .set(end.x - prev.x, 0, end.z - prev.z)
            .multiplyScalar(64 / duration);
          cooldown = 0.16;
          if (move !== 'wallrise') wallLock = false;
          reset();
        }
        return true;
      }
      if (move === 'boost' || move === 'lower') {
        const up = move === 'boost';
        active.elapsed = elapsed;
        const f = (state.lift = active.path.place(t));
        const turn = ease(t / 0.22);
        const angle = Math.PI / 2 - yaw;
        p.yaw = yaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * turn;
        p.pos.x = start.x + (O.x + cx + 0.39 - start.x) * turn;
        p.pos.z = start.z + (O.z + cz - start.z) * turn;
        p.crouch =
          turn * (1 - ease(f / 0.49)) * (up ? 1 : 1 - ease((t - 0.8) / 0.2));
        const look = -0.86 + 1.68 * ease(f / 0.72);
        p.pitch = active.pitch + (look - active.pitch) * turn;
        if (!up) p.pitch += (-0.08 - p.pitch) * ease((t - 0.8) / 0.2);
        if (t >= 1) {
          p.grounded = true;
          reset();
          if (up) begin('climb', 1.42);
        }
        return true;
      }
      if (move === 'slide' || move === 'vault') {
        // Even a long frame must follow the arc over the lip, not its chord.
        const q = p.pos.clone();
        const slide = move === 'slide';
        while (active.elapsed < elapsed) {
          active.elapsed = Math.min(elapsed, active.elapsed + 1 / 60);
          const f = active.elapsed / duration;
          // Exact integral of the slide's linearly falling speed.
          const [d, h] = slide
            ? [active.elapsed * (4.9 - 1.9 * f), 0]
            : vaultPoint(v, f);
          q.set(start.x + dx * d, start.y + h, start.z + dz * d);
          const crouch = slide
            ? ease(f * 5) * (down ? 1 : 1 - ease((f - 0.74) / 0.26))
            : ease(f / 0.25) * (1 - ease((f - 0.67) / 0.33));
          const height = 1.75 - 0.6 * Math.min(p.crouch, crouch);
          if (
            crosses(p.col, p.pos, q, height) ||
            ((slide || f === 1) &&
              Math.abs(p._ground(q, start.y) - start.y) > 0.1)
          ) {
            // Consume this tick. Falling through to ordinary input would
            // reapply the same long frame and potentially trigger a jump.
            reset();
            return true;
          }
          p.pos.copy(q);
          p.crouch = crouch;
        }
      } else {
        active.elapsed = elapsed;
        const up = move === 'climb';
        if (up) p.pitch += (-0.08 - p.pitch) * (1 - Math.exp(-dt * 4));
        const f = up ? t : 1 - t;
        // Feet stay under the opening until they clear the lip.
        const near = 1 - ease(f / 0.19),
          far = ease((f - 0.7) / 0.3);
        const lip = O.x + west - 0.43;
        const reach = O.x + west + 0.32;
        const angle = Math.PI / 2 - yaw;
        p.yaw =
          yaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * ease(t / 0.23);
        if (up && !p.reducePan) p.yaw += 0.35 * far;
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
          const speed = active.running ? 6.6 : 2.7;
          p.vel.set(dx * speed, 0, dz * speed);
        }
        reset();
        if (move === 'descend' && maya() && ctx.state.maya.roof) carry(false);
      }
      return true;
    };
    this.dispose = () => {
      off();
      this.exitWater();
      delete p.traverse;
      bounds.forEach((b) => B.removeCollider(b));
      reset();
    };
  },
});
