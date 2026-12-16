import * as T from 'three';
import { solveLeg } from '../player/gait.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function deck(ctx) {
  const shapes = [];
  function piece(g, c, x, y, z) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    const color = new T.Color(c);
    const rgb = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3));
    shapes.push(geo.translate(x, y, z));
  }
  const plank = new T.BoxGeometry(0.224, 0.018, 0.86, 8, 1, 32);
  const pos = plank.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = Math.abs(pos.getZ(i)),
      x = pos.getX(i);
    pos.setX(i, x * (1 - 0.51 * Math.max(0, (a - 0.34) / 0.09) ** 3));
    pos.setY(
      i,
      pos.getY(i) +
        0.007 * (x / 0.112) ** 2 +
        0.053 * Math.max(0, (a - 0.27) / 0.16) ** 1.6,
    );
  }
  plank.computeVertexNormals();
  piece(plank, 0x25262a, 0, 0, 0);
  for (const d of [-1, 1]) {
    piece(new T.BoxGeometry(0.212, 0.022, 0.035), 0xe65b29, 0, 0, d * 0.255);
    piece(
      new T.BoxGeometry(0.194, 0.023, 0.028),
      0x818b89,
      0,
      -0.033,
      d * 0.255,
    );
    for (const k of [-1, 1])
      piece(
        new T.CylinderGeometry(0.034, 0.034, 0.033, 14).rotateZ(Math.PI / 2),
        0xdbc399,
        k * 0.091,
        -0.046,
        d * 0.255,
      );
    for (let i = 1; i <= 3; i++)
      piece(
        new T.BoxGeometry(0.088, 0.004, 0.013).rotateY(d * 0.55),
        0xe65b29,
        d * 0.04,
        -0.01,
        i * 0.049 - 0.11,
      );
  }
  const geo = mergeGeometries(shapes);
  for (const g of shapes) g.dispose();
  const material = ctx.patchMaterial(
    new T.MeshStandardMaterial({ roughness: 0.63, vertexColors: true }),
    { boxProj: false },
  );
  const board = new T.Mesh(geo, material);
  board.name = 'Undertow';
  board.receiveShadow = board.castShadow = true;
  board.layers.set(ctx.layers.DYNAMIC);
  ctx.scene.add(board);
  return board;
}

export function rider(p, s, parts, model) {
  const crouch = 0.17 * s.crouch + 0.11 * s.impact;
  const drop = 0.724 - crouch - 0.1 * s.tuck;
  const bank = 0.19 * s.lean;
  model.position.copy(p.pos);
  model.rotation.set(s.pitch, p.yaw + Math.PI, 0, 'YXZ');
  parts.Pelvis.position.set(bank * 0.31, drop + 0.17, -0.038);
  parts.Pelvis.rotation.set(0, 1.24, 0);
  parts.Spine.rotation.set(0.21 + crouch, -0.49, -0.16 * s.lean);
  parts.Skull.rotation.set(-0.14 - crouch, -0.74, -0.11 * s.lean);
  for (const side of ['L', 'R']) {
    const d = side === 'L' ? -1 : 1;
    const push = d > 0 ? s.push : 0;
    const leg = solveLeg(drop + 0.081 * push, 0.123 * d, 0.04 - 0.23 * push);
    parts[side + 'Hip'].rotation.set(leg.hip, 0, leg.roll, 'ZXY');
    parts[side + 'Knee'].rotation.set(leg.knee, 0, 0);
    parts[side + 'Ankle'].rotation.set(
      -leg.hip - leg.knee,
      d * 0.23,
      -leg.roll,
      'XZY',
    );
    parts[side + 'Shoulder'].rotation.set(
      0.21 - 0.27 * d * s.push,
      0,
      d * (0.4 + 0.38 * Math.abs(s.lean) + 0.79 * s.tuck),
    );
    parts[side + 'Elbow'].rotation.set(-0.44 - 0.26 * s.tuck, 0, 0);
    parts[side + 'Wrist'].rotation.set(0, 0, 0);
  }
}
