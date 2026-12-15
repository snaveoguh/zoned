// Four original pieces of screen print artwork. Bake once into one 2K LED atlas.
import { reed } from './billboards/script.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { quarters, point, coords } from './route/path.js';
const frames = [
  [0, 0, 768, 1536],
  [768, 0, 768, 1536],
  [1536, 0, 512, 1536],
  [0, 1536, 2048, 512],
];
export function posters() {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 2048;
  const g = sheet.getContext('2d', { alpha: false });
  const tau = 2 * Math.PI;
  const gradient = (a, b, ...colors) => {
    const grad = g.createLinearGradient(...a, ...b);
    colors.forEach((color, i) =>
      grad.addColorStop(i / (colors.length - 1), color),
    );
    return grad;
  };
  const circle = (x, y, r, c, w = 0) => {
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    } else {
      g.fillStyle = c;
      g.fill();
    }
  };
  function panel(i, ...colors) {
    g.save();
    const [x, y, w, h] = frames[i];
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.fillStyle = gradient([0, 0], [w * 0.22, h], ...colors);
    g.fillRect(0, 0, w, h);
  }
  function word(label, x, y, w, height, color, font = 'bold sans-serif') {
    g.save();
    g.font = font.replace(' ', ' ' + height + 'px ');
    g.textAlign = 'center';
    g.fillStyle = color;
    g.translate(x, y);
    g.scale(w / g.measureText(label).width, 1);
    g.fillText(label, 0, 0);
    g.restore();
  }
  const path = (shape, c) => {
    g.fillStyle = c;
    g.fill(new Path2D(shape));
  };
  // Duskpith, a pressed citrus ration. A sliced sun against a twilight sky.
  panel(0, '#170d36', '#810e4b', '#ff412a', '#f68629');
  for (let i = 0; i < 15; i++)
    circle(384, 788, 332 + i * 21, '#ff963c', 2 + i * 0.27);
  path('M 435 522 Q 395 138 862 124 Q 827 486 435 522', '#17444d');
  path('M 435 522 Q 519 210 862 124 Q 620 260 435 522', '#25d5b5');
  path('M 540 628 Q 210 211 -160 343 Q 51 696 540 628', '#15324d');
  path('M 540 628 Q 195 352 -160 343 Q 273 443 540 628', '#27c9af');
  circle(378, 803, 339, '#4d102d');
  circle(384, 776, 334, '#ffae2a');
  circle(384, 776, 309, '#ffed91');
  for (let i = 0; i < 10; i++) {
    g.save();
    g.translate(384, 776);
    g.rotate(0.18 + (i * tau) / 10);
    path(
      'M 20 0 Q 32 -13 260 -83 Q 310 -5 260 83 Q 32 13 20 0',
      gradient([10, 0], [291, 0], '#f74725', '#fe2243', '#ff8b20'),
    );
    for (let j = -6; j <= 6; j++) {
      g.save();
      g.rotate(0.043 * j);
      const r = 136 + 31 * Math.sin(4.3 * j + i);
      g.fillStyle = '#ffe26670';
      g.beginPath();
      g.ellipse(r, 0, r * 0.55, 1.9, 0, 0, tau);
      g.fill();
      g.restore();
    }
    if (i % 3 === 1) path('M 80 2 Q 158 -26 158 1 Q 153 25 80 2', '#ffeb98');
    g.restore();
  }
  for (let i = 0; i < 55; i++)
    circle(
      384 + Math.cos(5 * i) * (344 + 17 * (i % 7)),
      776 + Math.sin(5 * i) * (343 + 29 * (i % 5)),
      3 + (i % 11),
      '#fff2ac',
      2.6,
    );
  word('S O L A R    R A T I O N    /    0 5', 384, 92, 570, 31, '#ffe2a5');
  reed(g, 'DUSKPITH', 23, 102, 718, 229, '#ffd988');
  word('夕 陽 の 果 実', 384, 1278, 594, 96, '#56113c');
  word('DUSKPITH', 384, 1464, 648, 187, '#fff1ba');
  g.restore();

  // Nacre. Layered, ribbed petals curl around the perfume house seal.
  panel(1, '#07112a', '#213e71', '#071023', '#100b29');
  for (let i = 0; i < 9; i++)
    circle(392, 679, 373 + i * 19, '#83fbe9', i === 0 ? 8 : 1);
  g.save();
  g.translate(393, 697);
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 9; i++) {
      g.save();
      g.rotate(0.13 + j * 0.33 + (i * tau) / 9);
      const f = (1 - j * 0.213) * (1 + 0.12 * Math.sin(i * 11));
      g.scale(f, f);
      const petal =
        'M 0 0 C -63 -110 -258 -365 -34 -482 C 129 -406 165 -215 0 0';
      path(
        petal,
        gradient(
          [0, -42],
          [-25, -478],
          '#291242',
          '#a71b8b',
          '#ff4397',
          '#ffd7e5',
        ),
      );
      path('M 0 0 Q -213 -376 -34 -482 Q -102 -262 0 0', '#61145e88');
      g.strokeStyle = '#ffd7e388';
      for (let l = -5; l <= 5; l++) {
        g.lineWidth = l === 0 ? 4 : 1.25;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(l * 38, -292, -34, -482);
        g.stroke();
      }
      g.restore();
    }
  }
  for (let i = 0; i < 120; i++) {
    const r = 7 * Math.sqrt(i);
    circle(
      Math.cos(i * 2.4) * r,
      Math.sin(i * 2.4) * r,
      3 + (i % 5),
      i % 3 ? '#ffb652' : '#fff7c7',
    );
  }
  g.restore();
  word('蘭 の 香 り', 384, 117, 370, 65, '#afffea');
  reed(g, 'NACRE', 40, 1114, 688, 248, '#ffe9f2');
  word('NACRE', 384, 1467, 480, 109, '#ff8cca', 'italic serif');
  g.restore();

  // The Voice's Agenda 33 broadcast.
  panel(2, '#164550', '#0c263d', '#092336');
  for (let j = 0; j < 9; j++) circle(256, 482, 89 + j * 49, '#2bcfc8', 2);
  for (let j = 0; j < 52; j++) {
    g.save();
    g.translate(256, 482);
    g.rotate((j * tau) / 52);
    g.fillStyle = '#9ffff1';
    g.fillRect(-2, 165, 4, j % 4 ? 42 : 86);
    g.restore();
  }
  circle(256, 482, 145, '#90ffe9');
  circle(256, 482, 110, '#204061');
  circle(256, 482, 80, '#fe3e28');
  circle(233, 461, 17, '#ffecdf');
  word('T H E    V O I C E', 256, 109, 400, 37, '#c5fff6');
  reed(g, 'AGENDA', 36, 773, 440, 158, '#c3fffc');
  word('33', 256, 1254, 453, 442, '#ff5237');
  word('ひとつの街', 256, 1424, 380, 76, '#89fff6');
  g.restore();

  // Nightfin. A vermilion fish breaks through the wake of a night ferry.
  panel(3, '#051937', '#061530', '#00415a');
  for (let j = 0; j < 38; j++) {
    g.strokeStyle = j % 4 ? '#00becc66' : '#0cfee899';
    g.lineWidth = 2 + (j % 3);
    g.beginPath();
    g.moveTo(0, 120 + j * 11);
    g.bezierCurveTo(400, 420 + j * 8, 619, -34 + j * 9, 1020, 289 + j * 7);
    g.bezierCurveTo(1470, 618 + j * 5, 1790, 99 + j * 11, 2100, 319 + j * 8);
    g.stroke();
  }
  circle(507, 251, 231, '#fd8640');
  circle(507, 251, 214, '#ffcf70');
  path(
    'M 245 244 Q 189 96 2 118 Q 127 160 176 291 Q 112 344 4 507 Q 243 435 256 308 L 404 279 Z',
    '#f64146',
  );
  path('M 155 240 Q 340 185 376 72 Q 585 60 681 179 Z', '#df2744');
  path(
    'M 177 246 C 351 330 469 16 776 174 Q 953 311 638 354 C 446 388 296 263 177 307 Z',
    gradient([0, 126], [0, 346], '#ed3148', '#ff6134', '#ffddd0'),
  );
  g.save();
  g.clip(
    new Path2D(
      'M 276 254 Q 480 129 642 144 Q 569 259 646 349 Q 465 365 276 254',
    ),
  );
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 7; j++)
      circle(299 + i * 34, 127 + j * 35 + (i % 2) * 17, 24, '#ffae5f', 4);
  g.restore();
  path('M 561 269 Q 421 303 326 458 Q 546 413 561 269', '#ff572e');
  path('M 677 171 Q 596 303 730 329 Q 629 279 677 171', '#81143d');
  circle(730, 219, 32, '#ffdc82');
  circle(730, 219, 21, '#130d35');
  circle(737, 212, 7, '#fff');
  reed(g, 'NIGHTFIN', 881, 19, 1123, 304, '#95fff1');
  word('NIGHTFIN   /   夜の渡し船', 1421, 424, 988, 86, '#ffdc9a');
  g.restore();
  return sheet;
}

// Width, artwork index and outward normal. Keep the market fascia above the
// projecting shop canopies, the wire bundles and the grapple crossing.
export const mounts = [
  [-60.28, 79, -34.2, Math.PI / 2, 19.2, 1],
  [-72.8, 84, -13.2, 0, 13.7, 2],
  [-89.5, 79, 144.9, Math.PI, 14, 0],
  [70.15, 70, 29, -Math.PI / 2, 17, 1],
  [35, 58, -70.77, 0, 14.8, 0],
];
export function displays() {
  const signs = mounts.map(([x, y, z, yaw, w, id]) => ({
    at: new T.Vector3(x, y, z),
    yaw,
    w,
    id,
  }));
  const axis = point(1).sub(point(0)),
    yaw = Math.atan2(axis.x, axis.z);
  quarters.forEach((base, i) => {
    const wall = (s, x, y, angle, w, id, span = false) => {
      const at = point(base + s, x);
      at.y += y;
      signs.push({ at, yaw: yaw + angle, w, id, span, base });
    };
    const a = i % 2 ? 1 : 0,
      b = 1 - a;
    wall(25.97, -7.67, 6.58, Math.PI, 2.89, a);
    wall(26.0, 20.8, 6.72, Math.PI, 2.04, 2);
    wall(48.0, 7.91, 6.69, Math.PI, 3.03, b);
    wall(48.0, -19.1, 6.68, Math.PI, 2.94, a);
    wall(44.04, -7.91, 6.62, 0, 1.98, 2);
    wall(68.02, 8.5, 6.4, 0, 2.72, a);
    // One overhead fascia per market with a return face for the walk home.
    wall(i % 2 ? 36 : 59, 0, 6.49, Math.PI, 6.18, 3, true);
  });
  return signs;
}

registerSystem({
  id: 'billboards',
  init(ctx) {
    const group = new T.Group(),
      cards = displays();
    const atlas = new T.CanvasTexture(posters());
    atlas.colorSpace = T.SRGBColorSpace;
    atlas.anisotropy = 2;
    const geometry = new T.PlaneGeometry(1, 1);
    const crop = new T.InstancedBufferAttribute(
      new Float32Array(cards.length * 8),
      4,
    );
    geometry.setAttribute('crop', crop);
    const screens = new T.InstancedMesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: {
          art: { value: atlas },
          clock: { value: 0 },
          gain: { value: 0.8 },
        },
        vertexShader: `
        attribute vec4 crop;
        varying vec2 printUV,panelUV;
        void main(){
          panelUV=uv;
          printUV=crop.xy+uv*crop.zw;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
        fragmentShader: `
        uniform sampler2D art;
        uniform float clock,gain;
        varying vec2 printUV,panelUV;
        void main(){
          vec3 c=texture2D(art,printUV).rgb;
          float h=printUV.y*2048.;
          float scan=1.-smoothstep(.0,.09,abs(fract(panelUV.y*.69-clock*.074)-.5));
          float band=1.-smoothstep(.1,.7,fwidth(h));
          float lines=1.-band*.16*(.5+.5*cos(h*3.14159));
          vec2 q=abs(panelUV-.5);
          float falloff=1.-.52*dot(q,q);
          gl_FragColor=vec4((c+.009)*(gain+.13*scan)*lines*falloff,1.);
        }`,
      }),
      cards.length * 2,
    );
    const framesMesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial(),
      cards.length * 7,
    );
    screens.name = 'Canyon · LED artwork';
    framesMesh.name = 'Canyon · enamel housings';
    group.add(screens, framesMesh);
    for (const mesh of group.children) {
      mesh.layers.set(ctx.layers.EXTERIOR);
      mesh.frustumCulled = false;
    }
    ctx.scene.add(group);
    const pose = new T.Object3D(),
      color = new T.Color();
    const info = (ctx.state.billboards = { faces: 0 });
    let cell;
    function rebuild(s) {
      screens.count = framesMesh.count = 0;
      for (const { at, yaw, w, id, span, base } of cards) {
        if (
          base === undefined
            ? !ctx.state.city || s > 420
            : !ctx.state.route || Math.abs(s - base - 47) > 145
        )
          continue;
        const [x, y, tw, th] = frames[id],
          h = (w * th) / tw;
        const d = Math.min(0.26, w * 0.062);
        function set(dx, dy, dz, sx, sy, sz, reverse = false) {
          pose.position.copy(at);
          pose.rotation.set(0, yaw, 0);
          pose.translateX(dx);
          pose.translateY(dy);
          pose.translateZ(dz);
          if (reverse) pose.rotateY(Math.PI);
          pose.scale.set(sx, sy, sz);
          pose.updateMatrix();
        }
        function bar(dx, dy, dz, sx, sy, sz, tint) {
          set(dx, dy, dz, sx, sy, sz);
          framesMesh.setMatrixAt(framesMesh.count, pose.matrix);
          framesMesh.setColorAt(framesMesh.count++, color.setHex(tint));
        }
        bar(0, 0, -d * 0.5, w + d, h + d, d, 0x141b21);
        for (const sign of [-1, 1]) {
          bar(
            sign * (w * 0.5 + d * 0.33),
            0,
            -d * 0.4,
            0.33 * d,
            h + d,
            d,
            0x354047,
          );
          bar(
            0,
            sign * (h * 0.5 + 0.38 * d),
            -0.6 * d,
            w + d,
            0.19 * d,
            d,
            0x63594d,
          );
          const depth = span ? 0.183 : base === undefined ? 1.92 : 0.36;
          bar(
            0,
            sign * h * 0.37,
            -d - depth * 0.5,
            span ? 8.46 : w * 0.77,
            d * 0.57,
            depth,
            0x212d36,
          );
        }
        for (const reverse of span ? [false, true] : [false]) {
          set(0, 0, reverse ? -d - 0.014 : 0.014, w, h, 1, reverse);
          screens.setMatrixAt(screens.count, pose.matrix);
          crop.setXYZW(
            screens.count++,
            (x + 4) / 2048,
            1 - (y + th - 4) / 2048,
            (tw - 8) / 2048,
            (th - 8) / 2048,
          );
        }
      }
      for (const m of group.children) m.instanceMatrix.needsUpdate = true;
      if (framesMesh.instanceColor) framesMesh.instanceColor.needsUpdate = true;
      crop.needsUpdate = true;
      info.faces = screens.count;
    }
    this.update = (_, dt, time) => {
      const s = coords(ctx.player.pos).s;
      const next = Math.floor(s / 22);
      if (next !== cell) {
        cell = next;
        rebuild(s);
      }
      screens.material.uniforms.clock.value = time;
      const slot = ctx.state.city?.slot;
      screens.material.uniforms.gain.value =
        slot === 'night' ? 0.47 : slot === 'rain' ? 0.94 : 2.52;
    };
    this.dispose = () => {
      group.removeFromParent();
      for (const m of group.children) {
        m.geometry.dispose();
        m.material.dispose();
        m.dispose();
      }
      atlas.dispose();
      delete ctx.state.billboards;
    };
  },
});
