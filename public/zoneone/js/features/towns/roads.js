// Wayfinding in Fold metres. Local +Z faces approaching traffic. The poles
// sit outside a 7.6 m opening and the boards leave over 4.6 m of headroom.
import * as T from 'three';
import { stops, briefs } from './stops.js';

const east = -Math.PI / 2,
  south = Math.PI;
const jade = 0x86efc1,
  amber = 0xffb261,
  iron = 0x3a4747,
  bronze = 0x97613c;
const spine = 17 * 36;
const [brine, rootwake, loom] = stops;
const quay = 468;

function itinerary() {
  const gates = [],
    studs = [];
  function gate(x, z, yaw, out, back, color = jade, town = -1) {
    gates.push({ x, z, yaw, out, back, color, town });
  }
  // Each board has a small route strip and a main destination. The first
  // character indicates the arrow as seen from that side of the gantry.
  gate(
    -16,
    -72,
    east,
    '^NIGHT SWIM|RIGHT   /   SALT QUAY',
    '^SUN GATE|KILIMA   /   ZONE 01',
  );
  gate(
    18,
    -72,
    east,
    '^NIGHT SWIM|THE FOLD   /   EAST',
    '^SUN GATE|LEFT   /   SALT QUAY',
  );
  gate(
    364,
    -72,
    east,
    '^NIGHT SWIM|MARKET   /   32 M',
    '^SUN GATE|THE FOLD   /   WEST',
  );
  gate(
    spine - 14,
    -72,
    east,
    '>THREE TOWNS|BRINEGLASS   /   ROOTWAKE   /   NIGHT LOOM',
    '^NIGHT SWIM|SUN GATE   /   WEST',
    amber,
  );
  gate(
    spine,
    -53,
    south,
    '^NIGHT LOOM|VIA   /   THREE TOWNS',
    '<NIGHT SWIM|SUN GATE   /   WEST',
  );
  gate(
    0,
    -54,
    south,
    '^SALT QUAY|PORT   /   SOUTH',
    '<SUN GATE|RIGHT   /   NIGHT SWIM',
  );
  gate(
    0,
    quay - 15,
    south,
    '<THREE TOWNS|RIGHT   /   SALT QUAY',
    '^SUN GATE|THE FOLD   /   NORTH',
    amber,
  );
  gate(
    17,
    quay,
    east,
    '^THREE TOWNS|EAST   /   595 M TO TURN',
    '>SUN GATE|AHEAD   /   SALT QUAY',
  );
  gate(
    spine - 16,
    quay,
    east,
    '>THREE TOWNS|LEFT   /   NIGHT SWIM',
    '^SALT QUAY|PORT   /   WEST',
    amber,
  );
  gate(
    spine,
    quay - 15,
    south,
    '>SALT QUAY|AHEAD   /   THREE TOWNS',
    '^NIGHT SWIM|VIA   /   THE FOLD',
    amber,
  );
  gate(
    spine,
    quay + 15,
    south,
    '^BRINEGLASS|ROOTWAKE   /   NIGHT LOOM',
    '<SALT QUAY|AHEAD   /   NIGHT SWIM',
  );
  for (const town of stops) {
    const x = town.x * 36,
      z = town.z * 36;
    const name = town.name.toUpperCase(),
      color = briefs[town.id].tint;
    if (town !== loom) {
      gate(
        spine,
        z - 14,
        south,
        '<' + name + '|AHEAD   /   NIGHT LOOM',
        '^NIGHT SWIM|THE FOLD   /   NORTH',
        color,
      );
      gate(
        spine,
        z + 14,
        south,
        '^NIGHT LOOM|SOUTH   /   RAIL DISTRICT',
        '>' + name + '|AHEAD   /   NIGHT SWIM',
        color,
      );
      gate(
        spine + 15,
        z,
        east,
        '^' + name + '|RAIL   /   ' + (x - spine - 15) + ' M',
        '>NIGHT SWIM|LEFT   /   NIGHT LOOM',
      );
    }
    const vertical = town === loom;
    gate(
      x - (vertical ? 0 : 14),
      z - (vertical ? 14 : 0),
      vertical ? south : east,
      '^' +
        name +
        '|' +
        (vertical ? 'LEFT' : 'RIGHT') +
        '   /   ' +
        briefs[town.id].trade.toUpperCase() +
        '   +   RAIL',
      vertical
        ? '^NIGHT SWIM|NORTH   /   THE FOLD'
        : '^THE FOLD|WEST   /   NIGHT LOOM JUNCTION',
      color,
      town.id,
    );
  }
  // Reflector pairs reveal the turns through rain, without a floating HUD.
  function trail(x, z, end, vertical, color) {
    for (let i = vertical ? z : x; i < end; i += 36) {
      if (!vertical && z === -72 && i >= 396 && i < 504) continue;
      for (const d of [7, 18, 29])
        studs.push({
          x: vertical ? x : i + d,
          z: vertical ? i + d : z,
          vertical,
          color,
        });
    }
  }
  trail(0, -72, spine, false, jade);
  trail(0, -72, quay, true, amber);
  trail(0, quay, spine, false, amber);
  trail(spine, -72, loom.z * 36, true, jade);
  for (const s of [brine, rootwake])
    trail(spine, s.z * 36, s.x * 36, false, briefs[s.id].tint);
  return { gates, studs };
}

function board(label, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  const [title, detail] = label.slice(1).split('|');
  const ink = '#' + color.toString(16).padStart(6, '0');
  const metal = c.createLinearGradient(0, 0, 0, 128);
  metal.addColorStop(0, '#294039');
  metal.addColorStop(1, '#071112');
  c.fillStyle = metal;
  c.fillRect(0, 0, 512, 128);
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.strokeRect(5, 5, 502, 118);
  c.fillStyle = ink;
  c.fillRect(11, 11, 93, 106);
  c.font = 'bold 19px monospace';
  c.fillText(detail, 119, 37, 370);
  c.fillStyle = '#f5f2d9';
  c.font = 'bold 62px sans-serif';
  c.fillText(title, 116, 102, 374);
  c.translate(57, 64);
  c.rotate(
    label[0] === '>' ? Math.PI / 2 : label[0] === '<' ? -Math.PI / 2 : 0,
  );
  c.beginPath();
  c.moveTo(0, -36);
  c.lineTo(31, -4);
  c.moveTo(0, -36);
  c.lineTo(-31, -4);
  c.moveTo(0, -35);
  c.lineTo(0, 37);
  c.strokeStyle = '#081412';
  c.lineWidth = 13;
  c.stroke();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.55, 1.55, 1.55) });
}

export function roads(ctx, root) {
  const { gates, studs } = itinerary();
  const layer = new T.Group(),
    cache = new Map();
  layer.name = 'Three towns • coastal road';
  root.add(layer);
  const plane = new T.PlaneGeometry(5.6, 1.4),
    cube = new T.BoxGeometry();
  const frame = new T.InstancedMesh(
    cube,
    new T.MeshStandardMaterial({ metalness: 0.38, roughness: 0.47 }),
    512,
  );
  const light = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 512);
  const pen = new T.Object3D(),
    tint = new T.Color();
  layer.add(frame, light);
  for (const m of [frame, light]) {
    m.layers.set(ctx.layers.EXTERIOR);
    m.count = 0;
  }
  function part(mesh, x, y, z, w, h, d, color, yaw = 0, roll = 0) {
    pen.position.set(x, y, z);
    pen.rotation.set(0, yaw, roll, 'YXZ');
    pen.scale.set(w, h, d);
    pen.updateMatrix();
    mesh.setMatrixAt(mesh.count, pen.matrix);
    mesh.setColorAt(
      mesh.count++,
      tint.setHex(color).multiplyScalar(mesh === light ? 1.7 : 1),
    );
  }
  function install(g) {
    const { x, z, yaw, color, town } = g,
      cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    const box = (m, a, y, w, h, d, c, r = 0) =>
      part(m, x + a * cos, y, z - a * sin, w, h, d, c, yaw, r);
    box(frame, 0, 5.45, 5.77, 1.56, 0.28, iron);
    box(frame, 0, 6.27, 8.3, 0.17, 0.38, bronze);
    box(light, 0, 4.64, 5.56, 0.054, 0.16, color);
    for (const side of [-1, 1]) {
      const a = side * 3.95;
      box(frame, a, 3.13, 0.17, 6.26, 0.22, iron);
      box(frame, a, 0.42, 0.36, 0.84, 0.44, iron);
      box(frame, a, 1.15, 0.24, 0.62, 0.28, bronze);
      box(frame, side * 3.44, 5.47, 0.14, 1.74, 0.19, bronze, side * 0.65);
      for (const y of [0.9, 1.36, 3.7])
        box(light, a, y, 0.26, 0.082, 0.29, color);
      if (town >= 0) {
        // Salt crystals, spreading branches and the radio comb.
        for (let i = 0; i < 8; i++) {
          const h =
            town === 0
              ? 0.25 + 1.1 * Math.abs(Math.cos(i * 0.71))
              : town === 1
                ? 0.42 + i * 0.18
                : 0.3 + Math.sin(i * 1.7) ** 2 * 1.8;
          const b = side * (0.26 + 0.47 * i);
          box(
            frame,
            b,
            6.35 + h / 2,
            town === 2 ? 0.075 : 0.27,
            h,
            0.28,
            bronze,
            town === 1 ? -side * 0.42 : 0,
          );
          box(
            light,
            b + (town === 1 ? side * h * 0.19 : 0),
            6.35 + h,
            0.16,
            0.12,
            0.32,
            color,
          );
        }
      }
      const text = side === 1 ? g.out : g.back;
      const key = text + color;
      if (!cache.has(key)) cache.set(key, board(text, color));
      const face = new T.Mesh(plane, cache.get(key));
      face.layers.set(ctx.layers.EXTERIOR);
      face.position.set(x + side * 0.16 * sin, 5.45, z + side * 0.16 * cos);
      face.rotation.y = yaw + (side < 0 ? Math.PI : 0);
      layer.add(face);
    }
  }
  let lastX, lastZ;
  return {
    update(x, z) {
      if (x === lastX && z === lastZ) return;
      lastX = x;
      lastZ = z;
      layer.position.set(-36 * x, 0, -36 * z);
      const close = (g) =>
        Math.abs(g.x - 36 * x - 18) < 144 && Math.abs(g.z - 36 * z - 18) < 144;
      while (layer.children.length > 2)
        layer.children.at(-1).removeFromParent();
      frame.count = light.count = 0;
      for (const g of gates) if (close(g)) install(g);
      for (const p of studs)
        if (close(p)) {
          for (const s of [-1, 1]) {
            const dx = p.vertical ? s * 3 : 0,
              dz = p.vertical ? 0 : s * 3;
            part(
              light,
              p.x + dx,
              0.024,
              p.z + dz,
              0.105,
              0.044,
              0.74,
              p.color,
              p.vertical ? 0 : east,
            );
          }
        }
      for (const mesh of [frame, light]) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    },
    dispose() {
      layer.removeFromParent();
      for (const m of [frame, light]) {
        m.dispose();
        m.material.dispose();
      }
      for (const m of cache.values()) {
        m.map.dispose();
        m.dispose();
      }
      cube.dispose();
      plane.dispose();
    },
  };
}
