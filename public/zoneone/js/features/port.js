import { patrol } from './port/patrol.js';
import { harbourSpan } from './port/link.js';
import { mechanic } from './port/mechanic.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { point } from './route/path.js';
import {
  quay,
  coastalWater,
  portPoint,
  portCoords,
  portGround,
  swimLimit,
  inlandLimit,
} from './port/path.js';
import { market } from './port/market.js';
import { crowd, marketLedger } from './port/crowd.js';
import { ferry } from './port/ferry.js';

// The same striped wayfinding panel marks both ends of the crossing.
function sign(ctx, parent, origin, toward, title) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  c.fillStyle = '#102527';
  c.fillRect(0, 0, 512, 128);
  c.fillStyle = '#ffb456';
  c.fillRect(0, 0, 512, 8);
  c.font = 'bold 25px monospace';
  c.fillText('05    /    WATER TAXI', 24, 44);
  c.fillStyle = '#e6fdfa';
  c.font = 'bold 49px monospace';
  c.fillText(title, 24, 102);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(
    new T.PlaneGeometry(3.2, 0.8),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  panel.position.copy(origin);
  panel.position.y += 2.8;
  panel.rotation.y = Math.atan2(toward.x - origin.x, toward.z - origin.z);
  panel.layers.set(ctx.layers.EXTERIOR);
  parent.add(panel);
  const iron = new T.MeshBasicMaterial({ color: 0x405453 });
  const pole = new T.BoxGeometry(0.074, 3.23, 0.074);
  for (const side of [-1, 1]) {
    const post = new T.Mesh(pole, iron);
    post.position.set(1.58 * side, -1.2, -0.05);
    post.layers.set(ctx.layers.EXTERIOR);
    panel.add(post);
  }
  return () => {
    panel.removeFromParent();
    map.dispose();
    panel.geometry.dispose();
    panel.material.dispose();
    pole.dispose();
    iron.dispose();
  };
}

registerSystem({
  id: 'port',
  init(ctx) {
    const { player: p, state, events } = ctx;
    const stopLedger = marketLedger(ctx);
    const bay = point(24, 26),
      road = point(24, 0),
      home = portPoint(0);
    const removeSign = sign(ctx, ctx.scene, bay, road, 'SALT QUAY');
    const water = ctx.exterior.water;
    let sea,
      originalSea,
      removeSpan,
      approaching = false;
    let sentries, people, stalls, engineer, boat, removeQuay, removeReturn, streetY;
    const info = (state.port = {
      inside: false,
      s: 0,
      lateral: 0,
      swimLimit,
      group: null,
      strike: (beat, style) =>
        info.inside &&
        !state.wilds?.inside &&
        !boat?.riding &&
        people?.strike(beat, style),
      get riding() {
        return !!boat?.riding;
      },
    });
    function build() {
      if (info.group) return;
      const group = new T.Group();
      group.name = 'Salt Quay';
      removeQuay = quay(group);
      removeSpan = harbourSpan(group);
      removeReturn = sign(
        ctx,
        group,
        portPoint(0, 6.8),
        portPoint(6, 6.8),
        'HOLLOWAY',
      );
      stalls = market(ctx, group);
      engineer = mechanic(ctx, group);
      people = crowd(ctx, group);
      sentries = patrol(ctx, group);
      boat = ferry(ctx, group);
      group.traverse((o) => o.layers.set(ctx.layers.EXTERIOR));
      ctx.scene.add(group);
      info.group = group;
    }
    function place(target, yaw, pitch) {
      ctx.systems.get('parkour')?.exitWater?.();
      p.pos.copy(target);
      p.vel.set(0, 0, 0);
      p.speed = p.crouch = 0;
      p.grounded = true;
      p.yaw = yaw;
      p.pitch = pitch;
      p.viewPan = 1;
      p.placeCamera(0);
      if (state.maya) {
        state.maya.roof = true;
        state.maya.sit = false;
        const dog = ctx.scene.getObjectByName('Maya');
        if (dog) dog.position.copy(target).add(new T.Vector3(0, 0.008, -0.65));
      }
    }
    this.approach = (visible) => {
      approaching = !!visible;
      if (approaching) build();
      if (info.group)
        info.group.visible =
          approaching || (info.inside && !state.wilds?.inside);
    };
    function deckGround(pos, from) {
      if (boat.riding) return p.pos.y;
      if (
        pos.x >= 1000 &&
        pos.x <= 1180 &&
        Math.abs(pos.z - 650) < 5.73 &&
        from >= 2.66
      )
        return 3;
      return portGround(pos, from);
    }
    this.road = (active) => {
      if (!active) return leave();
      build();
      if (!info.inside) {
        streetY = p.streetY;
        originalSea = water.geometry;
        sea ??= coastalWater();
        water.geometry = sea;
      }
      info.inside = info.group.visible = true;
      p.streetY = quayLevel;
      p.portGround = deckGround;
      Object.assign(info, portCoords(p.pos));
    };
    function quayLevel() {
      return 3;
    }
    this.enter = (resume = false) => {
      this.road(true);
      if (resume) {
        const { s, lateral } = portCoords(p.pos);
        place(
          portPoint(s, T.MathUtils.clamp(lateral, -8, 7.4)),
          p.yaw,
          p.pitch,
        );
      } else {
        place(home, Math.PI, -0.08);
        ctx.hud.toast('SALT QUAY · MARKET 8 M · FERRY 60 M', 3600);
      }
      Object.assign(info, portCoords(p.pos));
      events.emit('port:enter', info);
      return true;
    };
    function leave(returnToBay = false) {
      if (!info.inside) return;
      if (boat.riding) {
        const pos = p.pos.clone(),
          { yaw, pitch } = p;
        boat.cancel();
        p.pos.copy(pos);
        p.yaw = yaw;
        p.pitch = pitch;
      }
      info.inside = false;
      info.group.visible = approaching;
      delete p.portGround;
      p.streetY = streetY;
      if (water.geometry === sea) water.geometry = originalSea;
      if (returnToBay)
        place(bay, Math.atan2(bay.x - road.x, bay.z - road.z), -0.08);
      events.emit('port:leave');
    }
    this.leave = leave;
    function available() {
      return (
        !state.wilds?.inside &&
        ctx.run.active &&
        p.enabled &&
        !p.vehicle &&
        !p.skate &&
        !p.bicycle &&
        !state.parkour?.move
      );
    }
    function action() {
      if (!available()) return null;
      if (!info.inside)
        return p.grounded && p.pos.distanceToSquared(bay) < 16
          ? 'WATER TAXI · SALT QUAY'
          : null;
      if (p.swimming)
        return portCoords(p.pos).lateral >= -13.6 ? 'CLIMB ONTO QUAY' : null;
      if (!p.grounded) return null;
      if (!state.driving?.network && p.pos.distanceToSquared(home) < 12.25)
        return 'WATER TAXI · HOLLOWAY HEIGHTS';
      // Board at the marked train doors even when a passer-by walks past.
      if (ctx.systems.get('railway')?.prompt?.()) return null;
      return boat.prompt() || people.prompt();
    }
    this.prompt = action;
    this.onInteract = () => {
      if (!action()) return false;
      if (!info.inside) return this.enter();
      if (p.swimming) {
        const { s } = portCoords(p.pos);
        place(portPoint(s, -8.2), p.yaw, p.pitch);
      } else if (
        !state.driving?.network &&
        p.pos.distanceToSquared(home) < 12.25
      )
        leave(true);
      else return boat.interact() || people.interact();
      return true;
    };
    let preview =
      ['port', 'repair', 'person'].includes(ctx.params.get('tour')) &&
      ctx.params.get('save') === '0';
    this.update = (_, dt, time) => {
      if (approaching && (!info.inside || state.wilds?.inside)) {
        info.group.visible = true;
        const { s } = portCoords(p.pos);
        stalls.update(dt, time, s);
        engineer.update(dt, time, s);
        people.update(dt, time, s);
        sentries.update(dt, time, s);
        boat.update(dt, time, s);
        return;
      }
      if (state.wilds?.inside) return;
      if (preview && state.awake && ctx.run.active && p.enabled) {
        preview = false;
        this.enter();
        if (ctx.params.get('tour') === 'person') {
          const a = people.visit(Number(ctx.params.get('id')));
          if (a) {
            const target = portPoint(a.s, a.lane);
            const here = portPoint(
              a.s + (a.speed < 0 ? -1.55 : 1.55),
              a.lane - 0.12,
            );
            place(
              here,
              Math.atan2(here.x - target.x, here.z - target.z),
              -0.09,
            );
            ctx.hud.toast(a.profile.name + ' · ' + a.profile.occupation, 4500);
          }
        }
        if (ctx.params.get('tour') === 'repair') {
          place(portPoint(24, 5.35), Math.PI / 2 - 24 / 360, -0.06);
          ctx.hud.toast('SALT QUAY · MARINE REPAIR', 2300);
        }
      }
      if (!info.inside) return;
      const { s, lateral } = portCoords(p.pos);
      const limit = inlandLimit(s);
      if (!p.vehicle && !boat.riding && !p.swimming && lateral > limit) {
        const diff = portPoint(s, limit).sub(p.pos).setY(0);
        p.pos.add(diff);
        p.cam.position.add(diff);
      }
      Object.assign(info, portCoords(p.pos));
      stalls.update(dt, time, s);
      engineer.update(dt, time, s);
      people.update(dt, time, s);
      sentries.update(dt, time, s);
      boat.update(dt, time, s);
    };
    let resume = false;
    const forget = ctx.run.persist('port', {
      get: () =>
        info.inside ? (state.wilds?.inside ? 'home' : 'deck') : false,
      set: (data) => {
        resume = data === 'home' || data === 'deck' ? data : false;
      },
    });
    const off = [
      events.on('run:started', () => {
        resume = false;
        this.approach(false);
        leave();
      }),
      events.on('run:resumed', () => {
        if (resume) this.enter(resume === 'deck');
      }),
      events.on('water:entry', () => {
        if (info.inside)
          ctx.hud.toast('SWIM TO THE QUAY · E TO CLIMB OUT', 3200);
      }),
    ];
    this.dispose = () => {
      leave();
      off.forEach((fn) => fn());
      forget();
      stopLedger();
      removeSign();
      boat?.dispose();
      people?.dispose();
      sentries?.dispose();
      stalls?.dispose();
      engineer?.dispose();
      removeSpan?.();
      removeQuay?.();
      sea?.dispose();
      removeReturn?.();
      info.group?.removeFromParent();
      delete state.port;
    };
  },
});
