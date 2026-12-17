// All dimensions are metres. Keep the space under each relic walkable.
// The palette is scene-linear so the small hot details bloom before tone mapping.
const { sin, cos, PI } = Math;
const turn = 2 * PI;
const ink = [.019, .024, .042], brass = [.52, .23, .063];

export function relic(kind, seed, add) {
  const phase = seed * turn;
  const y = 11 + 2 * seed;
  const ring = (height, size, color, pitch, yaw = 0) =>
    add('ring', 0, height, 0, size, size, size, color, pitch, yaw);

  switch (kind) {
    case 0: {
      // Tide clock. An eclipsed moon and its copper meridian suspended
      // inside a broken equatorial dial. A chain of droplets falls upwards.
      const ice = [.21, 2.1, 3.6], bronze = [.12, .28, .29];
      add('orb', 0, y, 0, 5, 5, 5, ink);
      ring(y, 5.26, ice, 0, phase);
      ring(y, 8.6, brass, .2, phase + .9);
      ring(y, 10.8, bronze, -.82, phase);
      ring(y, 11.1, ice, -.82, phase);
      ring(y, 13.5, brass, PI / 2);
      for (let i = 0; i < 24; i++) {
        if ((i + Math.floor(seed * 16)) % 11 < 2) continue;
        const a = phase + turn * i / 24;
        const major = i % 3 === 0;
        add('box', 6.74 * cos(a), y, 6.74 * sin(a),
          major ? 2.6 : 1.2, major ? .46 : .22, .23, major ? ice : bronze, 0, -a);
      }
      for (let i = 0; i < 8; i++) {
        const size = .16 + i * .067;
        add('orb', .32 * sin(phase + i), 3.7 + i * .64, .32 * cos(phase + i),
          size, size * 1.3, size, ice);
      }
      break;
    }
    case 1: {
      // Halite cathedral. Two mirrored fans of rose crystals expose a
      // bright horizontal fracture between their sawn ends.
      const rose = [.86, .18, .29], milk = [1.05, .59, .53], fire = [4, .36, .14];
      ring(y, 12.6, fire, PI / 2);
      add('orb', 0, y, 0, 3.8, 3.8, 3.8, fire);
      for (let i = 0; i < 12; i++) {
        const a = phase + turn * i / 12;
        const u = cos(a), v = sin(a);
        const h = 2.2 + 2.1 * (1 + sin(i * 8.1 + phase));
        const tilt = .16 + .21 * (1 + cos(3 * a));
        const r = 3.1 + h * .5 * sin(tilt);
        for (const sign of [-1, 1]) {
          add('box', r * u, y + sign * (1.03 + h * .5 * cos(tilt)), r * v,
            1.04, h, 1.12, i % 3 === 0 ? milk : rose, 0, -a, -sign * tilt);
          add('box', 3 * u, y + sign * .74, 3 * v, 1.08, .15, 1.15,
            fire, 0, -a, -sign * tilt);
        }
      }
      break;
    }
    case 2: {
      // A seed suspended inside a double helix of jade leaves, with a
      // string of gold pollen along each spiral. The canopy opens at the top.
      const light = [2.7, 2.25, .36], jade = [.055, .56, .28], moss = [.014, .19, .11];
      add('orb', 0, y, 0, 2.7, 6.8, 2.7, light);
      ring(y, 8.6, moss, .16, phase);
      for (let i = 0; i < 24; i++) {
        const t = Math.floor(i / 2) / 11;
        const a = phase + (i % 2) * PI + t * turn * (1 + .5 * seed);
        const r = 1.64 + 2.2 * t + 1.04 * sin(PI * t);
        const length = 1.7 + 3.6 * t;
        const h = 4.75 + t * 14;
        add('orb', r * cos(a), h, r * sin(a), length, .38, 1.38,
          i % 3 ? jade : moss, 0, -a, .65 - .48 * t);
        add('orb', .69 * r * cos(a), h - .26, .69 * r * sin(a), .38, .63, .38, light);
      }
      break;
    }
    case 3: {
      // The bellows. A column of molten light is pinched between
      // staggered black vanes. Stray embers drift above the open throat.
      const ember = [4.4, .48, .04], coal = [.09, .036, .033];
      add('orb', 0, 12, 0, 3.8, 15, 3.8, ember);
      for (let i = 0; i < 6; i++) {
        const h = 5 + i * 2.5;
        const r = 2.65 + .35 * Math.abs(i - 2);
        ring(h, r * 2, i % 2 ? ember : brass, PI / 2);
        for (let j = 0; j < 6; j++) {
          const a = phase + i * (.16 + seed * .26) + j * turn / 6;
          add('box', r * cos(a), h, r * sin(a), 1.4, 2.12, r * .83,
            (j + i) % 2 ? coal : ink, 0, -a, .16);
        }
      }
      for (let i = 0; i < 7; i++) {
        const a = phase + i * 2.4;
        add('box', 2 * cos(a), 20 + i * .81, 2 * sin(a), .32, .94, .32, ember, a, a);
      }
      break;
    }
    case 4: {
      // An impossible staircase climbs through an eye and gradually
      // turns upside down. The tread edges turn into a luminous ribbon.
      const lilac = [1.12, .23, 3.7], silk = [.36, .19, .61], blue = [.12, 1.22, 3.35];
      ring(y, 7, lilac, 0, phase);
      ring(y, 5.7, blue, 0, phase);
      add('orb', 0, y, 0, 2.1, 4.86, 2.1, ink);
      add('orb', 0, y, 0, .63, 3.63, 2.29, lilac, 0, phase);
      for (let i = 0; i < 23; i++) {
        const t = i / 22;
        const a = phase + t * turn * 1.17;
        const roll = PI * t, h = 5 + t * 15;
        add('box', 5.48 * cos(a), h, 5.48 * sin(a), 3.8, .41, 1.48,
          i % 4 === 0 ? silk : ink, 0, -a, roll);
        const r = 5.48 + 1.82 * cos(roll);
        add('box', r * cos(a), h + 1.82 * sin(roll), r * sin(a),
          .18, .46, 1.52, i % 4 === 0 ? blue : lilac, 0, -a, roll);
      }
      break;
    }
  }
}
