import * as T from 'three';
import { halls } from './economy.js';

// Local +Z leads from the bridge through a narrow air lock to the stockroom.
export function stockroom(group, index, plate, bulb, wall, trim, ctx) {
  const cold = [-0.32, 1.85, 2.36],
    amber = [-2.6, 0.82, 0.19],
    ivory = [-2.35, 1.86, 1.24];
  const light = [cold, amber, [-1.65, 0.36, 1.1], [-0.56, 2.2, 0.93], ivory][
    index
  ];
  const steel = 0x576066,
    black = 0x141c21,
    white = 0xb2ada0,
    brass = 0xb78851;
  const skin = index < 2 ? 0x635d51 : index === 4 ? 0xcbbd9f : 0x344550;
  plate(0, -0.22, 4.64, 16, 0.44, 9.36, wall);
  plate(0, -31, 7, 11, 61.6, 3.6, wall);
  plate(0, 2.06, 9, 9, 4.18, 0.34, wall);
  plate(0, 4.2, 4.45, 16, 0.32, 9.6, skin);
  plate(0, 6.8, 5.25, 15, 5, 7.5, wall);
  for (let j = -6; j <= 6; j++) {
    plate(j * 1.08, 6.51, 1.43, 0.96, 3.2, 0.2, black);
    for (let k = 0; k < 4; k++)
      plate(
        j * 1.08,
        5.32 + k * 0.78,
        1.3,
        0.79,
        0.65,
        0.08,
        (j + 2 * k + index) % 5 === 0 ? [-0.57, 0.38, 0.17] : steel,
      );
    plate(j * 1.08, 8.8, 1.3, 0.09, 0.73, 0.5, trim);
  }
  for (const dir of [-1, 1]) {
    plate(dir * 4.77, 2, 1, 6.5, 4, 2, wall);
    plate(dir * 3.83, 2, 5.45, 0.24, 4, 7, skin);
    for (let i = 0; i < 9; i++)
      plate(dir * 4.8, 0.23 + i * 0.43, -0.065, 6.35, 0.066, 0.15, steel);
    plate(dir * 1.55, 1.6, 0.96, 0.14, 3.2, 2.32, trim);
    plate(dir * 1.46, 1.5, -0.17, 0.06, 2.95, 0.066, cold);
    for (let i = 0; i < 6; i++) {
      plate(
        dir * (1.9 + 0.19 * i),
        3.83,
        5,
        0.14,
        0.16,
        7.65,
        i % 2 ? steel : trim,
      );
      plate(dir * 3.04, 1.5, 2.34 + 1.17 * i, 0.096, 3, 0.09, steel);
    }
    for (let level = 0; level < 4; level++) {
      const y = 0.16 + level * 0.74;
      plate(dir * 3.34, y, 5.57, 0.8, 0.08, 6.6, steel);
      for (let k = 0; k < 9; k++) {
        const z = 2.69 + k * 0.71,
          variant = (k * 7 + level * 3 + (dir + 1) * 2) % 5;
        if (variant === 0) continue;
        const x = dir * 3.34;
        if (index === 1) {
          bulb(x, y + 0.32, z, 0.56, 0.63, 0.56, variant % 2 ? brass : steel);
          plate(x, y + 0.39, z, 0.56, 0.065, 0.56, black);
        } else if (index === 3) {
          plate(x, y + 0.13, z, 0.57, 0.21, 0.62, white);
          for (let t = -2; t <= 2; t++)
            bulb(
              x + t * 0.095,
              y + 0.36,
              z + 0.092 * t,
              0.2,
              0.54,
              0.2,
              t % 2 ? 0x54752c : 0x23764d,
              0,
              t * 0.33,
            );
        } else {
          const h = 0.25 + variant * 0.071;
          plate(
            x,
            y + 0.04 + h * 0.5,
            z,
            0.6,
            h,
            0.61,
            index === 0 ? white : index === 2 ? 0x553e38 : brass,
          );
          plate(
            dir * 3.028,
            y + 0.17,
            z,
            0.03,
            0.092,
            0.32,
            variant % 2 ? black : white,
          );
          plate(x, y + h, z, 0.62, 0.04, 0.63, trim);
        }
      }
    }
    for (let k = 0; k < 5; k++) {
      plate(dir * 2, 3.97, 2.48 + k * 1.37, 3.72, 0.14, 0.13, black);
      plate(
        dir * 1.79,
        3.87,
        2.48 + k * 1.37,
        1.72,
        0.045,
        0.093,
        k % 2 === 0 ? light : steel,
      );
    }
    plate(dir * 2.18, 1.65, 8.63, 1.7, 3.3, 0.33, black);
    for (let k = 0; k < 19; k++)
      plate(dir * 2.18, 0.29 + k * 0.155, 8.43, 1.5, 0.061, 0.11, steel);
    for (let k = 0; k < 14; k++)
      plate(
        dir * 1.31,
        0.009,
        0.29 + k * 0.56,
        0.07,
        0.014,
        0.39,
        index === 4 ? brass : 0xb28841,
      );
  }
  plate(0, 3.4, 0.91, 3.2, 0.86, 2.4, black);
  plate(0, 2.91, 1.22, 2.4, 0.045, 0.15, light);
  plate(0, 1.1, 8.37, 2.44, 2.2, 0.89, steel);
  plate(0, 1.21, 7.91, 2.11, 1.37, 0.08, black);
  plate(0, 0.93, 7.87, 2, 0.06, 0.04, cold);
  const start = group.children.length;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const c = canvas.getContext('2d');
  c.fillStyle = '#071317';
  c.fillRect(0, 0, 1024, 160);
  c.fillStyle = '#80ffec';
  c.fillRect(12, 14, 8, 132);
  c.font = 'bold 94px monospace';
  c.fillText('0' + (5 - index), 48, 112);
  c.fillStyle = '#fff3d6';
  c.fillText(halls[index].toUpperCase(), 246, 112);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(4.06, 0.635),
    new T.MeshBasicMaterial({ map, color: new T.Color(1.6, 1.6, 1.6) }),
  );
  sign.position.set(0, 3.42, -0.325);
  sign.rotation.y = Math.PI;
  group.add(sign);
  const parcel = new T.Group();
  for (const [w, h, d, y, color] of [
    [0.71, 0.4, 0.52, 1.19, 0xb58a52],
    [0.11, 0.413, 0.54, 1.19, 0x253d48],
    [0.73, 0.038, 0.56, 1.38, 0x62fff6],
  ]) {
    const part = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color }),
    );
    part.position.set(0, y, 7.74);
    parcel.add(part);
  }
  group.add(parcel);
  for (const child of group.children.slice(start))
    child.traverse((o) => o.layers.set(ctx.layers.EXTERIOR));
  return { parcel, map };
}
