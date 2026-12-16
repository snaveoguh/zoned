import { broadcasts } from './broadcast.js';
import * as T from 'three';
import { parcel, size } from './plan.js';
import { buildingAt } from '../catalog/buildings.js';

// Two entrances per plot, two plots per cell, nine nearby cells.
const capacity = 36;
const light = [
  new T.Color(2.7, 0.12, 0.46),
  new T.Color(3, 1.15, 0.17),
  new T.Color(0.14, 1.8, 2.4),
  new T.Color(1.1, 0.45, 3),
  new T.Color(0.24, 2.3, 0.93),
];

export function doors(ctx, root) {
  const screens =
    typeof document !== 'undefined' ? broadcasts(ctx, root) : null;
  const frame = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    capacity * 32,
  );
  const stamp = new T.Object3D();
  const faces = [];
  const canvas =
    typeof document === 'undefined' ? null : document.createElement('canvas');
  if (canvas) {
    canvas.width = 1024;
    canvas.height = 864;
  }
  const pen = canvas?.getContext('2d');
  const atlas = canvas ? new T.CanvasTexture(canvas) : null;
  if (atlas) atlas.colorSpace = T.SRGBColorSpace;
  const signs = new T.InstancedMesh(
    new T.PlaneGeometry(1.48, 0.39),
    new T.MeshBasicMaterial({ map: atlas }),
    capacity,
  );
  signs.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      vMapUv = (uv + vec2(float(gl_InstanceID % 4), 8. - floor(float(gl_InstanceID) / 4.))) / vec2(4., 9.);`,
    );
  };
  const batches = [frame, signs];
  for (const mesh of batches) {
    mesh.count = 0;
    mesh.layers.set(ctx.layers.EXTERIOR);
    mesh.frustumCulled = false;
    root.add(mesh);
  }

  function install(door) {
    faces.push(door);
    const { x, z, side, spec, address } = door;
    const ink = light[spec.shop];
    if (door.tall) screens?.add(door, ink);
    function part(u, y, offset, w, h, d, color, roll = 0) {
      stamp.position.set(x + u * side, y, z + offset * side);
      stamp.rotation.set(0, side < 0 ? Math.PI : 0, roll);
      stamp.scale.set(w, h, d);
      stamp.updateMatrix();
      frame.setMatrixAt(frame.count, stamp.matrix);
      frame.setColorAt(frame.count++, color);
    }
    const iron = new T.Color(0x1a222e);
    const alloy = new T.Color(0x506173);
    const seal = new T.Color(0x070d14);
    part(0, 1.19, 0.16, 1.82, 2.38, 0.32, seal);
    part(0, 0.04, 0.42, 1.88, 0.08, 0.5, alloy);
    part(0, 0.085, 0.6, 1.6, 0.012, 0.048, ink);
    for (const s of [-1, 1]) {
      part(s * 0.36, 1, 0.34, 0.694, 1.86, 0.04, iron);
      part(s * 0.36, 1.4, 0.372, 0.54, 0.76, 0.025, seal);
      part(s * 0.36, 1.71, 0.39, 0.51, 0.02, 0.02, ink);
      part(s * 0.36, 1.36, 0.39, 0.5, 0.034, 0.02, alloy, 0.43);
      part(s * 0.36, 1.28, 0.39, 0.5, 0.012, 0.02, alloy, 0.43);
      part(s * 0.8, 1, 0.33, 0.12, 1.93, 0.16, alloy);
      part(s * 0.76, 1, 0.422, 0.038, 1.88, 0.035, ink);
      part(s * 0.1, 0.91, 0.39, 0.027, 0.44, 0.067, alloy);
      for (let k = 0; k < 3; k++)
        part(s * 0.36, 0.23 + k * 0.068, 0.37, 0.48, 0.033, 0.018, seal);
    }
    part(0.79, 1.1, 0.455, 0.21, 0.31, 0.1, seal);
    part(0.79, 1.16, 0.51, 0.14, 0.09, 0.02, ink);
    part(0, 2.345, 0.38, 1.72, 0.037, 0.17, ink);
    if (pen) {
      const u = (signs.count % 4) * 256,
        v = Math.floor(signs.count / 4) * 96;
      pen.fillStyle = '#0d1720';
      pen.fillRect(u, v, 256, 96);
      pen.textAlign = 'center';
      pen.fillStyle = '#fff6de';
      pen.font = '900 42px sans-serif';
      pen.fillText(spec.trade.toUpperCase(), u + 128, v + 47, 239);
      pen.font = 'bold 28px monospace';
      pen.fillStyle = '#adced7';
      pen.fillText(address, u + 128, v + 81, 235);
    }
    stamp.position.set(x, 2.13, z + side * 0.37);
    stamp.scale.setScalar(1);
    stamp.updateMatrix();
    signs.setMatrixAt(signs.count++, stamp.matrix);
  }

  let lastX, lastZ, coastal;
  function update(cx, cz, connected = false) {
    if (cx === lastX && cz === lastZ && connected === coastal) return;
    coastal = connected;
    lastX = cx;
    lastZ = cz;
    screens?.reset();
    frame.count = signs.count = faces.length = 0;
    for (let i = connected ? Math.max(0, cx - 1) : cx - 1; i <= cx + 1; i++)
      for (let j = cz - 1; j <= cz + 1; j++) {
        const { kind, plots } = parcel(i, j);
        plots.forEach((plot, index) => {
          const key = [i, j, index].join(',');
          const spec = buildingAt(i, j, index, kind);
          const address =
            Math.abs(i) +
            (i < 0 ? 'W' : 'E') +
            ' ' +
            Math.abs(j) +
            (j < 0 ? 'N' : 'S') +
            ' / ' +
            (index ? 'B' : 'A');
          for (const side of [-1, 1])
            install({
              key,
              spec,
              side,
              tall: plot.h > 8 && (spec.id + index + side + 1) % 5 !== 4,
              address,
              x: plot.x + (i - cx) * size,
              z: plot.z + (j - cz) * size + (side * plot.d) / 2,
            });
        });
      }
    for (const mesh of batches) mesh.instanceMatrix.needsUpdate = true;
    if (frame.instanceColor) frame.instanceColor.needsUpdate = true;
    if (atlas) atlas.needsUpdate = true;
  }

  function near() {
    const p = ctx.player;
    const base = root.position;
    if (p.vehicle || p.bicycle || p.skate || Math.abs(p.pos.y - base.y) > 0.45)
      return null;
    let closest = null,
      best = Infinity;
    for (const door of faces) {
      const dx = p.pos.x - base.x - door.x;
      const out = (p.pos.z - base.z - door.z) * door.side;
      if (Math.abs(dx) > 1.06 || out < 0.05 || out > 1.75) continue;
      const score = dx * dx + out * out;
      if (score < best) {
        closest = door;
        best = score;
      }
    }
    return closest;
  }

  function dispose() {
    for (const mesh of batches) {
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    screens?.dispose();
    atlas?.dispose();
    faces.length = 0;
  }
  return { update, near, dispose };
}
