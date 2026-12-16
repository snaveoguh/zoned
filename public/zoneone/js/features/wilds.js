import * as T from 'three';
import { registerSystem } from '../systems.js';
import { point, quarters, gates } from './route/path.js';
import { portPoint } from './port/path.js';
import { size, collide } from './wilds/plan.js';
import { streets } from './wilds/streets.js';
const names = [
  'Drowned Clocks',
  'Pink Salt',
  'Jade Canopy',
  'Ember Works',
  'Afterimage',
];
registerSystem({
  id: 'wilds',
  keys: ['KeyL'],
  init(ctx) {
    const { player: p, state, scene } = ctx;
    const w = (state.wilds = { inside: false, name: '', found: 0 });
    const endpoints = [
      portPoint(32, 5),
      ...quarters.map((q) => point(q + 24, -28)),
    ];
    const origin = new T.Vector3(5100, 3, 5100);
    const gatesRoot = new T.Group();
    scene.add(gatesRoot);
    const hoop = new T.TorusGeometry(1.65, 0.046, 8, 48),
      glow = new T.MeshBasicMaterial({ color: new T.Color(0.06, 2.5, 2.7) });
    const markers = endpoints.map((pt, i) => {
      const m = new T.Mesh(hoop, glow);
      m.layers.set(ctx.layers.EXTERIOR);
      m.position.copy(pt);
      m.position.y += 1.75;
      m.rotation.y = i ? 0.35 : Math.PI / 2;
      gatesRoot.add(m);
      return m;
    });
    let city,
      landing = 0,
      ground,
      x = 0,
      z = 0,
      ox = 0,
      oz = 0;
    const found = new Set();
    const port = () => ctx.systems.get('port');
    const stand = () =>
      p.enabled &&
      p.grounded &&
      !p.skate &&
      !p.bicycle &&
      !p.vehicle &&
      !state.parkour?.move &&
      !state.hud?.paused &&
      !state.port?.riding &&
      ctx.run.active;
    function warp(pt, yaw) {
      p.pos.copy(pt);
      p.vel.set(0, 0, 0);
      p.speed = 0;
      p.grounded = true;
      p.yaw = yaw;
      p.pitch = -0.025;
      p.placeCamera(0);
      scene
        .getObjectByName('Maya')
        ?.position.copy(pt)
        .add(new T.Vector3(0.65, 0, 0.22));
    }
    function enter(i) {
      if (!state.port.inside) port().enter();
      landing = i;
      ground = p.portGround;
      p.portGround = () => 3;
      state.port.group.visible = false;
      w.inside = true;
      city ??= streets(ctx);
      city.root.visible = true;
      ox = 0;
      oz = -i * 3;
      warp(origin.clone().add(new T.Vector3(1, 0, -3)), -0.39);
      ctx.hud.toast('THE FOLD · B CYCLE · N SKATE · L RETURN', 3900);
    }
    function leave(i) {
      if (!w.inside) return;
      w.inside = false;
      city.root.visible = false;
      p.portGround = ground;
      state.port.group.visible = state.port.inside;
      if (i) port().leave();
      warp(endpoints[i], i ? -1.22 : Math.PI);
    }
    function near() {
      if (!stand()) return -1;
      return markers.findIndex(
        (m) => m.visible && m.position.distanceToSquared(p.pos) < 12,
      );
    }
    this.prompt = () => {
      const i = near();
      if (i < 0) return null;
      if (!w.inside) return 'ENTER THE FOLD';
      if (!i) return 'SALT QUAY';
      const paid = gates.filter((g) => quarters[i - 1] + 24 > g).length;
      return paid > (state.route?.paid || 0)
        ? 'SEALED · PATROL ' + paid
        : 'RETURN TO ZONE ' + (5 - paid);
    };
    this.onInteract = () => {
      const i = near();
      if (i < 0) return false;
      if (!w.inside) enter(i);
      else if (!this.prompt().startsWith('SEALED')) leave(i);
      return true;
    };
    this.onKey = (_, e) => {
      if (!w.inside || e.code !== 'KeyL' || e.repeat) return false;
      if (stand()) leave(landing);
      else ctx.hud.toast('RETURN ON FOOT', 1300);
      return true;
    };
    let preview =
      ctx.params.get('tour') === 'wilds' && ctx.params.get('save') === '0';
    const local = new T.Vector3();
    this.update = (_, dt, time) => {
      if (preview && state.awake && ctx.run.active && p.enabled) {
        preview = false;
        enter(0);
      }
      if (!w.inside) {
        markers.forEach((m, i) => {
          m.visible = i ? !state.port?.inside : !!state.port?.inside;
          m.position.copy(endpoints[i]);
          m.position.y += 1.75;
        });
        return;
      }
      local.copy(p.pos).sub(origin);
      const dx = Math.floor(local.x / size),
        dz = Math.floor(local.z / size);
      x = ox + dx;
      z = oz + dz;
      if (Math.abs(dx) > 10 || Math.abs(dz) > 10) {
        const shift = new T.Vector3(dx * size, 0, dz * size);
        p.pos.sub(shift);
        p.cam.position.sub(shift);
        scene.getObjectByName('Maya')?.position.sub(shift);
        ox = x;
        oz = z;
      }
      city.root.position.copy(origin);
      city.root.position.x += (x - ox) * size;
      city.root.position.z += (z - oz) * size;
      city.step(x, z, time);
      markers.forEach((m, i) => {
        m.position.copy(origin);
        m.position.y += 1.75;
        m.position.x -= ox * size;
        m.position.z -= (oz + i * 3) * size;
        m.visible = m.position.distanceToSquared(p.pos) < 120 ** 2;
      });
      const id = x + ',' + z,
        tile = city.tiles.get(id);
      local.copy(p.pos).sub(city.root.position);
      collide(local, tile.plots);
      local.add(city.root.position).sub(p.pos);
      p.pos.add(local);
      p.cam.position.add(local);
      local.copy(p.pos).sub(city.root.position);
      if (
        !tile.plots.length &&
        Math.hypot(local.x - 18, local.z - 18) < 4 &&
        !found.has(id)
      ) {
        found.add(id);
        w.found = found.size;
        ctx.hud.toast(
          'ECHO ' + w.found + ' · ' + names[tile.kind].toUpperCase(),
          2600,
        );
      }
      w.name = names[tile.kind];
      w.x = x;
      w.z = z;
      w.loaded = city.tiles.size;
    };
    const clear = () => {
      if (w.inside) {
        city.root.visible = false;
        w.inside = false;
        if (state.port?.inside) p.portGround = ground;
        else delete p.portGround;
      }
      found.clear();
      w.found = 0;
    };
    const stop = ctx.events.on('run:started', clear);
    this.dispose = () => {
      stop();
      clear();
      city?.dispose();
      gatesRoot.removeFromParent();
      hoop.dispose();
      glow.dispose();
      delete state.wilds;
    };
  },
});
