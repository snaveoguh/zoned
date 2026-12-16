import { gates, point, length, quarters, coords } from './path.js';
import { paths } from '../outback/paths.js';
import { position, gate, village, join } from '../outback/viaduct.js';

import { east, extent, fork } from '../outback/east.js';
import { portPoint, radius } from '../port/path.js';
import { stops as towns } from '../towns/stops.js';
import { size } from '../wilds/plan.js';
import { position as foldPosition, foldOrigin as origin } from './atlas.js';

// East road meets the street at the north edge of parcel (0,-2).
const entry = east(extent);

const parcelPoint = (x, z) => ({
  x: origin.x + x * size,
  z: origin.z + z * size,
});
export function worldPosition(state, pos) {
  if (!state.wilds?.inside || state.driving?.network) return pos;
  const local = foldPosition(state.wilds, pos);
  return { x: origin.x + local.x, z: origin.z + local.z };
}
const W = 560,
  H = 400;
const ink = '#071717',
  jade = '#8effc2',
  sand = '#ffd38b',
  rust = '#f08e66',
  paper = '#e1f2e8';
export function worldFrame(at, zoom) {
  const west = Math.min(-3050, at.x),
    eastEdge = Math.max(3000, at.x);
  const north = Math.min(-720, at.z),
    south = Math.max(2650, at.z);
  const k = zoom
    ? [0, 0.25, 1.07, 3.4][zoom]
    : Math.min((W - 110) / (eastEdge - west), (H - 96) / (south - north));
  const cx = zoom ? at.x : (west + eastEdge) / 2,
    cz = zoom ? at.z : (north + south) / 2;
  return { k, x: (x) => W / 2 + (x - cx) * k, z: (z) => H / 2 + (z - cz) * k };
}
export function worldChart(panel) {
  const canvas = panel.querySelector('canvas'),
    c = canvas.getContext('2d');
  canvas.width = W * 2;
  canvas.height = H * 2;
  const title = panel.querySelector('h2'),
    footer = panel.querySelector('figcaption');
  const branch = [];
  for (let s = 0; s < extent; s += 4) branch.push(east(s));
  branch.push(entry);
  const link = [];
  for (let s = village; s < join; s += 3) link.push(position(s));
  link.push(point(join));
  const trails = [0, 2].map((i) =>
    Array.from({ length: 263 }, (_, n) => ({ x: paths(n)[i], z: -n })),
  );
  let prev = -1,
    level = -1;
  return ({ state, player: p, time }, zoom) => {
    if (time >= prev && time - prev < 0.06 && zoom === level) return;
    prev = time;
    level = zoom;
    const at = worldPosition(state, p.pos),
      { k, x: X, z: Y } = worldFrame(at, zoom),
      paid = state.route.paid;
    const x = X(at.x),
      y = Y(at.z);
    const grid = zoom
      ? [0, 200, 50, 20][zoom]
      : 500 * Math.max(1, Math.ceil(30 / (500 * k)));
    const path = (pts, col, width) => {
      c.beginPath();
      for (const v of pts) c.lineTo(X(v.x), Y(v.z));
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    };
    const label = (name, u, v, col = paper, align = 'center') => {
      c.textAlign = align;
      c.fillStyle = col;
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.strokeText(name, u, v);
      c.fillText(name, u, v);
    };
    const dot = (u, v, r, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(u, v, r, 0, 2 * Math.PI);
      c.fill();
    };
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = ink;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#112e2b';
    for (let u = X(0) % (grid * k); u < W; u += grid * k)
      c.fillRect(u, 0, 1, H);
    for (let v = Y(0) % (grid * k); v < H; v += grid * k)
      c.fillRect(0, v, W, 1);
    // The city is arranged around the Lens. Rings use the real checkpoint radii.
    const centre = point(length + 160);
    for (const s of gates) {
      c.beginPath();
      c.arc(X(centre.x), Y(centre.z), (length + 160 - s) * k, 0, Math.PI * 2);
      c.lineWidth = 1;
      c.strokeStyle = '#244240';
      c.stroke();
    }
    c.fillStyle = '#173d30';
    c.fillRect(X(-69), Y(-263), 148 * k, 298 * k);
    for (const trail of trails) path(trail, '#537568', 1.7);
    for (const hut of state.outback?.huts || []) {
      c.fillStyle = '#7d8972';
      c.fillRect(
        X(hut.x - hut.w / 2),
        Y(hut.z - hut.d / 2),
        hut.w * k,
        hut.d * k,
      );
    }
    const forward = point(1).sub(point(0));
    c.save();
    c.translate(X(point(0).x), Y(point(0).z));
    c.rotate(Math.atan2(forward.z, forward.x));
    c.scale(k, k);
    for (const q of quarters) {
      for (const a of [26, 48])
        for (const b of [-26, -12, 4, 16]) {
          c.fillStyle = '#37615a';
          c.fillRect(q + a, b, 18, b === -26 || b === 16 ? 10 : 8);
        }
    }
    c.restore();
    // Draw selected through streets at world scale, every lane on approach.
    const stride = zoom ? 1 : Math.max(4, Math.ceil(9 / (size * k)));
    const maxX = Math.max(48, Math.ceil((at.x - origin.x) / size) + 32);
    const maxZ = Math.max(70, Math.ceil((at.z - origin.z) / size) + 24);
    const minZ = zoom
      ? Math.min(-8, Math.floor((at.z - origin.z) / size) - 24)
      : -8;
    const minX = Math.max(0, Math.floor((at.x - origin.x - W / 2 / k) / size));
    const firstZ = Math.max(
      minZ,
      Math.floor((at.z - origin.z - H / 2 / k) / size),
    );
    for (let i = zoom ? minX : 0; i <= maxX; i += stride)
      path(
        [parcelPoint(i, minZ), parcelPoint(i, maxZ)],
        '#20413b',
        zoom ? 1.6 : 1,
      );
    for (let j = zoom ? firstZ : -8; j <= maxZ; j += stride)
      path(
        [parcelPoint(0, j), parcelPoint(maxX, j)],
        '#20413b',
        zoom ? 1.6 : 1,
      );
    const amber = Math.max(2, 5 * k);
    const quay = portPoint(0, radius);
    c.beginPath();
    c.arc(X(quay.x), Y(quay.z), radius * k, 0, 2 * Math.PI);
    c.strokeStyle = sand;
    c.lineWidth = amber;
    c.stroke();
    path([portPoint(0), parcelPoint(17, 13)], sand, amber);
    path(branch, sand, amber);
    path([entry, parcelPoint(17, -2), parcelPoint(17, 62)], sand, amber);
    path([entry, parcelPoint(0, 13)], sand, amber);
    for (const t of towns)
      path([parcelPoint(17, t.z), parcelPoint(t.x + 1, t.z)], sand, amber);
    const stops = [join, ...gates, length];
    path([point(0), point(join)], '#689084', Math.max(2, 6 * k));
    path(link, jade, Math.max(3, k * 5));
    for (let i = 1; i < stops.length; i++)
      path(
        [point(stops[i - 1]), point(stops[i])],
        i <= paid + 1 ? jade : '#8fa4a1',
        Math.max(3, 6 * k),
      );
    c.font = 'bold 11px monospace';
    for (const q of quarters) {
      const pt = point(q + 24, -28);
      dot(X(pt.x), Y(pt.z), zoom ? 3 : 1.35, sand);
      if (zoom > 1) label('DISTRICT', X(pt.x), Y(pt.z) + 17, sand);
    }
    const mark = (pt, name, col, dx, dy) => {
      const u = X(pt.x),
        v = Y(pt.z);
      if (u < 0 || u > W || v < 0 || v > H) return;
      c.strokeStyle = col;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(u, v);
      c.lineTo(u + dx, v + dy);
      c.stroke();
      dot(u, v, 5, ink);
      dot(u, v, 3.4, col);
      label(
        name,
        u + dx + Math.sign(dx) * 5,
        v + dy + 4,
        col,
        dx > 0 ? 'left' : 'right',
      );
    };
    mark(position(gate), 'SUN GATE', paper, -24, -48);
    mark(position(fork), 'FORK', sand, 19, -30);
    mark(position(village), 'KILIMA', paper, -32, zoom ? 30 : 66);
    mark(portPoint((Math.PI * radius) / 2), 'SALT QUAY', sand, -14, 29);
    mark(entry, 'THE FOLD', sand, 12, -55);
    mark(parcelPoint(12.5, -2), 'NIGHT SWIM', sand, 13, -20);
    for (const t of towns)
      mark(
        parcelPoint(t.x + 0.5, t.z + 0.5),
        t.name.toUpperCase(),
        paper,
        -9,
        23,
      );
    mark(point(join), '05', jade, 12, 22);
    gates.forEach((s, i) =>
      mark(
        point(s),
        '0' + (4 - i) + (i < paid ? '  ✓' : ''),
        i < paid ? jade : rust,
        -9,
        -32,
      ),
    );
    mark(point(length), 'LENS', paper, 14, 27);
    if (!zoom) {
      label('WEST CROSSING', 20, 26, jade, 'left');
      label('EAST ROAD', 20, 44, sand, 'left');
    }
    dot(x, y, 14, '#041914cc');
    dot(x, y, 10, '#6bffb84d');
    c.save();
    c.translate(x, y);
    c.rotate(-p.yaw);
    c.beginPath();
    c.moveTo(0, -11);
    c.lineTo(8, 8);
    c.lineTo(0, 5);
    c.lineTo(-8, 8);
    c.closePath();
    c.fillStyle = '#fff';
    c.fill();
    c.restore();
    c.fillStyle = paper;
    c.fillRect(16, H - 14, k * grid, 2);
    label(grid + ' m', 16, H - 21, paper, 'left');
    label('↑ N', W - 18, 23, paper, 'right');
    const s = state.driving?.spine
      ? state.driving.s
      : state.outback?.active
        ? village
        : coords(p.pos).s;
    const next = gates[paid] ?? length;
    const distance = Number.isFinite(s)
      ? Math.max(0, Math.round(next - s))
      : null;
    const inEast =
      state.driving?.network || state.wilds?.inside || state.port?.inside;
    title.textContent = zoom
      ? inEast
        ? 'East road  /  The Fold'
        : 'Kilima  /  West crossing'
      : 'Kilima  /  The Lens  /  The Fold';
    const ahead = paid < 4 ? 'Gate 0' + (4 - paid) : 'Lens';
    footer.textContent =
      (inEast
        ? 'E ' + Math.round(at.x) + '   S ' + Math.round(at.z)
        : state.outback?.active && !state.driving?.spine
          ? 'Kilima   /   + + +   Valley'
          : ahead + '  ' + (distance ?? '—') + ' m') +
      '   ·   ' +
      paid +
      '/4 gates   ·   − + Zoom';
  };
}
