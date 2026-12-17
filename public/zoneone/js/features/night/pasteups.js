import * as T from 'three';
import { bays } from './shops.js';

// Compose torn layers in print space once. One opaque skin per wall keeps
// the paper edges stable even when viewed lengthwise down the street.
export function pasteups(add, pipe) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1024;
  const g = canvas.getContext('2d');
  let seed = 401;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const editions = [
    ['LOW TIDE', 'SALT RADIO   /   88.05', '#a9cbb0', '#193735'],
    ['NO HAZE', 'OUR AIR IS NOT FOR SALE', '#152622', '#dec796'],
    ['FERRY 06', 'SOUTH QUAY    05 — 23 H', '#e5c69b', '#243833'],
    ['ECHO', 'LIVE   /   BELOW THE PIER', '#bc683e', '#1a221f'],
    ['LOST', 'HAVE YOU SEEN THE LIGHT?', '#c4b59a', '#2a2921'],
    ['TUNNEL', 'MOTH   +   GHOST INK', '#142820', '#94c8ac'],
    ['SILT', 'THE LAST SHOW    12.10', '#897753', '#161e1e'],
    ['CURFEW', 'RETURN HOME BY 21.00', '#252526', '#dd9262'],
  ];
  function print(i, x, y, scale, angle) {
    const [name, line, paper, ink] = editions[i];
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(288, 0);
    const tear = rand() * 86;
    for (let k = 288; k >= 0; k -= 4)
      g.lineTo(k, 406 - rand() * 13 - tear * Math.max(0, 1 - k / 94));
    g.closePath();
    g.clip();
    g.fillStyle = paper;
    g.fillRect(0, 0, 288, 410);
    g.strokeStyle = g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = 'bold 17px monospace';
    g.fillText('05    /    SALT QUAY    +', 144, 30);
    g.font = '900 76px sans-serif';
    g.fillText(name, 144, 106, 264);
    g.fillRect(13, 117, 262, 3);
    g.save();
    g.translate(144, 226);
    if (i % 3 === 0) {
      // Interference waves.
      for (let k = 0; k < 21; k++) {
        g.beginPath();
        for (let j = -127; j <= 127; j += 3)
          g.lineTo(j, (k - 10) * 7 + Math.sin(j * 0.044 + k * 0.26 + i) * 23);
        g.lineWidth = 4;
        g.stroke();
      }
    } else if (i % 3 === 1) {
      // Watchman's eye.
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        g.ellipse(0, 0, 125 - k * 15, 60 - k * 6, -0.22, 0, Math.PI * 2);
        g.lineWidth = 3;
        g.stroke();
      }
      g.beginPath();
      g.arc(0, 0, 37, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = paper;
      g.fillRect(-6, -28, 12, 56);
    } else {
      g.beginPath();
      g.arc(0, -5, 88, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = paper;
      for (let k = 0; k < 10; k++)
        g.fillRect(-114, 3 + k * 9, 228, 1 + k * 0.58);
    }
    g.restore();
    g.fillRect(13, 328, 262, 3);
    g.font = 'bold 19px monospace';
    g.fillText(line, 144, 358, 258);
    g.restore();
  }
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(384 * (i % 4), 512 * Math.floor(i / 4));
    g.beginPath();
    g.rect(0, 0, 384, 512);
    g.clip();
    g.fillStyle = '#3b3930';
    g.fillRect(0, 0, 384, 512);
    for (let j = 0; j < 6; j++)
      print(
        (i + j + 1) % 8,
        (j % 2) * 204 - 67,
        Math.floor(j / 2) * 188 - 72,
        0.87,
        rand() * 0.5 - 0.25,
      );
    print(i, 34 + rand() * 32, 25 + rand() * 52, 1, rand() * 0.16 - 0.08);
    print((i + 5) % 8, i % 2 ? 260 : -36, 340 + rand() * 75, 0.53, -0.23);
    g.fillStyle = '#d6c8ad';
    for (let j = 0; j < 370; j++)
      g.fillRect(rand() * 384, rand() * 512, rand() * 6, rand() * 3);
    g.fillStyle = '#201c1640';
    for (let j = 0; j < 48; j++)
      g.fillRect(rand() * 384, 0, rand() * 4, rand() ** 3 * 512);
    g.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const iron = 0x506361,
    soot = 0x21292a,
    copper = 0xaf744b;
  let issue = 0;
  for (const [i, { start, end, x, side }] of bays.entries()) {
    const dir = x - start < end - x ? 1 : -1;
    const edge = dir === 1 ? start : end;
    const width = Math.abs(edge - x) - 1.36;
    const center = edge + dir * (0.26 + width / 2);
    const shutter = i % 7 === 3;
    if (width > 0.44 || shutter) {
      const a = shutter ? x + dir * 2 : center;
      const w = shutter ? 1.07 : Math.min(1.26, width);
      const h = Math.min(1.82, w * 1.44);
      add(
        a,
        1.46,
        side * (shutter ? 5.79 : 5.95),
        w,
        h,
        0.028,
        soot,
        5 + (issue++ % 8),
      );
      if (width > 1.35) {
        const u = center + dir * (width / 2 - 0.19);
        pipe(u, 1.43, side * 5.8, 0.09, 2.48, copper);
        for (const y of [0.38, 2.28]) pipe(u, y, side * 5.8, 0.13, 0.07, iron);
        add(u, 1.36, side * 5.73, 0.36, 0.64, 0.29, iron);
        add(u, 1.45, side * 5.56, 0.27, 0.17, 0.07, soot);
        for (let j = 0; j < 4; j++)
          add(u, 1.16 + j * 0.041, side * 5.57, 0.22, 0.022, 0.06, copper);
      }
    }
    // Empty fish crates tucked up against the columns, below counter level.
    if (i % 3 === 1 || shutter) {
      const u = (dir === 1 ? end : start) - dir * 0.58;
      for (let j = 0; j < 1 + (i % 3); j++) {
        const y = 0.34 + j * 0.32;
        const a = u + 0.041 * j;
        add(a, y, side * 5.39, 0.63, 0.29, 0.41, soot);
        for (const dy of [-0.11, 0.01, 0.13])
          add(a, y + dy, side * 5.39, 0.66, 0.06, 0.45, j % 2 ? copper : iron);
        for (const dx of [-0.28, 0.28])
          add(a + dx, y, side * 5.15, 0.054, 0.3, 0.038, iron);
      }
    }
  }
  return map;
}
