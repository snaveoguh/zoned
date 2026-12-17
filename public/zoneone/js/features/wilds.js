import { roads } from './towns/roads.js';
import { pursuit } from './wilds/pursuit.js';
import { nightBlock } from './night/block.js';
import { skytraffic } from './wilds/skytraffic.js';
import { pedestrians } from './wilds/pedestrians.js';
import { doors } from './wilds/doors.js';
import { locate } from './catalog/locations.js';
import { tree } from './wilds/tree.js';
import { residents } from './wilds/residents.js';
import { ascent } from './wilds/climb.js';
import { forestTrunks } from './catalog/buildings.js';
import { parcel } from './wilds/plan.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { point, quarters, gates } from './route/path.js';
import { portPoint } from './port/path.js';
import { size, collide } from './wilds/plan.js';
import { roofBoxes, rooftopGround } from './wilds/roofs.js';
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
    const patrol = pursuit(ctx);
    state.streetAlarm = (kind, person) => {
      if (!w.inside || w.interior) return;
      state.respect?.earn(
        kind === 'car' ? -6 : -3,
        kind === 'car' ? 'Hit pedestrian' : 'Street fight',
      );
      patrol.alarm(kind, person);
    };
    const climb = ascent(ctx, w);
    climb.reset();
    let village, folk, activeId, forest;
    const foot = new T.Vector3();
    w.base = new T.Vector3();
    function speaker() {
      if (!w.parcel?.village || !w.deck || !folk || w.climbing) return;
      foot.copy(p.pos).sub(w.base).subScalar(18);
      foot.y += 18;
      return folk.people.find((o) => o.position.distanceToSquared(foot) < 6.25);
    }
    const endpoints = [
      portPoint(32, 5),
      ...quarters.map((q) => point(q + 24, -28)),
    ];
    const legacy = new T.Vector3(5100, 3, 5100);
    const coast = new T.Vector3(1180, 3, 182);
    let origin = legacy,
      network = null,
      signs;
    let previousBoxes,
      solids = [];
    const floor = (pos, from) =>
      w.parcel?.village && w.deck
        ? 3 + w.deck
        : rooftopGround(solids, pos, from, 3);
    function clearSolids() {
      if (p.col === solids) p.col = previousBoxes;
      solids = [];
      previousBoxes = activeId = null;
    }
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
    let entries, crowd, traffic, night;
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
    w.door = () =>
      w.inside &&
      !w.interior &&
      !w.deck &&
      !w.climbing &&
      stand() &&
      (night?.near() || entries?.near());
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
    function build() {
      city ??= streets(ctx);
      entries ??= doors(ctx, city.root);
      crowd ??= pedestrians(ctx, city.root);
      traffic ??= skytraffic(ctx, city.root);
    }
    function stream(a, b, time, connected) {
      city.root.position.copy(origin);
      city.root.position.x += (a - ox) * size;
      city.root.position.z += (b - oz) * size;
      city.step(a, b, time, connected);
      if (connected) {
        signs ??= roads(ctx, city.root);
        signs.update(a, b, time);
      }
    }
    // A continuous drive changes the active ground and the tile window
    // only. Player, camera, followers and velocity retain world coordinates.
    function connect(next) {
      if (next === network) return;
      if (network === 'fold') {
        night?.reset();
        climb.reset();
        w.inside = false;
        clearSolids();
        if (p.portGround === floor) p.portGround = ground;
      }
      const nextCoastal = next === 'fold' || next === 'quay';
      if (!nextCoastal && (network === 'quay' || network === 'fold'))
        port().road(false);
      if (nextCoastal) port().road(true);
      network = next;
      if (!next) {
        origin = legacy;
        signs?.dispose();
        signs = null;
        port().approach(false);
        return;
      }
      ox = oz = 0;
      origin = coast;
      activeId = null;
      if (next === 'fold') {
        build();
        ground = p.portGround;
        p.portGround = floor;
        w.inside = true;
      }
    }
    function enter(i) {
      if (!state.port.inside) port().enter();
      landing = i;
      ground = p.portGround;
      p.portGround = floor;
      state.port.group.visible = false;
      w.inside = true;
      build();
      city.root.visible = true;
      ox = 0;
      oz = -i * 3;
      warp(origin.clone().add(new T.Vector3(1, 0, -3)), -0.39);
      ctx.hud.toast('THE FOLD · B HOVERBOARD · N SKATE · L RETURN', 3900);
    }
    function nightArrival() {
      ox = 11;
      oz = -2;
      p.mode = p.lastMode = 'fp';
      warp(origin.clone().add(new T.Vector3(3.5, 0, 0.3)), -Math.PI / 2);
      p.pitch = 0.035;
      ctx.hud.toast('ZONE 5 · NIGHT SWIM · E shops · V view · L quay', 4000);
    }
    function leave(i) {
      if (!w.inside) return;
      night?.reset();
      climb.reset();
      w.inside = false;
      clearSolids();
      city.root.visible = false;
      p.portGround = ground;
      state.port.group.visible = state.port.inside;
      if (i) port().leave();
      warp(endpoints[i], i ? -1.22 : Math.PI);
    }
    // The railway lands on an open parcel, respecting the floating origin.
    this.arriveByRail = (stop) => {
      if (network) {
        connect('fold');
        warp(
          coast
            .clone()
            .add(new T.Vector3(stop.x * size + 18, 0, stop.z * size + 30)),
          0,
        );
        this.update(ctx, 0, ctx.time);
        return;
      }
      enter(0);
      ox = stop.x;
      oz = stop.z;
      warp(origin.clone().add(new T.Vector3(18, 0, 30)), 0);
      this.update(ctx, 0, ctx.time);
    };
    this.departByRail = () => (network ? connect('quay') : leave(0));
    function near() {
      if (network || !stand()) return -1;
      return markers.findIndex(
        (m) => m.visible && m.position.distanceToSquared(p.pos) < 12,
      );
    }
    this.prompt = () => {
      if (w.interior) return null;
      if (w.inside && (stand() || w.climbing)) {
        const person = speaker();
        if (person) return 'TALK · ' + person.character.name.toUpperCase();
        const route = climb.prompt();
        if (route) return route;
      }
      const i = near();
      if (i < 0)
        return w.inside && stand() && !w.deck && !w.climbing
          ? crowd.prompt()
          : null;
      if (!w.inside) return i ? 'ENTER THE FOLD' : 'NIGHT SWIM · THE FOLD';
      if (!i) return 'SALT QUAY';
      const paid = gates.filter((g) => quarters[i - 1] + 24 > g).length;
      return paid > (state.route?.paid || 0)
        ? 'SEALED · PATROL ' + paid
        : 'RETURN TO ZONE ' + (5 - paid);
    };
    this.onInteract = () => {
      if (w.interior) return false;
      if (w.inside && (stand() || w.climbing)) {
        const person = speaker();
        if (person) {
          person.greet?.();
          ctx.hud.toast(
            person.character.name + ' · ' + person.character.line,
            4300,
          );
          return true;
        }
        if (climb.toggle()) return true;
      }
      const i = near();
      if (i < 0)
        return (
          w.inside && stand() && !w.deck && !w.climbing && crowd.interact()
        );
      if (!w.inside) {
        enter(i);
        if (!i) nightArrival();
      } else if (!this.prompt().startsWith('SEALED')) leave(i);
      return true;
    };
    this.onKey = (_, e) => {
      if (!w.inside || e.code !== 'KeyL' || e.repeat) return false;
      if (w.interior) state.premises.exit();
      else if (network) return false;
      else if (stand()) leave(landing);
      else ctx.hud.toast('RETURN ON FOOT', 1300);
      return true;
    };
    let preview =
      ['wilds', 'tree', 'building', 'night'].includes(ctx.params.get('tour')) &&
      ctx.params.get('save') === '0';
    const local = new T.Vector3();
    this.update = (_, dt, time) => {
      if (preview && state.awake && ctx.run.active && p.enabled) {
        preview = false;
        p.mode = p.lastMode = 'tp';
        enter(0);
        if (ctx.params.get('tour') === 'night') nightArrival();
        if (ctx.params.get('tour') === 'building') {
          const id = Number(ctx.params.get('id'));
          const place =
            Number.isInteger(id) && id >= 0 && id < 500 && locate(id);
          if (place) {
            const { x, z, plot } = place;
            ox = x;
            oz = z;
            warp(
              origin
                .clone()
                .add(
                  new T.Vector3(
                    plot.x,
                    0,
                    plot.z + (place.rear ? 1 : -1) * (plot.d / 2 + 1.3),
                  ),
                ),
              place.rear ? 0 : Math.PI,
            );
            p.pitch = -0.02;
            ctx.hud.toast(
              'THE FOLD · ' +
                x +
                ' / ' +
                z +
                ' · E AT DOORS · CLIMB BESIDE THEM',
              3900,
            );
          }
        }
        if (ctx.params.get('tour') === 'tree') {
          warp(origin.clone().add(new T.Vector3(18, 0, -112)), 0);
          p.pitch = 0.21;
          ctx.hud.toast('THE SOUNDINGS · E AT THE LADDER · W TO CLIMB', 3900);
        }
      }
      let mode = state.driving?.network;
      // When parked, the car retains its own address. Follow the pedestrian
      // across the shared walkway in either direction, including on return.
      if (
        (mode === 'fold' || mode === 'quay') &&
        !state.driving.active &&
        (network === 'fold' || network === 'quay')
      ) {
        mode = network;
        if (
          !w.interior &&
          !state.port.riding &&
          !state.railway?.riding &&
          Math.abs(p.pos.z - 650) < 5.73 &&
          Math.abs(p.pos.x - coast.x) < 8
        ) {
          mode = p.pos.x < coast.x ? 'quay' : 'fold';
        }
      }
      connect(['fold', 'east', 'quay'].includes(mode) ? mode : null);
      const connected = network === 'fold';
      if (network)
        port().approach(
          !w.interior &&
            (network === 'quay' ||
              (connected &&
                Math.hypot(p.pos.x - coast.x, p.pos.z - 650) < 175)),
        );
      if (w.interior || !w.inside) patrol.update(dt, time);
      gatesRoot.visible = !network && !w.interior;
      if (city) city.root.visible = w.inside && !w.interior;
      if (w.interior) {
        night?.reset();
        return;
      }
      if (!w.inside) {
        if (network) {
          if (
            Math.hypot(
              p.pos.x - coast.x,
              p.pos.z - (network === 'east' ? 110 : 650),
            ) < 390
          ) {
            build();
            city.root.visible = true;
            stream(0, Math.floor((p.pos.z - coast.z) / size), time, true);
          }
          return;
        }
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
      x = connected ? Math.max(0, dx) : ox + dx;
      z = oz + dz;
      if (!connected && (Math.abs(dx) > 10 || Math.abs(dz) > 10)) {
        const shift = new T.Vector3(dx * size, 0, dz * size);
        p.pos.sub(shift);
        p.cam.position.sub(shift);
        scene.getObjectByName('Maya')?.position.sub(shift);
        ox = x;
        oz = z;
      }
      stream(x, z, time, connected);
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
      w.base.copy(city.root.position);
      const nearNight = x >= 8 && x <= 16 && z >= -5 && z <= 0;
      if (nearNight) night ??= nightBlock(ctx, city.root);
      if (activeId !== id) {
        if (p.col !== solids) previousBoxes = p.col;
        p.col = solids = roofBoxes(
          city.tiles,
          city.root.position,
          x,
          z,
          night?.surfaces,
        );
        activeId = id;
        w.parcel = parcel(x, z);
        w.parcel.buildings = tile.buildings;
        forest = w.parcel.forest ? forestTrunks(x, z) : null;
      }
      const tx = Math.round(x / 8) * 8,
        tz = Math.round((z + 4) / 8) * 8 - 4;
      const close = Math.max(Math.abs(tx - x), Math.abs(tz - z)) <= 3;
      if (close) {
        if (!village) {
          village = tree(ctx);
          city.root.add(village.root);
          folk = residents(ctx, village.root);
        }
        village.root.position.set(
          18 + (tx - x) * size,
          0,
          18 + (tz - z) * size,
        );
        village.update(dt, time);
        if (w.parcel.village) folk.update(dt, time);
      }
      if (village) village.root.visible = close;
      if (
        !w.climbing &&
        !w.deck &&
        !(connected && p.vehicle) &&
        (forest || p.vehicle)
      )
        collide(local, forest || tile.plots);
      if (connected && !p.vehicle && x === 0) local.x = Math.max(-5.1, local.x);
      climb.constrain(local);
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
      w.name = w.parcel.village
        ? 'The Soundings'
        : w.parcel.forest
          ? 'Lantern Wood'
          : names[tile.kind];
      w.x = x;
      w.z = z;
      if (nearNight || night?.hasCarNearby(x, z)) {
        night ??= nightBlock(ctx, city.root);
        night.place(x, z, dt);
        if (
          x >= 11 &&
          x <= 13 &&
          Math.abs(p.pos.z - w.base.z + 36 * (z + 2)) < 6
        )
          w.name = 'Night Swim';
      } else if (night) {
        night.dispose();
        night = null;
      }
      entries.update(x, z, connected);
      crowd.update(x, z, dt, time, connected);
      traffic.update(x, z, dt, time);
      night?.update(time);
      patrol.update(dt, time);
      w.loaded = city.tiles.size;
    };
    const clear = () => {
      if (network) connect(null);
      if (w.inside) {
        city.root.visible = false;
        night?.reset();
        climb.reset();
        w.inside = false;
        clearSolids();
        if (state.port?.inside) p.portGround = ground;
        else delete p.portGround;
      }
      patrol.reset();
      found.clear();
      w.found = 0;
    };
    const stop = ctx.events.on('run:started', clear);
    this.dispose = () => {
      patrol.dispose();
      delete state.streetAlarm;
      stop();
      clear();
      folk?.dispose();
      village?.dispose();
      night?.dispose();
      entries?.dispose();
      crowd?.dispose();
      traffic?.dispose();
      signs?.dispose();
      city?.dispose();
      gatesRoot.removeFromParent();
      hoop.dispose();
      glow.dispose();
      delete state.wilds;
    };
  },
});
