import * as T from 'three';
import { registerSystem } from '../systems.js';
import { CEIL } from '../build.js';
import { WATER_Y } from '../exterior.js';

const { smoothstep, lerp } = T.MathUtils;

// Twin guide cables, sheaves, beacon strips and a narrow maintenance cradle.
function hardware(root, height) {
  const steel = 0x384044,
    paint = 0xbf681c,
    black = 0x171e20;
  const mat = new T.MeshStandardMaterial({ roughness: 0.44, metalness: 0.42 });
  const box = new T.BoxGeometry();
  const temp = new T.Object3D();
  function bank(n, m = mat) {
    const mesh = new T.InstancedMesh(box, m, n);
    mesh.count = 0;
    root.add(mesh);
    function add(x, y, z, w, h, d, color, tilt = 0) {
      temp.position.set(x, y, z);
      temp.scale.set(w, h, d);
      temp.rotation.z = tilt;
      temp.updateMatrix();
      mesh.setMatrixAt(mesh.count, temp.matrix);
      mesh.setColorAt(mesh.count++, new T.Color(color));
    }
    return [mesh, add];
  }
  const [, frame] = bank(64),
    [cradle, deck] = bank(20),
    [, lamp] = bank(
      4,
      new T.MeshBasicMaterial({ color: new T.Color(2.5, 2.5, 2.5) }),
    );
  for (const side of [-1, 1]) {
    const z = 0.65 * side;
    frame(0, height / 2, z, 0.03, height + 2, 0.03, steel);
    frame(0.47, height + 0.76, z, 1.19, 0.16, 0.18, paint);
    frame(0.46, height + 0.44, z, 0.88, 0.09, 0.09, steel, -0.68);
    frame(0, height + 0.78, z, 0.37, 0.41, 0.24, black);
    frame(0.18, 0.67, z, 0.26, 1.8, 0.16, paint);
    lamp(0.035, 1.15, z, 0.045, 0.62, 0.14, 0x92ffdd);
    lamp(-0.2, height + 0.81, z, 0.05, 0.14, 0.18, 0xff9621);
    for (let y = 3; y < height; y += 3)
      frame(0.42, y, z, 0.94, 0.09, 0.075, steel);
    deck(0, 0.42, z, 0.125, 1, 0.13, black);
    deck(-0.02, 0.87, z, 1, 0.055, 0.07, paint);
    deck(-0.5, 0.4, z, 0.065, 0.91, 0.065, steel);
  }
  deck(0, -0.07, 0, 1.16, 0.14, 1.39, steel);
  for (let i = -4; i <= 4; i++)
    deck(-0.588, -0.065, i * 0.15, 0.022, 0.115, 0.13, i % 2 ? paint : black);
  return cradle;
}

// Surface ripples share a single irregular annulus. Vary orientation, width,
// position and decay so each stroke leaves a short broken wake.
function surface(root) {
  const ring = new T.RingGeometry(0.945, 1, 80);
  ring.rotateX(-Math.PI / 2);
  const v = ring.attributes.position;
  const colors = [];
  for (let i = 0; i < v.count; i++) {
    const a = Math.atan2(v.getZ(i), v.getX(i)),
      r = 1 + 0.03 * Math.sin(a * 5) + 0.02 * Math.cos(a * 13);
    v.setXYZ(i, v.getX(i) * r, 0, v.getZ(i) * r);
    colors.push(
      0.61,
      0.86,
      0.89,
      0.45 + 0.4 * Math.sin(a * 19) + 0.15 * Math.sin(a * 11),
    );
  }
  ring.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  const ripples = Array.from({ length: 8 }, () => {
    const mesh = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    );
    root.add(mesh);
    mesh.visible = false;
    return { mesh, age: 0, size: 0 };
  });
  let next = 0;
  function ripple(pos, size, age = 0) {
    const r = ripples[next++ % ripples.length];
    r.age = age;
    r.size = size;
    r.mesh.position.set(pos.x, WATER_Y + 0.009, pos.z);
    r.mesh.rotation.y = next * 1.3;
    r.mesh.visible = true;
  }
  const geo = new T.BufferGeometry(),
    points = new T.BufferAttribute(new Float32Array(144 * 3), 3);
  geo.setAttribute('position', points);
  const spray = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.023,
      color: 0xc8e9e8,
      transparent: true,
      depthWrite: false,
    }),
  );
  root.add(spray);
  spray.visible = false;
  spray.frustumCulled = false;
  let elapsed = 0;
  return {
    ripple,
    splash(pos, speed) {
      elapsed = 0;
      spray.visible = true;
      spray.position.set(pos.x, WATER_Y, pos.z);
      spray.scale.setScalar(Math.min(1, speed / 24));
      ripple(pos, 2.9);
      ripple(pos, 2.2, -0.11);
      ripple(pos, 1.45, -0.21);
    },
    tick(dt) {
      for (const r of ripples) {
        if (!r.mesh.visible) continue;
        const t = (r.age += dt) / 1.6;
        if (t >= 1) {
          r.mesh.visible = false;
          continue;
        }
        const radius = 0.24 + r.size * Math.sqrt(Math.max(0, t));
        r.mesh.scale.set(radius, 1, 0.86 * radius);
        r.mesh.material.opacity = 0.58 * smoothstep(t, 0, 0.045) * (1 - t) ** 2;
      }
      if (!spray.visible) return;
      const t = (elapsed += dt);
      for (let i = 0; i < points.count; i++) {
        const a = i * 2.4,
          r = 0.24 + (1 + 0.9 * Math.cos(i * 5)) * t;
        points.setXYZ(
          i,
          Math.cos(a) * r,
          (4.1 + 2.15 * Math.sin(i * 37) - 4.905 * t) * t,
          Math.sin(a) * r,
        );
      }
      points.needsUpdate = true;
      spray.material.opacity = 0.92 * (1 - smoothstep(t, 0.34, 1.18));
      spray.visible = t < 1.18;
    },
    clear() {
      spray.visible = false;
      for (const r of ripples) r.mesh.visible = false;
    },
  };
}

registerSystem({
  id: 'flood',
  init(ctx) {
    const { O, player: p, sound, events } = ctx;
    const state = (ctx.state.flood = { lifting: false, splashes: 0 });
    const x = O.x - 1,
      z = O.z + 2.7,
      roof = O.y + CEIL + 0.3;
    const root = new T.Group(),
      rig = new T.Group();
    rig.position.set(x, WATER_Y, z);
    root.add(rig);
    const cradle = hardware(rig, roof - WATER_Y),
      water = surface(root);
    rig.traverse((o) => o.layers.set(ctx.layers.EXTERIOR));
    root.children
      .filter((o) => o !== rig)
      .forEach((o) => o.layers.set(ctx.layers.DYNAMIC));
    ctx.scene.add(root);
    let stroke = 0,
      previous;
    const enter = events.on('water:entry', ({ speed }) => {
      state.splashes++;
      stroke = 0;
      water.splash(p.pos, speed);
      sound.burst(165, 0.7, 0.73, 0.82, 'lowpass');
      sound.burst(1650, 0.68, 1.4, 1.05);
      sound.burst(540, 0.8, 2, 0.56);
      ctx.hud.toast(
        'SWIM TO THE WEST WALL  ·  GREEN LIGHTS MARK THE SERVICE WINCH',
        6500,
      );
    });
    function release() {
      if (state.lifting && p.traverse === ride) p.traverse = previous;
      state.lifting = false;
    }
    function reset() {
      release();
      state.splashes = 0;
      cradle.position.y = -0.15;
      water.clear();
    }
    reset();
    const restart = events.on('run:started', reset);
    const end = events.on('run:ended', release);
    let elapsed, yaw, angle, pitch;
    const start = new T.Vector3();
    function ride(dt) {
      const t = (elapsed = Math.min(5, elapsed + dt));
      const board = smoothstep(t, 0, 0.56),
        up = smoothstep(t, 0.5, 4.45),
        over = smoothstep(t, 4.39, 5);
      p.pos.set(
        lerp(start.x, x, board) + 2 * over,
        lerp(WATER_Y + 0.1, roof + 1.06, up) - 1.06 * smoothstep(t, 4.72, 5),
        lerp(start.z, z, board),
      );
      p.yaw = yaw + angle * board;
      p.pitch = lerp(pitch, -0.12, board);
      p.grounded = t === 5;
      cradle.position.y = lerp(0.1, roof + 1.06 - WATER_Y, up);
      if (t === 5) release();
      return true;
    }
    this.prompt = () =>
      ctx.run.active &&
      p.enabled &&
      p.swimming &&
      p.pos.x < O.x - 0.3 &&
      Math.hypot(p.pos.x - x, p.pos.z - z) <= 3
        ? 'RIDE SERVICE WINCH'
        : null;
    this.onInteract = () => {
      if (state.lifting) return true;
      if (!this.prompt()) return false;
      const parkour = ctx.systems.get('parkour');
      if (!parkour?.exitWater) return false;
      parkour.exitWater();
      state.lifting = true;
      elapsed = 0;
      start.copy(p.pos);
      yaw = p.yaw;
      pitch = p.pitch;
      const turn = -Math.PI / 2 - yaw;
      angle = Math.atan2(Math.sin(turn), Math.cos(turn));
      previous = p.traverse;
      p.traverse = ride;
      p.vel.set(0, 0, 0);
      p.speed = 0;
      ride(0);
      sound.burst(280, 2, 0.49, 0.65);
      return true;
    };
    this.update = (_, dt) => {
      if (!state.lifting)
        cradle.position.y = Math.max(-0.15, cradle.position.y - 18 * dt);
      if (p.swimming && (stroke -= dt) <= 0) {
        const moving = p.speed > 0.25;
        stroke = moving ? 0.39 : 1.22;
        water.ripple(p.pos, moving ? 0.98 : 0.46);
        if (moving) sound.burst(965, 0.65, 0.53, 0.17);
      }
      water.tick(dt);
    };
    this.dispose = () => {
      release();
      enter();
      restart();
      end();
      root.removeFromParent();
      const resources = new Set();
      root.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.material) resources.add(o.material);
        if (o.isInstancedMesh) resources.add(o);
      });
      resources.forEach((r) => r.dispose());
    };
  },
});
