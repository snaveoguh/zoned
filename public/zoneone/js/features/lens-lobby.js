import { trace } from './towns/trace.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { CITY_CENTRE } from '../exterior.js';
import { length, point, coords } from './route/path.js';
import { available, station, grip, climbStep } from './lens-lobby/limits.js';
import { entrance } from './lens-lobby/interior.js';
import { office } from './lens-lobby/office.js';
import { ascent } from './lens-lobby/ascent.js';
import { porcelain } from './lens-lobby/porcelain.js';
import { commuters } from './lens-lobby/commuters.js';

registerSystem({
  id: 'lens-lobby',
  init(ctx) {
    const {
      state,
      player: p,
      builder,
      controls,
      run,
      events,
      hud,
      sound,
    } = ctx;
    const info = (state.lobby = {
      inside: false,
      stage: 'outside',
      complete: false,
      paid: false,
      height: 0,
      eyeOff: 0,
    });
    const end = point(length),
      axis = point(1).sub(point(0)),
      yaw = Math.atan2(-axis.x, -axis.z);
    const origin = CITY_CENTRE.clone().setY(76);
    const hall = entrance(ctx, end, yaw);
    let room, upper, guard, workers, barrier;
    const boxes = [];
    function solid(x, y, z, w, h, d) {
      const box = builder.addCollider(
        new T.Box3().setFromCenterAndSize(
          new T.Vector3(x, y, z).add(origin),
          new T.Vector3(w, h, d),
        ),
      );
      boxes.push(box);
      return box;
    }
    function build() {
      for (const h of [0, 144]) {
        solid(0, h - 0.2, 0, 25, 0.4, 33);
        for (const side of [-1, 1]) {
          solid(side * 12.5, h + 3, 0, 1, 6, 33);
          solid(0, h + 3, side * 16.5, 25, 6, 1);
        }
      }
      solid(0, 145, 0, 2, 2, 1.3);
      solid(-4.625, 1.25, 9, 5.75, 2.5, 1.4);
      solid(6.875, 1.25, 9, 10.25, 2.5, 1.4);
      barrier = solid(0, 1.25, 9, 3.5, 2.5, 1.4);
      room = office(ctx, origin, info, solid);
      upper = ascent(ctx, origin, info);
      guard = porcelain(ctx, room.root);
      workers = commuters(ctx, room.root);
    }
    const meter = hud.addPanel(document.createElement('div'), { slot: 'tr' });
    meter.style.cssText =
      'background:#071117dc;border-left:3px solid #5afbe7;padding:10px 16px;color:white;font:600 14px monospace';
    meter.hidden = true;
    function sync(stage) {
      info.stage = stage;
      info.inside = stage !== 'outside';
      if (info.inside && !room) build();
      hall.door.visible = !info.inside;
      meter.hidden = stage !== 'climb';
      if (stage === 'climb') controls.lock('lens-lobby');
      else controls.unlock('lens-lobby');
      if (!room) return;
      room.root.visible = stage === 'office';
      barrier.min.y = origin.y + (info.paid ? -4 : 0);
      barrier.max.y = origin.y + (info.paid ? -2 : 2.5);
      if (!info.inside) {
        guard.update(0, false);
        upper.update(0, ctx.time);
      }
    }
    function move(stage, x, y, z, angle, pitch = 0) {
      sync(stage);
      if (info.inside) p.pos.copy(origin).add({ x, y, z });
      else p.pos.copy(point(length - 2.4));
      p.yaw = angle;
      p.pitch = pitch;
      p.vel.set(0, 0, 0);
      p.speed = 0;
      p.grounded = stage !== 'climb';
      p.lookLag.set(0, 0);
      p.camOff.set(0, 0, 0);
      p.placeCamera(0.25);
      sound.burst(165, 3, 0.24, 0.15);
    }
    function enter() {
      move('office', 0, 0, 14, 0);
      hud.toast('THE LENS · Pay 2 CR or slip through on the left', 3200);
    }
    function roof() {
      move('roof', 0, 144, -12, Math.PI, 0.08);
      hud.toast('ROOFTOP · Find the transfer archive', 2500);
    }
    function begin() {
      info.height = info.eyeOff = 0;
      move('climb', 0, 0, -17.12, Math.PI, 0.85);
    }
    info.caught = () => {
      if (info.stage !== 'office') return;
      move('office', 0, 0, 14, 0);
      hud.toast('ESCORTED BACK · Crouch by a desk to hide', 3000);
    };
    const reset = events.on('run:started', () => {
      info.complete = info.paid = false;
      info.height = info.eyeOff = 0;
      sync('outside');
    });
    const forget = run.persist('lens-lobby', {
      get: () => ({
        stage: info.stage,
        complete: info.complete,
        paid: info.paid,
        height: info.height,
      }),
      set(data) {
        info.complete = data?.complete === true;
        info.paid = data?.paid === true;
        info.height = Number.isFinite(data?.height)
          ? T.MathUtils.clamp(data.height, 0, 144)
          : 0;
        sync(
          ['office', 'climb', 'roof'].includes(data?.stage)
            ? data.stage
            : data?.inside
              ? 'office'
              : 'outside',
        );
      },
    });
    function nearby() {
      if (!run.active || run.dying || state.hud?.paused) return null;
      if (info.stage === 'climb') return 'abort';
      if (!p.enabled) return null;
      if (info.inside)
        return station(
          p.pos.x - origin.x,
          p.pos.z - origin.z,
          info.stage,
          info.paid,
        );
      if (state.route?.paid !== 4) return null;
      const { s, lateral } = coords(p.pos);
      return available(length - s, lateral, p.pos.y - end.y, state.route.paid)
        ? 'door'
        : null;
    }
    this.prompt = () => {
      switch (nearby()) {
        case 'door':
          return p.vehicle
            ? 'PARK WITH T'
            : p.bicycle
              ? 'DISMOUNT WITH B'
              : p.skate
                ? 'STEP OFF WITH N'
                : 'ENTER THE LENS';
        case 'exit':
          return 'RETURN TO THE CROSSING';
        case 'gate':
          return 'PAY 2 CR · TURNSTILE';
        case 'window':
          return 'CLIMB OUTSIDE THE LENS';
        case 'abort':
          return 'RETURN THROUGH WINDOW';
        case 'down':
          return 'DESCEND TO OFFICES';
        case 'archive':
          return info.complete ? 'READ TRANSFER RECORD' : 'SEARCH FOR NORA';
        default:
          return null;
      }
    };
    this.onInteract = () => {
      switch (nearby()) {
        case 'door':
          if (p.vehicle || p.bicycle || p.skate) hud.toast(this.prompt(), 2000);
          else enter();
          break;
        case 'exit':
          move('outside', 0, 0, 0, yaw - Math.PI);
          break;
        case 'gate':
          if (state.money >= 2) {
            state.money -= 2;
            info.paid = true;
            sync('office');
            hud.toast('PASS ACCEPTED · Find the far window', 2500);
          } else hud.toast('NEED 2 CR · Try the left aisle', 2200);
          break;
        case 'window':
          begin();
          break;
        case 'abort':
        case 'down':
          move('office', 0, 0, -13, Math.PI);
          break;
        case 'archive':
          if (!info.complete) {
            info.complete = true;
            events.emit('lens:record');
          }
          sound.burst(818, 8, 0.35, 0.17);
          hud.toast(trace(state).record, 7200);
          break;
        default:
          return false;
      }
      return true;
    };
    // Reuse the pulse action only while suspended above the city.
    this.onKey = (_, e) => {
      if (info.stage !== 'climb' || !['KeyX', 'Pad6'].includes(e.code))
        return false;
      if (!e.repeat && info.blocked && run.active && !state.hud?.paused) {
        info.eyeOff = 4;
        info.blocked = false;
        sound.burst(770, 4, 0.28, 0.18);
      }
      return true;
    };
    function climb(dt) {
      if (climbStep(info, p.keys, dt)) {
        roof();
        return;
      }
      const h = info.height / 12,
        n = Math.floor(h);
      const x = T.MathUtils.lerp(
        grip(n),
        grip(n + 1),
        T.MathUtils.smoothstep(h - n, 0, 1),
      );
      p.pos.copy(origin).add({ x, y: info.height, z: -17.12 });
      p.vel.set(0, 0, 0);
      p.grounded = false;
      p.placeCamera(0);
      meter.textContent =
        Math.floor(info.height) +
        ' / 144 M · ' +
        (info.blocked ? 'X · PULSE THE EYE' : 'HOLD W + ' + info.direction);
    }
    let tour =
      ctx.params?.get('tour') === 'lens' && ctx.params.get('save') === '0';
    this.update = (_, dt, time) => {
      if (tour && run.active && p.enabled && state.awake) {
        tour = false;
        state.zone = 1;
        state.money = Math.max(2, state.money || 0);
        const deck = ctx.params.get('deck');
        if (deck === 'roof') roof();
        else if (deck === 'climb') begin();
        else enter();
      }
      if (!info.inside) return;
      if (info.stage === 'climb')
        climb(run.active && !state.hud?.paused ? dt : 0);
      const active = info.stage === 'office';
      if (active) room.update(dt, time);
      guard.update(dt, active);
      workers.update(dt, active);
      upper.update(dt, time);
    };
    this.dispose = () => {
      reset();
      forget();
      controls.unlock('lens-lobby');
      meter.remove();
      for (const box of boxes) builder.removeCollider(box);
      workers?.dispose();
      guard?.dispose();
      upper?.dispose();
      room?.dispose();
      hall.dispose();
      delete state.lobby;
    };
  },
});
