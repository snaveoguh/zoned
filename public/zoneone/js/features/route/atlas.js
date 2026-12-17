import { size, parcel } from '../wilds/plan.js';
import { names, bays } from '../night/shops.js';
import { stops } from '../towns/stops.js';
import { portPoint, radius } from '../port/path.js';
import { quarters, gates } from './path.js';

import { east, extent } from '../outback/east.js';
const entry = east(extent);
export const foldOrigin = { x: Math.round(entry.x), z: entry.z + 2 * size };
// Legacy parcel index for callers of the standalone Fold atlas.
function overview(c, at, yaw, paid, text, dot) {
  const west = Math.min(-150, at.x),
    east = Math.max(1500, at.x);
  const north = Math.min(-quarters.length * size * 3, at.z),
    south = Math.max(2300, at.z);
  const unit = Math.min((W - 220) / (east - west), (H - 62) / (south - north));
  const X = (x) => W / 2 + (x - (west + east) / 2) * unit;
  const Y = (z) => H / 2 + (z - (north + south) / 2) * unit;
  const step = 500 * unit;
  c.strokeStyle = '#203e32';
  c.lineWidth = 1;
  c.beginPath();
  for (let x = X(0) % step; x < W; x += step) {
    c.moveTo(x, 0);
    c.lineTo(x, H);
  }
  for (let y = Y(0) % step; y < H; y += step) {
    c.moveTo(0, y);
    c.lineTo(W, y);
  }
  c.stroke();
  let last;
  for (const [x, z, label] of locations) {
    const a = X(x),
      b = Y(z);
    if (x === 0 && z < 0) {
      const color = 5 - Number(label.slice(-1)) > paid ? '#c67f6b' : jade;
      dot(a, b, 2.5, color);
      if (last !== label) text(label, a - 15, b + 3, color, 'right');
      last = label;
    } else {
      dot(a, b, 4, gold);
      text(label, a + (x ? 11 : -15), b + 4, gold, x ? 'left' : 'right');
    }
  }
  text('500 m', 16, H - 22, chalk, 'left');
  c.fillStyle = chalk;
  c.fillRect(16, H - 15, step, 2);
  text('↑ N', W - 18, 24, chalk, 'right');
  dot(X(at.x), Y(at.z), 9, '#69ffc144');
  dot(X(at.x), Y(at.z), 3.8, '#ffffff');
  c.save();
  c.translate(X(at.x), Y(at.z));
  c.rotate(-yaw);
  c.fillStyle = jade;
  c.beginPath();
  c.moveTo(0, -16);
  c.lineTo(4, -7);
  c.lineTo(-4, -7);
  c.fill();
  c.restore();
}
// Fold coordinates in metres survive the floating origin and tile recycling.
export function position(w, pos) {
  return { x: w.x * size + pos.x - w.base.x, z: w.z * size + pos.z - w.base.z };
}
const gold = '#ffc073',
  jade = '#94f6cf',
  chalk = '#e2eddd',
  black = '#081815';
const nx = 11 * size,
  nz = -2 * size;
const W = 560,
  H = 400;
const locations = [
  [nx + 54, nz - 18, 'NIGHT SWIM'],
  [0, 0, 'SALT QUAY'],
  ...stops.map((s) => [
    s.x * size + 18,
    s.z * size + 30,
    s.name.toUpperCase() + '  /  TRAIN',
  ]),
  ...quarters.map((q, i) => [
    0,
    -(i + 1) * 3 * size,
    'ZONE 0' + (5 - gates.filter((g) => q + 24 > g).length),
  ]),
];

export function atlas(panel) {
  const canvas = panel.querySelector('canvas'),
    c = canvas.getContext('2d');
  canvas.width = 2 * W;
  canvas.height = 2 * H;
  const title = panel.querySelector('h2'),
    caption = panel.querySelector('figcaption');
  let last = -1,
    level = -1,
    cache = new Map();
  const dot = (x, y, r, t) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = t;
    c.fill();
  };
  function text(str, x, y, color = chalk, align = 'center') {
    c.textAlign = align;
    c.lineWidth = 4;
    c.strokeStyle = black;
    c.strokeText(str, x, y);
    c.fillStyle = color;
    c.fillText(str, x, y);
  }
  return ({ state, player: p, time }, zoom) => {
    if (time >= last && time - last < 0.066 && zoom === level) return;
    last = time;
    level = zoom;
    const connected = state.driving?.network === 'fold';
    const fold = connected || (!state.driving?.network && state.wilds?.inside);
    const at = connected
      ? { x: p.pos.x - foldOrigin.x, z: p.pos.z - foldOrigin.z }
      : fold
        ? position(state.wilds, p.pos)
        : p.pos;
    const w = connected
      ? {
          x: Math.floor(at.x / size),
          z: Math.floor(at.z / size),
          name: 'The Fold',
        }
      : state.wilds;
    const scale = (fold ? [0.78, 2.2, 4.8, 8] : [0.48, 2.2, 4.8, 8])[
      Math.max(0, zoom)
    ];
    const X = (x) => W / 2 + (x - at.x) * scale,
      Y = (z) => H / 2 + (z - at.z) * scale;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.fillStyle = black;
    c.fillRect(0, 0, W, H);
    c.font = 'bold 12px monospace';
    c.lineJoin = 'round';
    let note = '';
    if (fold && zoom < 0) {
      overview(c, at, p.yaw, state.route.paid, text, dot);
      title.textContent = 'The Fold  /  Rail & district gates';
      caption.textContent =
        'White · You    /    Rust · Sealed    /    +  Street map';
      return;
    }
    if (fold) {
      if (cache.size > 1500) cache.clear();
      const dx = Math.ceil(W / (2 * scale * size)),
        dz = Math.ceil(H / (2 * scale * size));
      for (
        let i = connected ? Math.max(0, w.x - dx) : w.x - dx;
        i <= w.x + dx;
        i++
      )
        for (let j = w.z - dz; j <= w.z + dz; j++) {
          const id = i + ',' + j;
          if (!cache.has(id)) cache.set(id, parcel(i, j));
          const b = cache.get(id),
            x = X(i * size),
            z = Y(j * size);
          c.fillStyle = b.forest || b.village ? '#164333' : '#20332e';
          c.fillRect(x + 4 * scale, z + 4 * scale, 28 * scale, 28 * scale);
          for (const a of b.plots) {
            const x0 = x + (a.x - a.w / 2) * scale,
              z0 = z + (a.z - a.d / 2) * scale;
            c.fillStyle = [
              '#466663',
              '#806858',
              '#5c7858',
              '#815d4f',
              '#596667',
            ][b.kind];
            c.fillRect(x0, z0, a.w * scale, a.d * scale);
            if (zoom > 0) {
              c.fillStyle = '#ffffff28';
              c.fillRect(x0, z0, a.w * scale, 1);
              for (const sign of [-1, 1])
                dot(
                  x + a.x * scale,
                  z + (a.z + (sign * a.d) / 2) * scale,
                  1.65,
                  chalk,
                );
            }
          }
          if (b.village) {
            dot(x + 18 * scale, z + 18 * scale, 7 * scale, '#418254');
            if (zoom > 0) text('CANOPY', x + 18 * scale, z + 18 * scale + 4);
          }
        }
      if (connected) {
        c.fillStyle = '#375a51';
        c.fillRect(X(-180), Y(13 * size - 5), 180 * scale, 10 * scale);
        c.fillRect(X(-160), Y(nz - 4), 160 * scale, 8 * scale);
      }
      const sx = X(nx),
        sy = Y(nz);
      c.beginPath();
      c.roundRect(
        sx - 32 * scale,
        sy - 36 * scale,
        172 * scale,
        36 * scale,
        8 * scale,
      );
      c.strokeStyle = '#edbe7035';
      c.lineWidth = 6 * scale;
      c.stroke();
      c.strokeStyle = gold;
      c.lineWidth = 1.5;
      c.setLineDash([6, 4]);
      c.stroke();
      c.setLineDash([]);
      let closest = Infinity,
        shop;
      bays.forEach(({ x, side, start, end }, i) => {
        c.fillStyle = '#4c7666';
        c.fillRect(
          sx + start * scale,
          sy + 5.78 * side * scale,
          (end - start) * scale - 1,
          side * scale * 5,
        );
        dot(
          sx + x * scale,
          sy + 5.78 * side * scale,
          zoom === 0 ? 1 : 2.3,
          jade,
        );
        const d = Math.hypot(nx + x - at.x, nz + side * 5.78 - at.z);
        if (d < closest) {
          closest = d;
          shop = i;
        }
      });
      if (closest < 16) {
        note = names[shop] + ' entrance  ·  ' + Math.round(closest) + ' m';
        if (zoom > 1) {
          const b = bays[shop];
          text(
            names[shop],
            sx + b.x * scale,
            sy + 14 * b.side * scale + 4,
            jade,
          );
        }
      }
      const ride = state.quayRide;
      for (const v of ride?.fleet || []) {
        if (v === ride.driver) continue;
        c.save();
        c.translate(sx + v.x * scale, sy + v.z * scale);
        c.rotate(-v.yaw);
        c.fillStyle = v.auto ? gold : chalk;
        c.fillRect(-scale, -2.2 * scale, 2 * scale, 4.4 * scale);
        c.restore();
      }
      for (const [x, z, label] of locations) {
        if (connected && x === 0 && z < 0) continue;
        const a = X(x),
          b = Y(connected && label === 'SALT QUAY' ? 13 * size : z);
        if (a < 0 || a > W || b < 0 || b > H) continue;
        if (
          x === 0 &&
          z < 0 &&
          gates.filter((g) => quarters[-z / (3 * size) - 1] + 24 > g).length >
            state.route.paid
        ) {
          dot(a, b, 4, '#cd7860');
          text(label + '   SEALED', a + 10, b + 4, '#e39e8c', 'left');
        } else if (label === 'NIGHT SWIM') text(label, a, b + 4, gold);
        else {
          dot(a, b, 5, jade);
          text(label, a + 10, b + 4, jade, 'left');
        }
      }
      // The quay gate always remains locatable, including on distant rail landings.
      const dzQuay = at.z - (connected ? 13 * size : 0);
      if (Math.abs(at.x * scale) > W / 2 || Math.abs(dzQuay * scale) > H / 2) {
        const k = Math.max(
          Math.abs(at.x) / (W / 2 - 78),
          Math.abs(dzQuay) / (H / 2 - 44),
        );
        const a = W / 2 - at.x / k,
          b = H / 2 - dzQuay / k;
        dot(a, b, 3, jade);
        text(
          'QUAY ' + Math.round(Math.hypot(at.x, dzQuay)) + ' m',
          a,
          b + 17,
          jade,
        );
      }
      title.textContent =
        (closest < 16 ? 'Night Swim' : w.name) + '  /  ' + w.x + ' · ' + w.z;
    } else {
      const centre = portPoint(0, radius);
      c.beginPath();
      c.arc(X(centre.x), Y(centre.z), radius * scale, 0, Math.PI * 2);
      c.strokeStyle = '#375a51';
      c.lineWidth = 18 * scale;
      c.stroke();
      const bridge = portPoint(0);
      c.fillStyle = '#375a51';
      c.fillRect(
        X(bridge.x),
        Y(bridge.z - 5),
        (foldOrigin.x - bridge.x) * scale,
        10 * scale,
      );
      text('THE FOLD →', X(foldOrigin.x - 32), Y(bridge.z) - 10, gold);
      for (const [s, d, label] of [
        [0, 0, 'HOLLOWAY'],
        [14, -8.7, 'RAIL'],
        [32, 5, 'NIGHT SWIM'],
        [60, -8, 'FERRY'],
      ]) {
        const q = portPoint(s, d),
          x = X(q.x),
          y = Y(q.z);
        dot(x, y, 4, gold);
        if (zoom > 0 || s === 0 || s === 60)
          text(
            label,
            x + (d < 0 ? 10 : -10),
            y + 3,
            gold,
            d < 0 ? 'left' : 'right',
          );
      }
      title.textContent = 'Salt Quay';
      note = 'East bridge to The Fold · North to Night Swim';
    }
    // Player faces -Z at yaw zero.
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate(-p.yaw);
    dot(0, 0, 14, '#001510bb');
    c.beginPath();
    c.moveTo(0, -12);
    c.lineTo(8, 8);
    c.lineTo(0, 5);
    c.lineTo(-8, 8);
    c.closePath();
    c.fillStyle = jade;
    c.fill();
    c.restore();
    const bar = [100, 40, 20, 10][Math.max(0, zoom)];
    c.fillStyle = chalk;
    c.fillRect(15, H - 15, bar * scale, 2);
    text(bar + ' m', 15, H - 22, chalk, 'left');
    text('↑ N', W - 18, 24, chalk, 'right');
    caption.textContent =
      (note || 'Green doors · Amber loop · White cars') + '    /    −  +  Zoom';
  };
}
