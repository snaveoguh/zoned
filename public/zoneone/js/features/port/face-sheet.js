import * as T from 'three';

// Draw once at load, then index by expression (column) and face (row).
// Positions are in the Blender heads' frontal UV space, 256 px per cell.
// Leave all unpainted skin transparent so the rig can supply its complexion.
const ink = '#1a101e';
const iris = ['#169692', '#b2632c', '#b0374e', '#425aaa'];
const gleam = ['#97ffe0', '#ffd578', '#ffb275', '#96e8ff'];

function portrait(g, id, frame) {
  const feminine = id === 0 || id === 2;
  const blink = frame === 1,
    wary = frame === 2,
    talk = frame === 3;
  const paint = (d, color = ink) => {
    g.fillStyle = color;
    g.fill(new Path2D(d));
  };
  function dot(x, y, w, h, color = ink) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    g.fill();
  }
  for (const side of [-1, 1]) {
    g.save();
    g.translate(128 + 49 * side, 138);
    g.scale(side, 1);
    // Inner corner lies to the left, outer corner to the right.
    g.rotate([-0.058, 0.045, -0.135, -0.095][id] - (wary ? 0.11 : 0));
    g.save();
    g.translate(
      0,
      (wary ? 5 : talk ? -3 : 0) + (side > 0 && id === 2 ? -5 : 0),
    );
    g.rotate(wary ? -0.21 : id === 3 ? -0.14 : 0.03);
    paint(
      feminine
        ? 'M-32 -21 Q-4 -42 20 -35 L35 -28 Q14 -35 -11 -26 Q-27 -19 -32 -21'
        : 'M-33 -25 L-27 -31 L-26 -28 Q-4 -37 21 -34 L35 -27 L18 -30 Q0 -28 -24 -20Z',
    );
    g.restore();
    // A red-brown shadow above the socket and a broken lid crease.
    paint('M-31 3 Q-24 -23 4 -21 Q24 -22 37 -14 L25 1Z', '#65173749');
    paint('M-26 -10 Q-8 -27 19 -19 Q-5 -23 -26 -10', '#3e182ab0');
    if (blink) {
      paint('M-31 4 Q-4 16 37 -2 L29 5 L36 5 Q-6 20 -31 4');
    } else {
      const openness = [1, 0.79, 1.12, 0.68][id] * (wary ? 0.67 : 1);
      g.scale(1, openness);
      const eye = new Path2D(
        'M-32 5 Q-14 -20 12 -14 L31 -8 C25 11 1 19 -24 10Z',
      );
      g.fillStyle = '#fff6e5';
      g.fill(eye);
      g.save();
      g.clip(eye);
      g.scale(1, 1 / openness);
      g.translate(-3 + (wary ? 5 * side : 0), -1);
      const size = (feminine ? 16 : 13) * (wary ? 0.82 : 1);
      dot(0, 0, size, size + 1);
      dot(0, 0, size - 2, size - 1, iris[id]);
      g.fillStyle = '#2415338f';
      g.fillRect(-40, -20, 80, 18);
      dot(0, -2, size * 0.59, size * 0.7);
      dot(-side * 6, -5, 4.8, 3.9, '#fffef3');
      dot(side * 9, 4, 1.7, 1.8, 'white');
      paint('M-9 8 Q0 14 9 8 Q2 19 -9 8', gleam[id]);
      g.restore();
      paint(
        'M-32 6 Q-18 -21 8 -18 L29 -13 L38 -18 L31 -9 L37 -10 L25 -2 C21 -13 -11 -21 -32 6',
      );
      if (feminine) paint('M17 -13 L31 -22 L28 -14 L43 -19 L25 -3 L22 -9Z');
      paint('M31 -9 Q26 10 3 13 Q22 8 25 -6Z M-31 4 L-25 10 L-17 12 L-28 10Z');
      if (id === 3 || id === 1) paint('M3 18 L25 9 Q17 17 3 18', '#43182cb0');
    }
    g.restore();
  }
  // A short broken line defines the tip without tracing the whole nose.
  paint('M128 156 L124 177 L132 181 L119 178Z', '#69213375');
  paint('M121 177 L130 181 L126 178Z M133 178 L137 176 L137 178Z', '#48202a');
  if (id === 0) {
    dot(188, 158, 2.4, 1.9);
    paint(
      'M51 160l7 -6 -3 6Z M60 161l7 -7 -3 6Z M69 160l6 -5 -3 5Z',
      '#a9313bbf',
    );
  } else if (id === 1) {
    paint('M53 92 L62 112 L60 111 Z M67 144 L82 166 L73 158Z', '#f8b780c0');
  } else if (id === 2) {
    for (const x of [63, 76, 81, 94, 103, 115, 143, 151, 164, 173, 182])
      dot(x, 158 + Math.sin(x) * 3, 1.6, 1.3, '#602332b3');
  } else {
    paint(
      'M176 157 L205 150 L199 154 L175 161Z M184 163 L195 158 L191 162Z',
      iris[id],
    );
  }
  if (feminine)
    paint('M103 209 Q133 213 154 206 Q133 230 103 209', '#94183a86');
  if (talk) {
    paint('M104 208 Q130 200 151 207 Q132 235 104 208');
    paint('M109 207 Q132 203 147 207 L143 210 L114 210Z', '#fff3db');
    paint('M116 215 Q128 211 140 215 Q128 222 116 215', '#db6c70');
  } else if (wary) {
    paint('M104 213 Q128 205 150 212 Q128 210 104 213');
  } else if (id === 1) {
    paint('M95 203 Q124 212 160 201 Q128 231 95 203');
    paint('M103 207 Q123 212 152 205 Q128 221 103 207', '#fff4d8');
  } else {
    paint(
      id === 0
        ? 'M103 208 Q128 216 153 207 Q130 222 103 208'
        : id === 2
          ? 'M103 211 Q129 214 155 201 Q134 219 103 211'
          : 'M101 211 L124 208 L155 211 L125 212Z',
    );
  }
  paint('M116 221 Q127 219 139 221 Q125 224 116 221', '#4c152675');
  if (feminine) dot(125, 217, 4, 1, '#fff2d1b0');
}

let sheet;
export function faceSheet() {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d');
  for (let id = 0; id < 4; id++) {
    for (let frame = 0; frame < 4; frame++) {
      g.setTransform(1, 0, 0, 1, frame * 256, (3 - id) * 256);
      portrait(g, id, frame);
    }
  }
  sheet = new T.CanvasTexture(canvas);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.flipY = true;
  sheet.anisotropy = 4;
  sheet.name = 'Salt Quay · open, blink, wary, speaking';
  return sheet;
}
