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
    const brass = '#e7ab49',
      aqua = '#73d7c3',
      teal = '#197e77',
      navy = '#102127',
      red = '#f5401e';
    g.save();
    g.transform(0.86, 0, 0, 0.94, 0, 15);
    const hair =
      'M66 589Q174 517 139 404Q111 317 172 211C217 124 327 87 431 163Q466 195 470 248L477 265L469 283L504 331L479 345L481 358L471 369L473 378L465 383Q468 415 452 420L390 417L390 464Q414 485 515 524L489 618L130 629L229 524Q173 562 66 589Z';
    // The sun and stencil are deliberately out of register.
    for (let i = 0; i < 11; i++)
      burst(154 + r() * 314, 106 + r() * 384, i % 2 ? red : ink);
    dot(330, 295, 236, red);
    stroke('M136 410A234 234 0 1 1 510 444', brass, 5);
    for (let i = 0; i < 90; i++) {
      const t = r() * 6.28;
      stroke(
        'M' +
          (330 + 235 * Math.sin(t)) +
          ' ' +
          (295 + 235 * Math.cos(t)) +
          'l-7 13',
        red,
        r() * 4,
      );
    }
    for (let i = 0; i < 33; i++)
      leak(161 + r() * 290, 379 + r() * 87, 65 + r() * 214, i % 5 ? ink : red);
    fill(hair, ink);
    fill(
      'M302 215L330 175Q391 163 434 201L456 233L463 258L457 277L491 328L457 329L469 346L448 359L466 368L453 373L461 392Q454 412 432 406L379 397L359 392L288 334L340 388L353 431L310 469L259 470L313 432L312 378L264 332L262 282Q335 298 358 211L347 260Q400 217 395 181L348 214L379 166Z',
      ash,
    );
    fill(
      'M275 320L304 311L295 292L354 325L385 378L352 365L390 396L342 368ZM265 476L350 451L301 502L367 467L318 527L219 573L250 536L202 542Z',
      teal,
    );
    fill(
      'M365 250L411 235L446 248L458 247L444 257L411 249ZM385 264L429 263L456 276L423 289L397 280L378 283L391 275ZM447 286L464 323L438 331L473 334L458 317ZM429 354L451 346L471 350L449 354L438 360L462 363L448 367Z',
      ink,
    );
    fill('M406 273L441 274L416 281Z', ash);
    dot(425, 274, 7, ink);
    dot(428, 273, 1.8, ash);
    stroke('M425 292L417 323L424 307L419 357', red, 3);
    fill(
      'M234 306Q218 261 254 285L270 338L242 323L258 316L250 297L234 288Z',
      ash,
    );
    for (let i = 0; i < 21; i++) {
      g.save();
      g.translate(i * 2, r() * 12);
      stroke(
        'M67 535Q129 479 147 361Q156 160 334 129Q242 171 219 242',
        i % 4 ? ink : brass,
        1 + r() * 3,
      );
      g.restore();
    }
    fill('M93 499L126 316L158 222L94 368L124 330L51 527L113 420L65 555Z', ink);
    stroke(
      'M98 525Q198 444 185 283Q193 204 267 182M217 506Q279 459 281 374M234 338Q214 327 211 378Q220 437 246 391Q255 371 240 347',
      brass,
      5,
    );
    // A half-tone shadow across the cheek
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 7; j++) {
        if (i + j < 12) dot(331 + i * 8 - j * 2, 293 + j * 7, 3 - 0.2 * i, ink);
      }
    tag(1, 82, 440, 226, ash, 0.89, -0.22);
    g.restore();
    g.save();
    g.transform(0.889, 0, 0, 1, 156, 0);
    tag(14, 1014, 61, 410, ink, 0.67, -0.06);
    const word = [
      'M377 352L575 239L647 238L650 400L683 275L651 276L776 192L705 384L729 362L655 536L606 553L571 389L550 487L574 473L537 545L371 638L464 514L422 524L505 440L553 321L407 408L468 333Z',
      'M687 419Q702 290 820 237L880 226L859 248Q974 244 876 427L908 392Q807 569 714 531L659 547L688 496ZM762 449Q826 416 844 315Q800 318 762 449Z',
      'M877 334L934 251L1151 183L1104 224Q1205 257 1034 385L1150 544L1182 545L1222 605L1018 543L1044 528L975 415L947 519L965 513L839 570L938 309ZM1002 298L986 366Q1132 269 1002 298Z',
      'M1070 463L1141 390L1143 370L1172 356L1337 155L1335 248L1362 226L1294 425L1450 373L1420 420L1463 411L1212 576L1232 512L1193 534L1231 458L1181 462L1156 514L1096 498L1110 458ZM1205 407L1252 389L1277 310Z',
    ];
    const wings = [
      'M369 570L575 513L445 577L405 622L578 547L545 588L826 520L777 563L1063 487L1004 546L1432 479L1357 543L1370 526L1213 591L1265 551L915 624L957 577L584 649L660 602L275 697L385 633L333 637Z',
      'M552 332L490 225L623 256L554 267L581 284ZM645 355L754 267L711 283L887 194L824 263L885 246L766 296L757 288L594 402Z',
      'M1136 307L1283 171L1208 192L1361 102L1304 119L1429 80L1357 195L1362 156Z',
    ];
    for (let i = 0; i < 42; i++)
      dot(513 + r() * 780, 308 + r() * 163, 28 + r() * 67, i % 4 ? navy : red);
    for (let i = 0; i < 12; i++)
      burst(520 + r() * 785, 201 + r() * 330, i % 3 ? ink : red);
    for (let i = 0; i < 43; i++)
      leak(448 + r() * 815, 418 + r() * 87, 33 + r() * 203, i % 3 ? ink : teal);
    const all = wings.concat(word);
    for (let j = 0; j < 2; j++) {
      g.save();
      g.translate(-17, 21);
      for (const p of all) {
        stroke(p, j ? ink : red, j ? 35 : 49, 2);
        fill(p, ink);
      }
      g.restore();
    }
    const grad = g.createLinearGradient(0, 232, 24, 527);
    [
      [0, ash],
      [0.3, aqua],
      [0.52, '#398c85'],
      [0.53, '#14444b'],
      [0.68, teal],
      [1, aqua],
    ].forEach(([t, c]) => grad.addColorStop(t, c));
    for (const p of all) {
      stroke(p, ink, 19);
      fill(p, word.includes(p) ? grad : brass);
      g.save();
      g.clip(new Path2D(p), 'evenodd');
      stroke(p, ash, 7);
      for (let k = 0; k < 160; k++) {
        const x = 348 + r() * 1060,
          y = 242 + r() * 311;
        if (k % 4) dot(x, y, r() ** 3 * 9, k % 3 ? navy : ash);
        else fill('M' + x + ' ' + y + 'l68 -18l-78 24Z', k % 3 ? navy : red);
      }
      g.restore();
    }
    fill(
      'M508 427L570 309L559 369L584 358L546 380ZM653 440L698 298L668 424L711 371ZM721 453Q765 490 841 418L775 489L745 478L734 510ZM912 459L954 347L947 392L972 378ZM1101 547L1012 437L1059 529ZM1247 466L1291 296L1284 373L1305 348Z',
      navy,
    );
    stroke(
      'M512 297L584 255L635 251M717 376Q732 296 817 258M914 304L941 265L1085 217M1189 351L1322 195',
      ash,
      6,
      4,
    );
    for (const [x, y] of [
      [586, 251],
      [808, 261],
      [1080, 219],
      [1222, 444],
      [539, 542],
    ]) {
      g.save();
      g.translate(x, y);
      fill('M-52 17L-5 -1L8 -37L4 -5L52 -14L5 3L-11 46L-5 6Z', ash);
      g.restore();
    }
    const flourish =
      'M420 191Q607 53 942 91L858 111L1087 76M673 262Q813 197 1131 161';
    stroke(flourish, ink, 7, 5);
    const plea =
      'M484 117Q464 280 528 148Q506 256 564 106 M572 126L539 222M591 115L566 214M547 180L600 149 M663 123Q597 123 602 154Q607 171 643 149Q544 226 650 190 M678 116L650 208M658 141C713 80 784 128 667 162L785 228 M792 112Q717 127 745 154L777 142Q698 209 796 181 M856 98L823 196M819 125L899 86M796 198L865 173 M944 98C810 114 1044 169 851 192';
    stroke(plea, ink, 22, 7);
    stroke(plea, ash, 10);
    stroke(
      'M1348 230C1431 96 1541 259 1410 305L1375 371M1363 389L1356 405',
      ink,
      34,
      9,
    );
    stroke(
      'M1348 230C1431 96 1541 259 1410 305L1375 371M1363 389L1356 405',
      ash,
      15,
    );
    tag(15, 1110, 487, 268, red, 0.96, -0.04);
    stroke(
      'M902 671Q1269 558 1109 650Q1234 588 1284 595M258 669L392 613M198 695L368 623',
      ink,
      6,
    );
    g.restore();
    // Chips follow uneven plaster seams through all layers of the piece.
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 90; i++) {
      let x = r() * w,
        y = r() * h;
      for (let j = 0; j < 32; j++) {
        x += r() * 3 - 1.3;
        y += r() * 3;
        g.globalAlpha = r() * 0.72;
        dot(x, y, 0.45 + r() ** 6 * 5, ink);
      }
    }
    g.restore();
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
    stroke(
      'M170 609C139 657 135 695 181 683Q213 675 170 609 M230 581Q185 694 245 672Q272 666 230 581 M292 595Q250 672 297 669Q330 651 292 595',
      ink,
      7,
    );
    stroke('M104 709L322 571', blood, 11, 6);
    tag(1, 1177, 508, 232, ink, 0.92, 0.01);
    const rain = finish();
    tag(5, 891, 17, 521, ink, 0.38, 0.04);
    tag(10, 35, 160, 448, ink, 0.6, 0.04);
    line('AGENDA 33', 211, 125, 1158, 191, ink, 19, 0.024);
    stroke('M167 150L1374 285M1426 112L175 344', blood, 14, 6);
    for (let j = 0; j < 12; j++) burst(295 + r() * 987, 220 + r() * 328, ink);
    for (let j = 0; j < 28; j++)
      leak(360 + r() * 789, 407 + r() * 61, 70 + r() * 194, ink);
    stroke('M410 505Q770 428 1118 422', ink, 191, 26);
    // Four successive gestures over the crossed-out announcement.
    const accusation =
      'M561 300Q499 283 414 469C252 737 355 557 698 520M710 304Q595 492 593 559M572 391L858 269M432 601L704 527M1050 254C940 252 736 307 773 388Q814 425 953 339C722 383 597 685 1051 463M1230 241C1150 158 896 369 1035 370C1389 371 1123 557 868 558';
    stroke(accusation, ink, 78, 33);
    stroke(accusation, brass, 33, 15);
    g.save();
    g.translate(-12, 11);
    stroke(accusation, '#fae063', 9);
    g.restore();
    stroke(
      'M304 315L312 216L365 271L421 162L410 300L276 354M1204 311L1332 161M1238 351L1347 276',
      ink,
      24,
      14,
    );
    stroke(
      'M304 315L312 216L365 271L421 162L410 300L276 354M1204 311L1332 161M1238 351L1347 276',
      brass,
      11,
    );
    tag(1, 72, 319, 299, ink, 0.79, 0.09);

    stroke('M233 692Q510 581 1238 599L1004 653', '#ffc43a', 16, 11);
    tag(1, 1129, 407, 332, blood, 0.94, -0.22);
    const lies = finish();
    tag(10, 88, 322, 454, ink, 0.37, -0.11);
    tag(14, 846, 49, 536, red, 0.46, 0.14);
    line('THEY ARE NOT', 189, 157, 1197, 162, ink, 12);
    // The Lens with a severed iris.
    g.save();
    g.translate(748, 284);
    g.rotate(-0.038);
    fill('M-214 42Q-8 -149 202 29Q-36 159 -214 42Z', ink);
    fill('M-148 28Q-6 -83 141 27Q-34 112 -148 28Z', ash);
    dot(0, 14, 61, ink);
    dot(3, 15, 35, red);
    dot(3, 15, 22, ink);
    dot(-12, -2, 9, ash);
    stroke('M-125 98L127 -48M-181 117L145 -56', red, 12, 8);
    g.restore();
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
