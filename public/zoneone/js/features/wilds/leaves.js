import * as T from 'three';

// A spray of paired leaflets. Red holds the painted light level, green the
// warm tips and alpha the leaf edge. Mips preserve the gesture at a distance.
export function leaves() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  let seed = 1597;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.translate(256, 256);
  for (let i = 0; i < 55; i++) {
    c.rotate(2.39996);
    c.save();
    const len = 94 + rand() * 144;
    c.scale(len / 210, len / 210);
    c.strokeStyle = 'rgb(65,7,0)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(13, -115, 0, -193);
    c.stroke();
    const tint = 48 + rand() * 128;
    for (let j = 0; j < 13; j++) {
      c.save();
      c.translate(5, -48 - 11.6 * j);
      c.rotate((j % 2 ? 1 : -1) * (0.5 + rand() * 0.84));
      const light = Math.floor(tint + rand() * 36);
      const warmth = Math.floor(rand() * 60 + j * 3);
      c.scale(0.67 + rand() * 0.56, 0.68 + rand() * 0.55);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-15, -10, -10, -26, 1, -44);
      c.bezierCurveTo(6, -25, 20, -12, 0, 0);
      c.fillStyle = 'rgb(' + light + ',' + warmth + ',0)';
      c.fill();
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(1, -35);
      c.strokeStyle = 'rgb(227,121,0)';
      c.lineWidth = 1;
      c.stroke();
      c.restore();
    }
    c.restore();
  }
  return new T.CanvasTexture(canvas);
}
