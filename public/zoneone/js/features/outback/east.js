import * as T from 'three';
import { gate, position, buildSpan } from './viaduct.js';

export const fork = gate + 50;
const start = position(fork);
const exit = new T.Vector3(210, 0, -380);
const turn = new T.CubicBezierCurve3(
  start.clone().setY(0),
  start
    .clone()
    .setY(0)
    .add(
      new T.Vector3(Math.sin(start.yaw), 0, Math.cos(start.yaw)).multiplyScalar(
        98,
      ),
    ),
  new T.Vector3(80, 0, -412),
  exit,
);
const descent = new T.CubicBezierCurve3(
  exit,
  new T.Vector3(470, 0, -316),
  new T.Vector3(675, 0, 110),
  new T.Vector3(1020, 0, 110),
);
turn.arcLengthDivisions = descent.arcLengthDivisions = 1000;
const bendEnd = turn.getLength();
const straight = bendEnd + descent.getLength();
export const extent = straight + 160;

export function east(s, x = 0) {
  if (s <= 0) return position(fork + s, x);
  const p = new T.Vector3(1020 + s - straight, 3, 110);
  let yaw = Math.PI / 2;
  if (s < straight) {
    const first = s < bendEnd;
    const curve = first ? turn : descent;
    const t = curve.getUtoTmapping(
      (first ? s : s - bendEnd) / curve.getLength(),
    );
    curve.getPoint(t, p);
    const f = curve.getTangent(t);
    yaw = Math.atan2(f.x, f.z);
    // Keep a common deck through the split before easing down to the coast.
    p.y = T.MathUtils.lerp(
      position(fork + Math.min(s, 62)).y,
      3,
      T.MathUtils.smoothstep(s, 62, straight),
    );
  }
  p.x += Math.cos(yaw) * x;
  p.z -= Math.sin(yaw) * x;
  p.yaw = yaw;
  return p;
}

function signs(group) {
  function board(sample, s, heading, left, right, west) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const g = canvas.getContext('2d');
    g.fillStyle = '#0a2826';
    g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = '#9cbda7';
    g.lineWidth = 5;
    g.strokeRect(6, 6, 1012, 180);
    g.fillStyle = '#ffc86f';
    g.fillRect(506, 8, 12, 176);
    g.textAlign = 'center';
    g.font = 'bold 32px sans-serif';
    g.fillText(west || '01    /    LENS', 256, 59);
    g.fillText('05    /    NIGHT SWIM', 768, 59);
    g.fillStyle = '#eeffe4';
    g.font = 'bold 67px sans-serif';
    g.fillText(left, 256, 142, 446);
    g.fillText(right, 768, 142, 446);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(8.8, 1.65),
      new T.MeshBasicMaterial({ map, color: new T.Color(1.75, 1.75, 1.75) }),
    );
    const p = sample(s);
    sign.position.copy(p);
    sign.position.y += 6.25;
    sign.rotation.y = p.yaw + heading;
    group.add(sign);
  }
  board(position, gate + 23.75, Math.PI, '↖  ZONE 1', 'THE FOLD  ↗');
  board(
    east,
    71.75,
    Math.PI,
    '↑  SALT QUAY',
    'THE FOLD  ↑',
    '05    /    COAST',
  );
}

export function eastRoad(ctx) {
  return buildSpan(ctx, 0, extent, east, { fork, signs });
}
