// Reed hand. A–M are objects along the river. N–Z use the same forms
// with a floating diamond. Letters join on the waterline, right to left.
export const signs = [
  'M0 63 Q32 68 44 24 Q15 69 66 63', // A reed
  'M0 63 Q12 66 18 52 Q30 23 54 50 Q28 66 18 52 Q14 70 66 63', // B eye
  'M0 63 Q30 69 50 39 L51 60 Q58 65 66 63 M44 44 Q38 27 53 26', // C ibis
  'M0 63 Q17 66 32 34 Q19 45 9 27 Q23 25 32 34 Q42 19 57 29 Q46 46 32 34 Q28 70 66 63', // D lily
  'M0 63 L15 63 Q32 54 22 33 Q58 40 49 58 L66 63', // E urn
  'M0 63 L15 62 L28 27 L49 62 L66 63 M14 49 L50 49', // F sail
  'M0 63 Q23 61 33 39 A10 10 0 1 0 34 39 L29 80 Q37 56 66 63', // G key
  'M0 63 Q24 68 24 52 C22 16 56 18 49 39 Q41 51 33 37 Q31 68 66 63', // H curl
  'M0 63 L19 63 Q14 25 37 26 Q62 29 48 63 L66 63 M35 63 L35 46', // I gate
  'M0 63 Q14 65 25 34 Q44 80 60 27 Q59 66 66 63 M31 75 Q19 85 11 75', // J vessel
  'M0 63 Q27 68 47 25 L23 27 M41 42 L20 45 M35 49 Q33 68 66 63', // K plume
  'M0 63 Q25 62 39 25 Q51 37 51 59 Q29 91 6 76 M51 59 L66 63', // L hook
  'M0 63 Q12 63 18 42 Q22 68 36 36 Q40 69 54 32 Q48 61 66 63', // M ripple
];
export function reed(g, source, x, y, w, h, color) {
  const text = source
    .toUpperCase()
    .replace(/[^A-Z ]/g, '')
    .trim();
  if (!text) return;
  g.save();
  g.translate(x, y);
  g.scale(w / (66 * text.length + 12), h / 92);
  g.strokeStyle = g.fillStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 6.2;
  for (let i = 0; i < text.length; i++) {
    const n = text.charCodeAt(i) - 65;
    if (n < 0) continue;
    g.save();
    g.translate(6 + 66 * (text.length - 1 - i), 0);
    g.stroke(new Path2D(signs[n % 13]));
    if (n >= 13) g.fill(new Path2D('M43 2 L51 9 L41 16 L33 9 Z'));
    g.restore();
  }
  g.restore();
}
