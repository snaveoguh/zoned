import { gates, point, length, quarters, coords } from './path.js';
import { paths } from '../outback/paths.js';
import { position, gate, village, join } from '../outback/viaduct.js';

// North-up in scene metres. Port and rail destinations are transfers, so
// chart the landing points rather than joining their separate coordinates.
const W = 560,
  H = 400;
const ink = '#071717',
  jade = '#8effc2',
  sand = '#ffd38b',
  rust = '#f08e66',
  paper = '#e1f2e8';
export function worldFrame(at, zoom) {
  const end = point(length),
    k = zoom ? [0, 0.39, 1.07, 3.4][zoom] : (W - 126) / (10 - end.x);
  const cx = zoom ? at.x : (10 + end.x) / 2,
    cz = zoom ? at.z : (end.z - 300) / 2;
  return { k, x: (x) => W / 2 + (x - cx) * k, z: (z) => H / 2 + (z - cz) * k };
}
export function worldChart(panel) {
  const canvas = panel.querySelector('canvas'),
    c = canvas.getContext('2d');
  canvas.width = W * 2;
  canvas.height = H * 2;
  const title = panel.querySelector('h2'),
    footer = panel.querySelector('figcaption');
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
    const { k, x: X, z: Y } = worldFrame(p.pos, zoom),
      paid = state.route.paid;
    const x = X(p.pos.x),
      y = Y(p.pos.z);
    const grid = [500, 200, 50, 20][zoom];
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
      if (zoom > 1) label('FOLD', X(pt.x), Y(pt.z) + 17, sand);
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
    mark(position(gate), 'SUN GATE', sand, -19, -33);
    mark(position(village), 'KILIMA', paper, zoom ? 17 : -19, zoom ? 28 : -18);
    mark(point(24, 26), 'SALT QUAY', sand, -16, 34);
    mark(point(join), '05', jade, -19, -38);
    gates.forEach((s, i) =>
      mark(
        point(s),
        '0' + (4 - i) + (i < paid ? '  ✓' : ''),
        i < paid ? jade : rust,
        -16,
        -36,
      ),
    );
    mark(point(length), 'LENS', paper, 22, 31);
    if (!zoom) {
      c.font = 'bold 11px monospace';
      label('TRANSFER  /  ON FOOT', 20, 26, sand, 'left');
      label('Sun Gate → Fold → rail towns', 20, 45, paper, 'left');
      label('Holloway → Salt Quay', 20, 62, paper, 'left');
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
    title.textContent = zoom ? 'Kilima  /  West crossing' : 'Kilima → The Lens';
    const ahead = paid < 4 ? 'Gate 0' + (4 - paid) : 'Lens';
    footer.textContent =
      (state.outback?.active && !state.driving?.spine
        ? 'Kilima   /   + + +   Valley'
        : ahead + '  ' + (distance ?? '—') + ' m') +
      '   ·   ' +
      paid +
      '/4 gates   ·   − + Zoom';
  };
}
