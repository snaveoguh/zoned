// Reuse the live wrist morphs for Blender's editable shape keys.
import { register } from 'node:module';
const base = new URL('../../../public/zoneone/vendor/', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`
export function resolve(id,ctx,next){return next(id==='three'?'${base}three.module.min.js':id,ctx)}`),
);
const T = await import('three');
const { drawHands } =
  await import('../../../public/zoneone/js/features/player/hands.js');
const m = new T.SkinnedMesh();
const bones = ['LWrist', 'LElbow', 'RWrist', 'RElbow'];
m.skeleton = { bones: bones.map((name) => ({ name })) };
drawHands(m);
const g = m.geometry,
  a = g.attributes;
const points = (v) =>
  Array.from({ length: v.count }, (_, i) => [v.getX(i), v.getY(i), v.getZ(i)]);
console.log(
  JSON.stringify([
    points(a.position),
    Array.from(g.index.array),
    points(a.color).map((p) => new T.Color(...p).getHexString()),
    points(a.skinIndex).map((p) => bones[p[0]]),
    g.morphAttributes.position.map(points),
  ]),
);
