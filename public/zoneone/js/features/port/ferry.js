import * as T from 'three';
import { walkers } from '../night/walkers.js';
import { character } from '../catalog/people.js';
import { portPoint } from './path.js';

const tide = 1.4,
  berth = 60,
  trip = 24,
  dwell = 20;
const teal = 0x08787d,
  bone = 0xf2e4bd,
  ox = 0xb8341a,
  yellow = 0xf2ad33,
  iron = 0x394149,
  ink = 0x101e28;
const light = [3, 1.5, 0.42],
  cyan = [0.17, 1.55, 1.91],
  red = [3, 0.04, 0.01];

// Double-ended shuttle. Keep the inshore side facing the market in both directions.
export function crossing(seconds) {
  const t = T.MathUtils.clamp(seconds / trip, 0, 1) * Math.PI;
  const u = Math.sin(t) ** 2;
  return { x: 8 + u * 52, z: 67 * u * (2 - u), speed: Math.sin(2 * t) };
}

// Salt streaks and chipped paint are in vessel space so the ship can move.
function finish(exposure) {
  return new T.ShaderMaterial({
    uniforms: { exposure },
    vertexShader: `
      varying vec3 p,n,c;
      void main(){
        vec4 q=instanceMatrix*vec4(position,1.);
        p=q.xyz;
        n=normalize(mat3(instanceMatrix)*normal);
        c=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*q;
      }`,
    fragmentShader: `
      varying vec3 p,n,c;
      uniform float exposure;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 uv=abs(n.y)>.6?p.xz:vec2(p.x+p.z,p.y);
        float rust=noise(uv*vec2(5.,.55))*.6+noise(uv*vec2(24.,1.8))*.4;
        float chip=noise(uv*13.);
        vec3 col=mix(c,vec3(.27,.059,.021),smoothstep(.64,.78,rust*.71+chip*.29));
        col*=exposure*(.88+.18*chip)*(.62+.38*n.y-.16*n.x+.13*n.z);
        if(max(c.r,max(c.g,c.b))>1.) col=c;
        gl_FragColor=vec4(col,1.);
      }`,
  });
}

function kit(root, material) {
  const parts = new Map(),
    pose = new T.Object3D();
  function add(shape, x, y, z, w, h, d, color, a = 0, b = 0, c = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(a, b, c);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    if (!parts.has(shape)) parts.set(shape, []);
    parts
      .get(shape)
      .push([
        pose.matrix.clone(),
        Array.isArray(color) ? new T.Color(...color) : new T.Color(color),
      ]);
  }
  const box = (...v) => add('plate', ...v);
  const pipe = (x, y, z, r, h, color) => add('pipe', x, y, z, r, h, r, color);
  const ring = (x, y, z, r, color) =>
    add('ring', x, y, z, r, r, r, color, 0, Math.PI / 2);
  function build() {
    for (const [type, pieces] of parts) {
      const geom =
        type === 'plate'
          ? new T.BoxGeometry()
          : type === 'pipe'
            ? new T.CylinderGeometry(1, 1, 1, 12)
            : new T.TorusGeometry(0.77, 0.23, 6, 16);
      const m = new T.InstancedMesh(geom, material, pieces.length);
      pieces.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, color);
      });
      root.add(m);
    }
  }
  return { box, pipe, ring, build };
}

function shuttle(ship, material) {
  const { box, pipe, ring, build } = kit(ship, material);
  box(0, 0.08, 0, 11, 1.4, 29, ox);
  box(0, 1, 0, 11.4, 1.15, 30, teal);
  box(0, 1.59, 0, 11.55, 0.16, 30, bone);
  box(0, 1.64, 0, 11, 0.08, 29, iron);
  // Raised loading ramps and striped hydraulic arms, one at each end.
  for (const end of [-1, 1]) {
    box(0, 2.52, end * 15, 7, 1.9, 0.16, iron, end * 0.36);
    for (let i = -6; i <= 6; i++)
      box(
        i * 0.52,
        2.54,
        end * 14.9,
        0.09,
        1.9,
        0.18,
        i % 3 ? ink : yellow,
        end * 0.36,
      );
    for (const side of [-1, 1]) {
      box(side * 3.95, 3.57, end * 14, 0.43, 4.3, 0.58, teal);
      box(side * 3.95, 4.1, end * 14.58, 0.084, 3.31, 0.1, ink, -end * 0.37);
      box(
        side * 3.95,
        5.81,
        end * 14,
        0.3,
        0.18,
        0.3,
        side === end ? red : cyan,
      );
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 5.61;
    box(x, 0.52, 0, 0.36, 0.23, 30, ink);
    box(x, 1.21, 0, 0.25, 0.13, 30, yellow);
    for (let i = -6; i <= 6; i++) {
      const z = i * 2.28;
      if (i % 2 === 0) {
        ring(s * 5.87, 0.81, z, 0.57, ink);
        box(s * 5.89, 1.36, z, 0.06, 0.6, 0.064, iron);
      }
      if (!i) continue;
      box(s * 5.33, 3.19, z, 0.19, 3.1, 0.18, teal);
      box(s * 5.33, 1.92, z, 0.22, 0.49, 0.23, yellow);
      box(s * 5.33, 4.27, z, 0.085, 1.08, 0.11, bone, 0.74);
      for (const y of [2.14, 2.61, 5.3, 5.82])
        box(s * 5.39, y, z, 0.066, 0.065, 2.3, bone);
      box(s * 5.39, 5.27, z, 0.063, 1.16, 0.068, bone);
      if (i % 2) ring(s * 5.51, 2.45, z, 0.35, ox);
      box(s * 4.83, 4.51, z, 0.16, 0.08, 1.34, i % 4 ? light : cyan);
      box(s * 3.56, 2.05, z, 0.62, 0.16, 2.11, ox);
      box(s * 3.2, 2.32, z, 0.11, 0.67, 2.11, iron);
    }
    box(s * 5.46, 4.67, 0, 0.24, 0.36, 29, teal);
    // Finned funnels.
    pipe(s * 3.78, 6.37, -6, 0.64, 3.6, ox);
    pipe(s * 3.78, 7.46, -6, 0.65, 0.37, bone);
    pipe(s * 3.78, 8.13, -6, 0.67, 0.52, ink);
    for (const z of [-7.4, 7.4]) {
      box(s * 3.7, 5.95, z, 0.16, 2.26, 0.18, teal);
      box(s * 2.43, 6.91, z, 3.95, 0.17, 0.21, bone);
    }
    for (let i = -3; i <= 3; i++) {
      box(
        s * 3.13,
        7.99,
        i * 0.99,
        0.1,
        1.07,
        0.91,
        i % 3 ? ink : 0x416273,
        0,
        0,
        -s * 0.12,
      );
      box(s * 3.22, 7.44, i * 0.99, 0.1, 0.07, 0.97, yellow);
    }
    for (let i = -3; i <= 3; i++)
      box(i * 0.84, 7.99, s * 3.64, 0.77, 1.06, 0.14, ink, s * 0.12);
  }
  box(0, 4.74, 0, 10.93, 0.24, 29, bone);
  box(0, 6.96, 0, 7.34, 0.22, 8, teal);
  box(0, 7.82, 0, 6.08, 1.65, 7.14, bone);
  box(0, 8.69, 0, 7, 0.24, 8.1, teal);
  box(0, 8.87, 0, 6.93, 0.09, 8, light);
  pipe(0, 10.58, 0, 0.11, 3.66, bone);
  box(0, 10.65, 0, 4, 0.1, 0.12, iron);
  pipe(0, 12.54, 0, 0.12, 0.2, red);
  for (const s of [-1, 1]) {
    pipe(s * 1.84, 11, 0, 0.035, 2.5, iron);
    pipe(s * 2, 9.26, 2, 0.42, 0.91, bone);
    box(s * 3.01, 8.34, 3.9, 0.22, 0.22, 0.22, light);
    for (let j = 0; j < 7; j++)
      box(s * 2, 5.01 + j * 0.29, s * (5.9 - j * 0.31), 1.12, 0.12, 0.32, iron);
  }
  build();
}

function quay(root, material) {
  const { box, pipe, ring, build } = kit(root, material);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = s * (3 + 2.8 * i);
      pipe(0.48, 1, z, 0.37, 4.5, iron);
      pipe(0.48, 2.96, z, 0.39, 0.34, yellow);
      ring(0.94, 1.12, z, 0.77, ink);
      if (i === 4) continue;
      box(0.48, 2.35, z + s * 1.4, 0.09, 0.12, 2.8, iron);
      box(0.48, 2.88, z + s * 1.4, 0.1, 0.09, 2.8, yellow);
    }
    pipe(-0.6, 2.17, s * 2.9, 0.28, 1.15, ink);
    pipe(-0.6, 2.76, s * 2.9, 0.42, 0.19, yellow);
    for (let i = 0; i < 5; i++)
      pipe(-0.6, 1.91 + i * 0.089, s * 2.9, 0.36, 0.075, 0xb9a580);
    // Gate towers and cantilevered floodlights.
    box(-0.1, 4.48, s * 2, 0.34, 5.81, 0.34, teal);
    box(-0.1, 5.79, s * 2, 0.36, 0.25, 0.36, yellow);
    box(0.85, 6.48, s * 2, 0.16, 2.42, 0.17, iron, 0, 0, -0.92);
    box(1.8, 7.25, s * 2, 0.62, 0.16, 0.64, light);
  }
  box(-0.1, 7.37, 0, 0.48, 0.4, 4.51, teal);
  box(-0.36, 7.37, 0, 0.07, 0.095, 4.35, cyan);
  build();
}

function skiffs(root, material) {
  const { box, pipe, build } = kit(root, material);
  for (let i = 0; i < 7; i++) {
    const x = 102 + ((i * 41) % 67),
      z = i * 53 - 151;
    box(x, 0.25, z, 3, 1.38, 11, i % 2 ? teal : ox);
    box(x, 0.94, z, 3.07, 0.2, 11, bone);
    box(x, 1.74, z - 1, 2.42, 1.5, 4, bone);
    box(x, 2, z - 1, 2.48, 0.54, 3.6, ink);
    pipe(x, 4, z, 0.08, 6, iron);
    box(x, 7, z, 0.25, 0.24, 0.25, red);
    box(x, 2.63, z - 1, 3.14, 0.15, 5, light);
  }
  build();
}

export function ferry(ctx, group) {
  const root = new T.Group(),
    ship = new T.Group(),
    boats = new T.Group(),
    ramp = new T.Group(),
    wake = new T.Group();
  root.position.copy(portPoint(berth, -10));
  root.position.y = tide;
  root.rotation.y = -berth / 360;
  root.name = 'Kaskazi · harbour shuttle';
  root.add(ship, boats, ramp);
  ship.add(wake);
  group.add(root);
  const exposure = { value: 0.6 },
    material = finish(exposure);
  shuttle(ship, material);
  // The seated cast moves in ship space, including the gentle deck roll.
  // Keep the ramp and both central aisles clear of passengers.
  const passengers = [];
  let riders;
  for (const side of [-1, 1]) {
    for (const bay of [-5, -3, -1, 1, 2, 4, 5]) {
      const id = (bay + 6) * 29 + (side > 0 ? 9 : 2);
      passengers.push({
        profile: character(id),
        side,
        bay,
        seated: true,
        pace: 0,
        speed: 0,
        delay: 0,
        offset: id,
      });
    }
  }
  quay(root, material);
  skiffs(boats, material);
  const gate = kit(ramp, material),
    foam = kit(wake, material);
  gate.box(1.15, 0, 0, 2.3, 0.14, 2.64, iron);
  for (const side of [-1, 1]) {
    gate.box(1.15, 0.08, side * 1.15, 2.3, 0.04, 0.15, yellow);
    for (let i = 0; i < 94; i++) {
      const v = i / 94;
      foam.box(
        side * (5.55 + v * 4 + Math.sin(i * 11) * 0.45),
        0.15 + 0.06 * Math.cos(i * 33),
        5 - v * 32,
        0.14 + 0.51 * (1 - v),
        0.07,
        0.37 + Math.sin(i * 41) * 0.24,
        0xc7e8e6,
        0,
        -side * 0.35,
      );
    }
  }
  gate.build();
  foam.build();
  ramp.position.y = 1.54;
  // A low-resolution departure board changes once per second, only near the berth.
  let board, lastStatus;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 192;
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const panel = new T.Mesh(
      new T.PlaneGeometry(3.8, 0.95),
      new T.MeshBasicMaterial({ map: texture }),
    );
    panel.position.set(-0.41, 5.83, 0);
    panel.rotation.y = -Math.PI / 2;
    root.add(panel);
    const pen = canvas.getContext('2d');
    board = {
      draw(status) {
        if (status === lastStatus) return;
        lastStatus = status;
        pen.fillStyle = '#0a2225';
        pen.fillRect(0, 0, 768, 192);
        pen.fillStyle = '#fcb339';
        pen.fillRect(0, 0, 158, 192);
        pen.fillStyle = '#112827';
        pen.font = 'bold 110px sans-serif';
        pen.fillText('05', 15, 135);
        pen.fillStyle = '#fff1c9';
        pen.font = 'bold 65px sans-serif';
        pen.fillText('K A S K A Z I', 194, 82);
        pen.fillStyle = '#6fefda';
        pen.font = 'bold 37px monospace';
        pen.fillText(status, 194, 149);
        texture.needsUpdate = true;
      },
      dispose() {
        texture.dispose();
        panel.material.dispose();
        panel.geometry.dispose();
      },
    };
  }
  if (ctx.layers) root.traverse((o) => o.layers.set(ctx.layers.EXTERIOR));
  const p = ctx.player,
    target = new T.Vector3(),
    origin = new T.Vector3();
  let clock = -dwell,
    riding = false,
    startYaw = 0,
    startPitch = 0;
  function release() {
    if (!riding) return;
    p.pos.copy(origin);
    p.vel.set(0, 0, 0);
    p.yaw = startYaw;
    p.pitch = startPitch;
    riding = false;
    ctx.controls.unlock('ferry');
  }
  function prompt() {
    if (
      riding ||
      !p.enabled ||
      p.bicycle ||
      p.swimming ||
      !p.grounded ||
      p.pos.distanceToSquared(landing) > 7
    )
      return null;
    return clock <= -2 ? 'RIDE THE HARBOUR FERRY · 28 S' : null;
  }
  const landing = portPoint(berth, -8.7);
  return {
    get riding() {
      return riding;
    },
    cancel: release,
    prompt,
    interact() {
      if (!prompt()) return false;
      ctx.controls.lock('ferry');
      riding = true;
      origin.copy(p.pos);
      startYaw = p.yaw;
      startPitch = p.pitch;
      clock = -2;
      return true;
    },
    update(dt, time, s) {
      root.visible =
        riding ||
        Math.abs(
          Math.atan2(Math.sin((s - berth) / 360), Math.cos((s - berth) / 360)),
        ) < 1.18;
      if (!root.visible) return;
      exposure.value =
        ctx.state.city?.slot === 'night'
          ? 0.23
          : ctx.state.city?.slot === 'golden'
            ? 1.21
            : 0.68;
      clock += dt;
      if (clock >= trip + 2) {
        release();
        clock = -dwell;
      }
      board?.draw(
        clock <= -2
          ? 'BOARDING   /   QUAY 05'
          : 'ARRIVAL IN  ' + Math.ceil(trip + 2 - clock) + ' S',
      );
      const { x, z, speed } = crossing(clock);
      ship.position.set(x, 0.043 * Math.sin(time * 1.4), z);
      ship.rotation.z = 0.004 * Math.sin(time * 0.81);
      if (ctx.camera && (riding || Math.abs(s - berth) < 90)) {
        riders ??= walkers(ctx, ship, true);
        riders.begin();
        for (const a of passengers) {
          const floor = 2.13 - 0.48 * a.profile.height;
          riders.draw(
            a,
            3.58 * a.side,
            a.bay * 2.28,
            (a.side * Math.PI) / 2 + 0.16 * Math.sin(a.bay),
            time,
            floor,
          );
        }
      } else riders?.begin();
      boats.position.set(0, 0.13 * Math.sin(time), 18 * Math.sin(0.06 * time));
      wake.visible = Math.abs(speed) > 0.06;
      wake.rotation.y = speed < 0 ? Math.PI : 0;
      wake.scale.z = Math.abs(speed) * (0.95 + 0.045 * Math.sin(time * 7));
      ramp.rotation.z =
        1.51 *
        T.MathUtils.smoothstep(Math.min(clock, trip - clock), -0.48, 0.26);
      if (!riding) return;
      const blend = T.MathUtils.smoothstep(
        Math.min(clock + 2, trip + 2 - clock),
        0,
        1.46,
      );
      target
        .set(x - 4.12, 1.68 + ship.position.y, z)
        .applyQuaternion(root.quaternion)
        .add(root.position);
      p.pos.lerpVectors(origin, target, blend);
      p.vel.set(0, 0, 0);
      p.grounded = true;
      const delta = root.rotation.y + Math.PI / 2 - startYaw;
      p.yaw = startYaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * blend;
      p.pitch = T.MathUtils.lerp(startPitch, 0.09, blend);
      p.placeCamera?.(0);
    },
    dispose() {
      release();
      riders?.dispose();
      root.removeFromParent();
      root.traverse((o) => {
        if (o.isInstancedMesh) {
          o.geometry.dispose();
          o.dispose();
        }
      });
      board?.dispose();
      material.dispose();
    },
  };
}
