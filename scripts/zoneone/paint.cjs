// Offline art source. Run with the 1K ambientCG GraffitiSet001 opacity mask.
const { chromium } = require('playwright'),
  fs = require('node:fs');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const masks = fs.readFileSync(process.argv[2]).toString('base64');
  const art = await page.evaluate(async (data) => {
    let seed = 9876;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mask = new Image();
    mask.src = 'data:image/jpeg;base64,' + data;
    await mask.decode();
    const w = 1536,
      h = 768;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    const ink = '#130f10',
      ash = '#f6eed4',
      blood = '#ce2517',
      turq = '#459a96';
    const fill = (p, c) => {
      g.fillStyle = c;
      g.fill(new Path2D(p), 'evenodd');
    };
    function stroke(p, c, s, blur = 0) {
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.lineWidth = s;
      g.strokeStyle = c;
      g.shadowColor = c;
      g.shadowBlur = blur;
      g.stroke(new Path2D(p));
      g.shadowBlur = 0;
    }
    function dot(x, y, rad, c) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    }
    function burst(x, y, c, n = 160) {
      for (let i = 0; i < n; i++) {
        let a = r() * Math.PI * 2,
          l = r() ** 2 * 148;
        g.globalAlpha = 0.15 + r() * 0.82;
        dot(
          x + Math.cos(a) * l,
          y + Math.sin(a) * l * 0.66,
          0.3 + r() ** 5 * 7,
          c,
        );
      }
      g.globalAlpha = 1;
    }
    function leak(x, y, len, c) {
      g.globalAlpha = 0.65 + r() * 0.32;
      const a = x + 2 * r() - 1,
        b = y + len;
      const s = 1 + r() * 4;
      stroke(
        'M' +
          x +
          ' ' +
          y +
          ' Q' +
          a +
          ' ' +
          (y + len * 0.55) +
          ' ' +
          a +
          ' ' +
          b,
        c,
        s,
        1,
      );
      dot(a, b, s * 0.9, c);
      g.globalAlpha = 1;
    }
    function tag(i, x, y, width, c, opacity, rotate = 0) {
      const t = document.createElement('canvas');
      t.width = t.height = 256;
      const a = t.getContext('2d');
      a.drawImage(
        mask,
        (i % 4) * 256,
        Math.floor(i / 4) * 256,
        256,
        256,
        0,
        0,
        256,
        256,
      );
      const pixels = a.getImageData(0, 0, 256, 256);
      for (let j = 0; j < pixels.data.length; j += 4)
        pixels.data[j + 3] = pixels.data[j];
      a.putImageData(pixels, 0, 0);
      a.globalCompositeOperation = 'source-in';
      a.fillStyle = c;
      a.fillRect(0, 0, 256, 256);
      g.save();
      g.translate(x, y);
      g.rotate(rotate);
      g.globalAlpha = opacity;
      g.drawImage(t, 0, 0, width, width);
      g.restore();
    }
    // A single wandering marker line, with a second pass on heavy downstrokes.
    const glyph = {
      A: 'M-4 102L46 -6L61 106M-7 68L77 57',
      B: 'M9 0L12 103M-5 16C72 -23 97 21 9 52C89 21 97 93 0 101',
      D: 'M7 4L9 100M-7 3C76 -12 99 76 1 102',
      E: 'M74 0L12 11L5 102L77 87M-2 57L54 43',
      F: 'M72 1L11 10L10 110M0 54L59 41',
      G: 'M64 22C58 -37 -13 29 7 87Q29 121 64 64M29 65L63 55L71 110',
      H: 'M15 -4L4 110M68 -7L58 103M-7 57L78 39',
      I: 'M31 0L27 102M5 7L64 -5M0 101L56 95',
      L: 'M15 -2L7 104L71 89',
      N: 'M3 107L14 -6L58 99L68 -11',
      O: 'M50 1C18 -6 -17 94 15 101C67 111 90 -2 39 5',
      R: 'M9 2L5 104M-2 13C65 -21 101 16 14 53L83 112',
      S: 'M72 6C46 -12 -20 36 15 44C102 63 60 91 -7 104',
      T: 'M-7 12L81 -4M41 5L26 107',
      U: 'M5 7C-6 166 49 107 70 -4',
      V: 'M0 0L20 111L70 -7',
      W: 'M-7 -4L5 108L42 24L51 100L88 -19',
      Y: 'M-2 0L28 52L77 -3M28 52L14 107',
      Z: 'M-5 9L73 -2L0 104L70 91M2 59L73 45',
      3: 'M-4 10Q98 -24 23 46C92 24 79 100 -4 103',
      '.': 'M9 94L10 102',
    };
    function line(text, x, y, width, height, c, weight = 10, angle = -0.05) {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.scale(width / (text.length * 87), height / 100);
      for (const ch of text) {
        if (ch !== ' ') {
          g.save();
          g.translate(0, r() * 12 - 6);
          g.transform(1, r() * 0.11 - 0.06, -r() * 0.21, 1, 0, 0);
          const p = glyph[ch];
          if (!p) throw Error(ch);
          g.globalAlpha = 0.54;
          stroke(p, c, weight * 1.15, weight * 0.95);
          g.globalAlpha = 0.84;
          stroke(p, c, weight);
          g.translate(-3, r() * 6 - 4);
          g.globalAlpha = 0.52;
          stroke(p, c, weight * 0.45);
          g.restore();
        }
        g.translate(87, 0);
      }
      g.restore();
    }
    function finish() {
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 2800; i++) {
        g.globalAlpha = 0.1 + r() * 0.5;
        g.fillRect(r() * w, r() * h, r() ** 7 * 12 + 0.5, r() ** 2 * 4 + 1);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      const p = g.getImageData(0, 0, w, h);
      for (let j = 3; j < p.data.length; j += 4)
        p.data[j] =
          Math.floor((p.data[j] * (0.84 + r() ** 12 * 0.2)) / 24) * 24;
      g.putImageData(p, 0, 0);
      const file = canvas.toDataURL('image/webp', 0.8).split(',')[1];
      g.clearRect(0, 0, w, h);
      return file;
    }
    tag(1, 44, 90, 385, ink, 0.59, 0.12);
    tag(14, 1000, 59, 410, '#73261a', 0.6, -0.15);
    const word = [
      'M85 349L197 285L333 251L365 408L438 219L559 210L426 303L396 320L442 309L364 563L298 589L255 404L201 584L113 622L165 520L111 533L188 473L234 315Z',
      'M448 429Q509 224 667 217Q819 208 680 468Q624 581 458 560Q366 543 448 429ZM515 473Q571 504 635 333Q597 276 515 473Z',
      'M669 339L743 221Q1110 133 962 333L873 388L1008 559L867 520L802 410L749 548L652 570L753 309ZM830 281L805 346Q985 261 830 281Z',
      'M907 484L1179 182L1251 230L1231 469L1382 428L1185 591L1194 554L1106 569L1122 460L1043 470L986 553L903 528L969 454L904 475ZM1092 398L1147 381L1162 300Z',
    ];
    const sweep = 'M149 350Q534 158 1217 184M160 544Q753 431 1324 481';
    stroke(sweep, ink, 46, 49);
    for (let i = 0; i < 36; i++) {
      const x = 115 + r() * 1160,
        y = 290 + r() * 232;
      dot(x, y, 13 + r() * 95, i % 3 === 0 ? turq : ink);
    }
    for (let i = 0; i < 19; i++)
      burst(173 + r() * 1140, 180 + r() * 367, i % 4 === 0 ? blood : ink);
    for (let i = 0; i < 45; i++)
      leak(
        178 + r() * 1000,
        430 + r() * 57,
        r() ** 1.15 * 226 + 31,
        i % 5 === 0 ? turq : ink,
      );
    for (let l = 0; l < 2; l++) {
      g.save();
      g.translate(-16, 25);
      for (const p of word) stroke(p, l ? ink : turq, l ? 42 : 57, 3);
      g.restore();
    }
    const grad = g.createLinearGradient(0, 199, 25, 554);
    grad.addColorStop(0, '#ff9051');
    grad.addColorStop(0.35, '#f34523');
    grad.addColorStop(0.55, blood);
    grad.addColorStop(1, '#731922');
    for (const p of word) {
      stroke(p, ink, 23);
      fill(p, grad);
      g.save();
      g.clip(new Path2D(p), 'evenodd');
      for (let i = 0; i < 52; i++) {
        const y = 300 + r() * 260;
        dot(r() * 1280, y, r() ** 2 * 12, '#ff8254');
      }
      g.restore();
    }
    stroke(
      'M177 310L318 266L328 304 M394 390L433 304 M484 372Q557 226 666 231M719 295L752 233Q920 196 962 227 M1035 359L1182 200L1210 213 M1116 525L1123 478',
      ash,
      7,
      5,
    );
    stroke(
      'M125 599L201 563M477 530Q555 568 637 490 M825 440L865 503L915 519M971 525L1017 470',
      '#ff6841',
      5,
    );
    stroke('M284 638Q663 529 1161 602L1036 630Q1199 592 1358 590', ink, 14, 7);
    stroke('M247 657Q732 534 1069 601', blood, 8);
    line('WHERE IS', 367, 112, 656, 103, ink, 23, -0.06);
    line('WHERE IS', 367, 112, 656, 103, ash, 13, -0.06);
    stroke(
      'M1240 235C1408 13 1574 261 1371 337L1349 391 M1335 438L1322 457',
      ink,
      37,
      18,
    );
    stroke(
      'M1240 235C1408 13 1574 261 1371 337L1349 391 M1335 438L1322 457',
      ash,
      21,
      5,
    );
    tag(15, 1250, 477, 232, ink, 0.91, -0.04);
    const nora = finish();
    line('THE HAZE IS', 189, 132, 1149, 119, ink, 13);
    line('IN THE RAIN', 211, 290, 1111, 122, ink, 12);
    stroke('M430 440L1360 357M965 414L1342 377', blood, 13, 3);
    line('BOIL IT. FILTER IT. DONT TRUST IT', 94, 487, 1370, 81, ink, 7);
    for (let n = 0; n < 19; n++) {
      const x = 391 + Math.floor(n / 4) * 167 + (n % 4) * 31;
      stroke(
        'M' + x + ' ' + (590 + r() * 16) + 'l-18 ' + (78 + r() * 17),
        ink,
        8,
      );
      if (n % 4 === 3) stroke('M' + (x - 149) + ' 676l172 -87', blood, 10);
    }
    const rain = finish();
    tag(5, 891, 17, 521, ink, 0.38, 0.04);
    tag(10, 35, 160, 448, ink, 0.6, 0.04);
    line('AGENDA 33', 211, 125, 1158, 191, ink, 19, 0.024);
    stroke('M167 150L1374 285M1426 112L175 344', blood, 14, 6);
    for (let j = 0; j < 12; j++) burst(295 + r() * 987, 220 + r() * 328, ink);
    for (let j = 0; j < 28; j++)
      leak(360 + r() * 789, 407 + r() * 61, 70 + r() * 194, ink);
    stroke('M410 505Q770 428 1118 422', ink, 191, 26);
    line('LIES', 345, 343, 910, 278, '#ffc43a', 25, -0.111);
    stroke('M233 692Q510 581 1238 599L1004 653', '#ffc43a', 16, 11);
    tag(1, 1129, 407, 332, blood, 0.94, -0.22);
    const lies = finish();
    line('THEY ARE NOT', 189, 155, 1197, 176, ink, 12);
    line('SAVING US', 132, 396, 1278, 213, ink, 17);
    stroke('M140 666Q757 541 1417 557L1014 627', blood, 15, 11);
    for (let j = 0; j < 19; j++) {
      const t = r();
      leak(140 + 1234 * t, 666 - 250 * t + 141 * t * t, 14 + r() * 73, blood);
    }
    tag(14, 1051, 522, 335, ink, 0.8, -0.18);
    return { nora, rain, lies, warning: finish() };
  }, masks);
  for (const [name, img] of Object.entries(art))
    fs.writeFileSync(
      'public/zoneone/assets/graffiti/' + name + '.webp',
      Buffer.from(img, 'base64'),
    );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
