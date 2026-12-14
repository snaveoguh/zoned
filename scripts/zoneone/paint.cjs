// Offline art source. Run with the 4K ambientCG GraffitiSet001 opacity mask.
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
      blood = '#701d15';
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
    function tag(i, x, y, width, c, opacity, rotate = 0) {
      const t = document.createElement('canvas');
      t.width = t.height = 1024;
      const a = t.getContext('2d');
      a.drawImage(
        mask,
        (i % 4) * 1024,
        Math.floor(i / 4) * 1024,
        1024,
        1024,
        0,
        0,
        1024,
        1024,
      );
      const pixels = a.getImageData(0, 0, 1024, 1024);
      for (let j = 0; j < pixels.data.length; j += 4)
        pixels.data[j + 3] = pixels.data[j];
      a.putImageData(pixels, 0, 0);
      a.globalCompositeOperation = 'source-in';
      a.fillStyle = c;
      a.fillRect(0, 0, 1024, 1024);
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
          Math.floor((p.data[j] * (0.63 + r() ** 1.6 * 0.4)) / 24) * 24;
      g.putImageData(p, 0, 0);
      const file = canvas.toDataURL('image/webp', 0.8).split(',')[1];
      g.clearRect(0, 0, w, h);
      return file;
    }
    // Tiers of old paint and over-writing. Every large mark is an atlas crop.
    tag(4, 91, -86, 865, '#41413b', 0.64, 0.045);
    tag(1, 885, -45, 575, ink, 0.93, 0.078);
    tag(14, 63, 128, 605, '#6e261b', 0.86, 0.055);
    tag(15, 734, 241, 516, ash, 0.91, -0.08);
    tag(11, 1189, 344, 289, ink, 0.92, -0.11);
    // One pass with an almost-empty marker, squeezed in below the throw-up.
    const plea =
      'M340 508Q341 630 370 533L380 591L399 510 M406 532L401 594 M434 523L427 605 M397 565L443 555 M480 524L451 536L446 595L485 586M445 564L470 555 M494 529L492 590M487 537C531 498 552 530 497 554L538 591 M575 515L545 528L541 588L582 581M538 552L565 542 M632 509L620 578 M680 507C574 555 746 540 643 580 M728 591L734 500L766 573L778 485 M819 498C780 481 763 607 811 558Q845 495 806 500 M846 489L837 568M830 503C888 462 895 517 844 520L889 565 M894 581L933 479L945 568 M891 540L963 522 M972 498Q1034 440 997 514L987 540 M983 562L982 566';
    stroke(plea, ink, 6, 4);
    g.save();
    g.translate(1, 2);
    g.globalAlpha = 0.44;
    stroke(plea, ink, 3);
    g.restore();
    const nora = finish();
    tag(0, 1100, 183, 361, ink, 0.62, -0.05);
    tag(10, 33, 354, 333, '#5b1d14', 0.77, 0.14);
    line('THE HAZE IS IN THE RAIN', 146, 171, 1176, 116, ink, 8, -0.068);
    line(
      'BOIL IT. FILTER IT. DONT TRUST IT',
      180,
      332,
      939,
      76,
      ink,
      7,
      -0.035,
    );
    for (let n = 0; n < 19; n++) {
      const x = 401 + Math.floor(n / 4) * 133 + (n % 4) * 24;
      stroke(
        'M' + x + ' ' + (478 + r() * 29) + 'l-13 ' + (81 + r() * 19),
        ink,
        6,
      );
      if (n % 4 === 3) stroke('M' + (x - 101) + ' 544l133 -43', blood, 9);
    }
    const rain = finish();
    tag(8, 60, -12, 616, ink, 0.87, 0.056);
    tag(6, 578, -130, 839, '#36322b', 0.56, -0.02);
    tag(13, 1023, 177, 479, ink, 0.93, 0.032);
    tag(2, 35, 308, 380, ash, 0.7, -0.07);
    line('AGENDA 33', 464, 372, 498, 77, ink, 8, 0.01);
    stroke('M428 475L1001 354', blood, 7);
    stroke(
      'M633 438L601 586L709 543 M750 428L702 575M831 444Q741 450 785 492Q721 575 806 535M903 433C716 503 1009 434 818 546',
      blood,
      13,
      7,
    );
    const lies = finish();
    tag(7, 690, -56, 738, ink, 0.88, 0.078);
    tag(3, 94, 222, 459, '#401f18', 0.78, -0.03);
    tag(5, 93, -47, 519, ink, 0.78, -0.07);
    line('THEY ARE NOT', 516, 446, 611, 74, ink, 8, -0.037);
    line('SAVING US', 576, 533, 484, 83, ink, 10, -0.022);
    tag(15, 1146, 362, 301, '#68251b', 0.86, 0.077);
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
