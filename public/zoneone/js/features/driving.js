import {
  takeWheel,
  networkStep,
  ridgeFrame as position,
  networkPosition,
  coastHeight,
  flatHeight,
} from './driving/network.js';
import { join, gate } from './outback/viaduct.js';
import { endlessFrame as frame, lap, edge } from './driving/orbit.js';
import { span, nextExit, landing, flow, follow } from './driving/junctions.js';
import { skyway } from './driving/skyway.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { point, coords, gates, length, width, quarters } from './route/path.js';
import { suspension } from './driving/suspension.js';
import { advance } from './driving/drive.js';
// Fine expansion joints are bounded by the wheel's available travel.
const roadHeight = (s, x) => point(s, x).y + 0.004 * Math.sin(11 * s + x);
const village = gate - 242;
const ridgeHeight = (s, x) =>
  position(s, x).y +
  (s < gate
    ? 0.021 * Math.sin(1.13 * s + 0.48 * x) * Math.cos(0.76 * x - 0.36 * s)
    : 0.005 * Math.sin(s * 1.85 + x));
export function ridgePoint(s, x, solids = [], car) {
  if (s >= gate) {
    const lane = 0.65 + 2.12 * T.MathUtils.smoothstep(s - gate, 0, 12);
    return { s, x: clamp(x, -lane, lane) };
  }
  // Village streets share a single ground plane. Stop at solid walls,
  // leaving the junctions, dirt shoulders and gaps between huts open.
  s = Math.max(village, s);
  x = clamp(x, -72, 72);
  if (s > gate - 3) {
    if (car?.s > gate - 3) x = clamp(x, -0.65, 0.65);
    else if (Math.abs(x) > 0.65) s = gate - 3;
  }
  for (const { min, max } of solids) {
    if (max.y < 60.2 || min.y > 61.4 || min.z <= -263) continue;
    const a = 5 - max.x - 0.94,
      b = 5 - min.x + 0.94;
    if (x <= a || x >= b) continue;
    const c = gate - 262 - max.z - 0.94,
      d = gate - 262 - min.z + 0.94;
    if (s <= c || s >= d) continue;
    if (car.x <= a || car.x >= b) x = car.x <= a ? a : b;
    else s = car.s <= c ? c : d;
  }
  return { s, x };
}
const haloHeight = (s, x) =>
  frame(s, x).y +
  0.013 * Math.cos(0.31 * s + x * 0.4) +
  0.018 * Math.pow(Math.max(0, Math.cos((s * Math.PI) / 15)), 72);
const axis = point(1).sub(point(0));
const roadYaw = Math.atan2(axis.x, axis.z);
const clamp = T.MathUtils.clamp;
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const decks = quarters.map((q) => [q + 24, q + 46, q + 70]);
// Car centres fit inside the cross streets. The narrower shop doors and
// traffic barriers are pedestrian-only. Constrain in short simulation steps.
export function roadPoint(s, x, stop) {
  s = clamp(s, 8, stop);
  const lane = Math.min(3, width(s) - 1);
  let result = { s, x: clamp(x, -lane, lane) },
    best = (result.x - x) ** 2;
  if (!best) return result;
  for (const roads of decks) {
    if (s < roads[0] - 2 || s > roads[2] + 2) continue;
    function option(a, b, c, d) {
      const z = clamp(s, a, b),
        l = clamp(x, c, d);
      const err = (z - s) ** 2 + (x - l) ** 2;
      if (err < best) {
        best = err;
        result = { s: z, x: l };
      }
    }
    for (const z of roads) option(z - 1.2, z + 1.2, -28.5, 28.5);
    for (const l of [-28, -14, 14, 28])
      option(roads[0] - 1, roads[2] + 1, l - 1, l + 1);
  }
  return result;
}
registerSystem({
  id: 'driving',
  keys: ['KeyT', 'KeyY'],
  init(ctx) {
    const { player: p, scene, camera, hud, state } = ctx;
    const status = (state.driving = {
      active: false,
      airborne: false,
      speed: 0,
      highway: false,
      metres: 0,
      laps: 0,
    });
    const motors = () => ctx.systems.get('motors');
    let track,
      town,
      car,
      mesh,
      index = -1,
      rideYaw,
      view = 0,
      unpack = 0;
    const eye = new T.Vector3(),
      forward = new T.Vector3(),
      target = new T.Vector3();
    const dash = hud.addPanel(document.createElement('div'), { slot: 'bl' });
    dash.hidden = true;
    const reduced =
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    function stage() {
      if (mesh || !state.outback?.active || !motors()?.createCar) return;
      mesh = motors().createCar(0);
      index = 3;
      const start = position(village);
      mesh.position.copy(start);
      mesh.rotation.y = start.yaw;
      mesh.traverse((m) => m.layers.enable(ctx.layers.DYNAMIC));
      mesh.material.uniforms.enamel.value.setHex(0xa83420);
      scene.add(mesh);
      car = { s: village, x: 0, yaw: 0, speed: 0, steer: 0, slip: 0, roll: 0 };
    }
    const candidates = () => {
      if (
        !p.enabled ||
        !p.grounded ||
        p.bicycle ||
        p.skate ||
        p.vehicle ||
        state.outback?.interior ||
        state.lobby?.inside ||
        state.parkour?.move
      )
        return -1;
      if (mesh && mesh.position.distanceTo(p.pos) < 3.25) return index;
      if (state.outback?.active) return -1;
      for (let i = 0; i < 3; i++) {
        const parked = motors()?.vehicle?.(i);
        if (parked?.visible && parked.position.distanceTo(p.pos) < 3.2)
          return i;
      }
      return -1;
    };
    const chassis = suspension();
    const delays = new Map();
    let elapsed = 0,
      launch = 0,
      selected = null;
    function returnToStreet(exit) {
      track.group.visible = false;
      status.highway = false;
      selected = status.exit = null;
      status.armed = false;
      delete status.returnPoint;
      car = town;
      if (exit) {
        const s = landing(exit.index, state.route.paid, gates, length);
        if (s !== null) {
          car = { ...town, s, x: 0, yaw: 0 };
          hud.toast(
            exit.name +
              (exit.index === state.route.paid && exit.index < 4
                ? ' · Patrol ahead · T to park'
                : ' · Maya aboard'),
            2800,
          );
          ctx.sound.burst(530, 4, 0.1, 0.12);
        }
      } else hud.toast('Back on the crossing', 1500);
      rideYaw = roadYaw + car.yaw;
      unpack = 1;
    }
    this.prompt = () =>
      status.highway && status.exit?.open
        ? (selected ? 'CANCEL EXIT' : 'TAKE EXIT') +
          ' · ' +
          status.exit.name.toUpperCase()
        : null;
    this.onInteract = () => {
      if (!status.highway || !p.enabled || !ctx.run.active) return false;
      if (status.exit?.open) {
        selected = selected ? null : status.exit;
        status.armed = !!selected;
        ctx.sound.burst(selected ? 660 : 330, 5, 0.08, 0.1);
      }
      return true;
    };
    function leave(reset = false) {
      if (status.highway) {
        selected = status.exit = null;
        status.armed = status.highway = false;
        track.group.visible = false;
        car = town;
        delete status.returnPoint;
      }
      if (status.active) {
        delete status.returnPoint;
        status.spine = status.airborne = status.active = false;
        delete p.vehicle;
        p.vel.set(0, 0, 0);
        p.speed = status.speed = 0;
        car.yawRate = car.breakaway = car.steer = car.slip = car.speed = 0;
        chassis.reset();
        p.lastMode = p.mode;
        p.viewPan = 1;
        if (!reset && car.network) {
          p.pos.set(
            car.x + 1.5 * Math.cos(car.yaw),
            3,
            car.s - 1.5 * Math.sin(car.yaw),
          );
          p.yaw = car.yaw - Math.PI;
          p.pitch = -0.14;
          hud.toast('On foot · T to drive', 1600);
        } else if (!reset) {
          const local = index === 3 && car.s < join;
          const out = local
            ? { s: car.s, x: car.x + (car.x > 0 ? -1.48 : 1.48) }
            : roadPoint(
                car.s - 1.42 * Math.sin(car.yaw),
                car.x + 1.42 * Math.cos(car.yaw),
                length - 2,
              );
          const spot = local ? position(out.s, out.x) : point(out.s, out.x);
          p.pos.copy(spot);
          p.yaw = (spot.yaw ?? roadYaw) + car.yaw - Math.PI;
          p.pitch = -0.14;
          hud.toast('On foot · T to drive', 1600);
        }
        dash.hidden = true;
        const worker = scene.getObjectByName('Worker');
        if (worker) worker.visible = true;
        const dog = scene.getObjectByName('Maya');
        if (dog) {
          dog.visible = true;
          if (!reset) dog.position.copy(p.pos).addScaledVector(axis, -0.8);
        }
      }
      if (reset) status.network = status.roadCar = status.fleet = null;
      if (reset && mesh) {
        mesh.removeFromParent();
        if (index < 3) motors()?.parked?.(index, true);
        mesh = null;
        index = -1;
      }
    }
    const reset = ctx.events.on('run:started', () => leave(true));
    const end = ctx.events.on('run:ended', () => leave(true));
    function tick(dt, gp) {
      const k = p.keys;
      const input = {
        highway: status.highway,
        gas:
          Number(!!(k.KeyW || k.ArrowUp || gp?.mz > 0.3)) -
          Number(!!(k.KeyS || k.ArrowDown || gp?.mz < -0.3)),
        turn:
          Number(!!(k.KeyA || k.ArrowLeft)) -
          Number(!!(k.KeyD || k.ArrowRight)) -
          (gp?.mx || 0),
        sprint: k.ShiftLeft || k.ShiftRight || gp?.run,
        brake: k.Space || gp?.jump,
      };
      const through = index === 3 && !status.highway;
      const stop = (gates[state.route.paid] ?? length) - 2.08;
      const main = (s, x) =>
        through && s < join
          ? ridgePoint(s, x, state.outback?.solids, car)
          : roadPoint(s, x, stop);
      if (p.enabled) {
        if (through && (car.network || car.s < join)) {
          networkStep(car, input, dt, main, state.quayRide?.fleet);
        } else
          advance(
            car,
            input,
            dt,
            status.highway ? edge : main,
            status.highway ? frame : undefined,
          );
      }
      status.network = car.network;
      status.roadCar = car.network === 'fold' ? car : null;
      if (status.highway) {
        if (p.enabled) elapsed += dt;
        const cars = flow(car.s, elapsed, launch, car.x, delays);
        follow(car, cars);
        if (selected && car.s >= selected.at) returnToStreet(selected);
        else {
          if (selected && selected.at - car.s > span) {
            selected = null;
            status.armed = false;
          }
          status.exit = selected ?? nextExit(car.s, state.route.paid);
          status.distance = Math.max(0, Math.ceil(status.exit.at - car.s));
          track.update(car.s, cars, elapsed);
        }
      }
      const ring = status.highway ? frame(car.s, car.x) : null;
      if (ring) {
        status.metres = car.s;
        status.laps = Math.max(0, Math.floor((car.s - launch) / lap));
      }
      const approach = through && !car.network && car.s < join;
      // A resumed run always spawns on foot. The high span has no pavement
      // for pedestrians, so keep the last Kilima parking bay as a safe spawn.
      if (approach || car.network === 'east')
        status.returnPoint ??= position(village - 2.75);
      else if (!ring) delete status.returnPoint;
      status.spine = through && !car.network;
      status.s = car.s;
      const world = car.network
        ? networkPosition(car)
        : ring || (approach ? position(car.s, car.x) : point(car.s, car.x));
      p.pos.copy(world);
      const yaw = (world.yaw ?? roadYaw) + car.yaw;
      p.yaw = yaw - Math.PI;
      p.pitch = -0.13;
      forward.set(Math.sin(yaw), 0, Math.cos(yaw));
      status.heading = yaw;
      status.lateral = car.x;
      status.slip = car.slip;
      p.vel
        .set(Math.sin(yaw - car.slip), 0, Math.cos(yaw - car.slip))
        .multiplyScalar(car.speed);
      p.speed = status.speed = Math.abs(car.speed);
      const body = chassis.update(
        car,
        yaw,
        dt,
        car.network
          ? car.network === 'east'
            ? coastHeight
            : flatHeight
          : ring
            ? haloHeight
            : approach
              ? ridgeHeight
              : roadHeight,
      );
      status.airborne = body.airborne;
      p.grounded = !body.airborne;
      mesh.position.copy(p.pos);
      mesh.position.y = body.y;
      mesh.rotation.set(body.pitch, yaw, body.bank, 'YXZ');
      // The contact shadow and lamp pool remain on the road as the body rises.
      const pool = mesh.getObjectByName('Contact pool');
      pool.position.y = 0.014 + p.pos.y - body.y;
      pool.rotation.x = -Math.atan(car.grade) - body.pitch;
      pool.rotation.z = -body.bank;
      const u = mesh.material.uniforms;
      u.travel.value.fromArray(body.wheels);
      u.spin.value = car.roll;
      u.steer.value = car.steer;
      u.brake.value = Number(!!(input.brake || input.gas < 0));
      const chase = yaw - (reduced ? 0 : 0.68 * car.slip);
      const lag = Math.atan2(
        Math.sin(rideYaw - chase),
        Math.cos(rideYaw - chase),
      );
      rideYaw = chase + clamp(lag, -0.54, 0.54) * Math.exp(-8.4 * dt);
      view = reduced
        ? Number(p.mode === 'tp')
        : ease(view, Number(p.mode === 'tp'), 9, dt);
      unpack = Math.min(1, unpack + dt * 1.55);
      const sweep = reduced
        ? 0
        : (1 - T.MathUtils.smoothstep(unpack, 0, 1)) * 0.51;
      const angle = view < 0.01 ? yaw : rideYaw + sweep;
      const pull = reduced ? 0 : body.acceleration * 0.022;
      const distance =
        1.27 - view * (6.2 + Math.min(1.65, p.speed / 36) + pull);
      eye.copy(p.pos);
      const pitch = reduced ? -Math.atan(car.grade) : body.cameraPitch;
      const elevation = reduced
        ? p.pos.y
        : T.MathUtils.lerp(body.y, body.cameraY, view);
      eye.y = elevation + 1.18 + view * 1.36 - distance * Math.sin(pitch);
      eye.x += Math.sin(angle) * distance;
      eye.z += Math.cos(angle) * distance;
      target.copy(p.pos).addScaledVector(forward, 4.5 + view * 0.7);
      target.y = elevation + 0.82 - Math.sin(pitch) * (4.5 + view * 0.7);
      // Retract before the camera swings through a building on a tight turn.
      if (distance < 0 && !car.network && !ring && !approach) {
        const focus = eye.clone().set(p.pos.x, eye.y, p.pos.z);
        const back = eye.clone().sub(focus).normalize();
        for (let i = 0.25; i < -distance; i += 0.25) {
          const { s, lateral } = coords(focus.clone().addScaledVector(back, i));
          const bounds = roadPoint(s, lateral, stop + 3);
          if (Math.hypot(bounds.s - s, bounds.x - lateral) > 0.95) {
            eye.copy(focus).addScaledVector(back, i - 0.22);
            break;
          }
        }
      }
      camera.position.copy(eye);
      camera.lookAt(target);
      if (!reduced) camera.rotateZ(-body.bank * (0.3 - 0.18 * view));
      dash.textContent =
        (car.breakaway > 0.25 && Math.abs(car.slip) > 0.15
          ? 'DRIFT ' + Math.round((Math.abs(car.slip) * 180) / Math.PI) + '° · '
          : '') +
        Math.round(status.speed * 3.6) +
        (ring
          ? ' KM/H · ' +
            status.exit.name.toUpperCase() +
            ' ' +
            status.distance +
            ' M · Y RETURN'
          : car.network === 'east'
            ? ' KM/H · M MAP · SPACE HANDBRAKE'
            : car.network
              ? ' KM/H · M MAP · SPACE HANDBRAKE · T PARK'
              : approach
                ? ' KM/H · M MAP · SPACE HANDBRAKE'
                : ' KM/H · Y SKYWAY · SPACE HANDBRAKE · T EXIT');
    }
    this.onKey = (_, e) => {
      if (state.outback?.active && !status.active && e.code !== 'KeyT')
        return false;
      if (status.network && status.active && e.code === 'KeyY') return true;
      if (status.active && status.network === 'east' && e.code === 'KeyT') {
        hud.toast('Park at the end of the viaduct', 1500);
        return true;
      }
      if (status.spine && car.s < join && e.code === 'KeyY') return true;
      if (
        status.spine &&
        car.s > gate - 6 &&
        car.s < join &&
        e.code === 'KeyT'
      ) {
        hud.toast('Viaduct · Park beyond the merge', 1500);
        return true;
      }
      const other =
        e.code === 'KeyT' &&
        !e.repeat &&
        !status.active &&
        status.network &&
        state.wilds?.inside &&
        candidates() !== 3 &&
        state.quayRide?.candidate();
      if (
        !other &&
        !status.active &&
        candidates() !== 3 &&
        state.wilds?.inside &&
        state.quayRide &&
        !state.wilds.interior
      ) {
        if (e.code === 'KeyT') {
          if (
            !e.repeat &&
            p.enabled &&
            ctx.run.active &&
            !state.hud?.paused &&
            !state.quayRide.toggle()
          )
            hud.toast('Stand beside a coupe on foot · T to drive', 1900);
          return true;
        }
        if (
          p.vehicle?.night &&
          ['KeyB', 'KeyR', 'KeyQ', 'KeyN', 'KeyY', 'KeyL'].includes(e.code)
        )
          return true;
      }
      if (status.highway && e.code === 'KeyE' && e.repeat) return true;
      if (
        status.active &&
        e.code === 'KeyY' &&
        !e.repeat &&
        p.enabled &&
        ctx.run.active
      ) {
        if (status.highway) {
          returnToStreet(null);
        } else {
          track ??= skyway(ctx);
          town = {
            ...car,
            speed: 0,
            slip: 0,
            steer: 0,
            yawRate: 0,
            breakaway: 0,
          };
          status.returnPoint = point(town.s, town.x);
          launch = state.route.paid * span;
          delays.clear();
          elapsed = 0;
          status.armed = false;
          car = {
            s: launch,
            x: -2,
            yaw: 0,
            speed: 0,
            roll: 0,
            steer: 0,
            slip: 0,
          };
          track.group.visible = status.highway = true;
          rideYaw = frame(launch).yaw;
          hud.toast(
            'HALO · E selects an exit · Y returns to your car bay',
            3200,
          );
        }
        unpack = 1;
        tick(0);
        return true;
      }
      if (status.highway && e.code === 'KeyT') {
        hud.toast('Y to return to the street before parking', 1800);
        return true;
      }
      if (status.active && ['KeyB', 'KeyR', 'KeyQ'].includes(e.code))
        return true;
      if (e.code !== 'KeyT' || e.repeat || !ctx.run.active || !p.enabled)
        return false;
      if (status.active) {
        if (car.airborne || status.speed > 1.3)
          hud.toast('Brake with Space before getting out', 1500);
        else leave();
        return true;
      }
      if (other) {
        takeWheel(car, other, mesh.material.uniforms.enamel.value);
        mesh.position.copy(networkPosition(car));
      }
      const i = other ? 3 : candidates();
      if (i < 0) {
        hud.toast('Approach a parked car on foot', 1700);
        return true;
      }
      const reenter =
        other ||
        (mesh && i === index && mesh.position.distanceTo(p.pos) < 3.25);
      if (!reenter) {
        leave(true);
        index = i;
        mesh = motors().createCar(i);
        motors().parked(i, false);
        scene.add(mesh);
        const { s, lateral } = coords(mesh.position);
        car = {
          s,
          x: Math.sign(lateral) * 28,
          yaw: (-Math.sign(lateral) * Math.PI) / 2,
          speed: 0,
          steer: 0,
          slip: 0,
          roll: 0,
        };
      }
      rideYaw =
        (car.network
          ? networkPosition(car).yaw
          : index === 3 && car.s < join
            ? position(car.s).yaw
            : roadYaw) + car.yaw;
      view = reduced ? Number(p.mode === 'tp') : 1;
      unpack = 0;

      p.vehicle = { tick };
      status.active = true;
      dash.hidden = false;
      p.vel.set(0, 0, 0);
      p.crouch = 0;
      const dog = scene.getObjectByName('Maya');
      if (dog) dog.visible = false;
      const worker = scene.getObjectByName('Worker');
      if (worker) worker.visible = false;
      hud.toast(
        car.network
          ? 'W drive · S brake · steer + tap Space to drift · M map'
          : index === 3
            ? 'W drive · D at Sun Gate for the Fold · M map · V view'
            : 'Maya aboard · Y highway · W drive · A/D turn · Shift boost · V view',
        3700,
      );
      tick(0);
      return true;
    };
    // An isolated unsaved test drive. Never relocate a normal run or a resume.
    let preview =
      ctx.params?.get('tour') === 'halo' && ctx.params.get('save') === '0';
    this.update = () => {
      stage();
      if (
        preview &&
        p.enabled &&
        ctx.run.active &&
        state.awake &&
        state.route &&
        motors()?.vehicle
      ) {
        preview = false;
        const bay = point(24, 28.5).sub(ctx.O);
        ctx.run._main.place({ x: bay.x, y: bay.y, z: bay.z, mode: 'tp' });
        p.grounded = true;
        if (state.maya) state.maya.roof = true;
        motors().update(ctx, 0, ctx.time);
        this.onKey(ctx, { code: 'KeyT' });
        if (status.active) this.onKey(ctx, { code: 'KeyY' });
      }
      if (status.active) return;
      if (candidates() !== 3 && state.wilds?.inside && state.quayRide) {
        const { driver, candidate } = state.quayRide;
        const nearby = !driver && candidate();
        dash.hidden = !(driver || nearby);
        if (driver)
          dash.textContent =
            (driver.speed < -0.1 ? 'R · ' : '') +
            Math.round(Math.abs(driver.speed) * 3.6) +
            ' KM/H' +
            (driver.breakaway > 0.32 && Math.abs(driver.slip) > 0.18
              ? ' · DRIFT ' +
                Math.round((Math.abs(driver.slip) * 180) / Math.PI) +
                '°'
              : '') +
            ' · SPACE HANDBRAKE · T EXIT';
        else if (nearby)
          dash.textContent = nearby.auto ? 'T · TAKE OVER' : 'T · DRIVE';
        return;
      }
      if (candidates() >= 0 && !dash.hidden) return;
      dash.hidden = candidates() < 0;
      if (!dash.hidden) dash.textContent = 'T · DRIVE';
    };
    this.dispose = () => {
      leave(true);
      track?.dispose();
      reset();
      end();
      dash.remove();
      delete state.driving;
    };
  },
});
