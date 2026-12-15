import * as T from 'three';
import { CITY_CENTRE } from '../../exterior.js';

// A single continuous citadel, with the optical chamber suspended in an
// open cleft. Model in metres around the axis, +Z facing the west windows.
export function lens(ctx, group) {
  const X = CITY_CENTRE.x,
    Z = CITY_CENTRE.z;
  // The old centre is split between the engine and weather's overlay.
  // Keep both owners intact so disposing transit can restore the old skyline.
  const old = [];
  ctx.scene.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    const atAxis = m.position.x === X && m.position.z === Z;
    const params = m.geometry.parameters;
    const spindle = atAxis && m.position.y === 490 && params?.height === 980;
    const band =
      atAxis && m.position.y === 900 && m.geometry.type === 'TorusGeometry';
    const court =
      m.parent === ctx.exterior.root &&
      m.isInstancedMesh &&
      m.count === 46 &&
      params?.radialSegments === 6;
    if (spindle || band || court) {
      m.visible = false;
      old.push(m);
    }
  });
  const restore = () => {
    for (const mesh of old) mesh.visible = true;
    group.removeEventListener('removed', restore);
  };
  group.addEventListener('removed', restore);

  const structure = new T.Group();
  structure.name = 'Zone 1 · The Lens';
  structure.position.copy(CITY_CENTRE);
  structure.rotation.y = Math.atan2(-X, -Z);
  group.add(structure);
  const glass = 0,
    ceramic = 1,
    carbon = 2,
    amber = 3,
    white = 4,
    optic = 5,
    gold = 6;
  const vertices = [],
    finish = [];
  // All elements share one geometry and shader, including the crown.
  function tri(a, b, c, kind) {
    vertices.push(...a, ...b, ...c);
    finish.push(kind, kind, kind);
  }
  function stitch(a, b, kind) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      tri(a[i], a[j], b[j], kind);
      tri(a[i], b[j], b[i], kind);
    }
  }
  function cap(row, y, x, z, kind, top) {
    const axis = [x, y, z];
    for (let i = 0; i < row.length; i++) {
      const j = (i + 1) % row.length;
      tri(axis, row[top ? i : j], row[top ? j : i], kind);
    }
  }
  // Sections are [elevation, half width, half depth, east offset, front offset].
  // Chamfered corners catch strips of light down the building.
  function loft(rows, kind, round = 0) {
    let prev;
    rows.forEach(([y, w, d, x = 0, z = 0], k) => {
      const row = round
        ? Array.from({ length: round }, (_, j) => {
            const a = (2 * Math.PI * j) / round;
            return [x + w * Math.sin(a), y, z + d * Math.cos(a)];
          })
        : [
            [0.71, 1],
            [1, 0.71],
            [1, -0.71],
            [0.71, -1],
            [-0.71, -1],
            [-1, -0.71],
            [-1, 0.71],
            [-0.71, 1],
          ].map(([u, v]) => [x + w * u, y, z + d * v]);
      if (prev) stitch(prev, row, kind);
      else cap(row, y, x, z, kind, false);
      if (k === rows.length - 1) cap(row, y, x, z, kind, true);
      prev = row;
    });
  }
  const drum = (y, h, r, d, kind) =>
    loft(
      [
        [y, r, d],
        [y + h, r, d],
      ],
      kind,
      24,
    );
  // Descending terraces for the five concentric districts, sharing one plinth.
  for (let j = 0; j < 5; j++) {
    const r = 432 - j * 43,
      y = j * 58;
    if (j === 1) {
      // The flood walk runs through this level on the local +Z axis.
      // Separate the radial basement and upper podium with an open portico.
      drum(58, 4.67, 432, 432, ceramic);
      drum(99, 18, r, r, glass);
    } else drum(y, 59, r, r, glass);
    drum(y + 48, 8, r + 5, r + 5, ceramic);
    drum(y + 49, 2, r + 6, r + 6, amber);
  }
  // An open landing at z=160. The four colonnades leave a clear 48 m
  // approach from the east and frame a view of the Voice's sealed vestibule.
  function pier(x, z, scale) {
    const foot = scale * 1.45;
    loft(
      [
        [62.67, foot, foot, x, z],
        [67, scale, scale, x, z],
        [93, scale, scale, x, z],
        [99, foot, foot, x, z],
      ],
      carbon,
    );
    loft(
      [
        [66, foot * 0.8, foot * 0.8, x, z],
        [66.4, foot * 0.8, foot * 0.8, x, z],
      ],
      gold,
    );
    loft(
      [
        [92, foot * 0.8, foot * 0.8, x, z],
        [92.35, foot * 0.8, foot * 0.8, x, z],
      ],
      white,
    );
    const inward = x - Math.sign(x) * scale;
    loft(
      [
        [68, 0.2, 0.32, inward, z],
        [91, 0.2, 0.32, inward, z],
      ],
      amber,
    );
  }
  for (let i = 0; i < 10; i++) {
    const z = 372 - i * 36;
    for (const sign of [-1, 1]) {
      pier(sign * 30, z, 4);
      if (i > 0) pier(sign * 91, z, 8);
    }
  }
  for (let j = 1; j < 24; j++) {
    const a = (j * Math.PI) / 12;
    if (Math.abs(Math.sin(a)) < 0.33 && Math.cos(a) > 0) continue;
    pier(354 * Math.sin(a), 354 * Math.cos(a), 12);
  }
  loft(
    [
      [62.67, 142, 94, 0, -16],
      [99, 150, 94, 0, -16],
    ],
    ceramic,
  );
  loft(
    [
      [62.67, 39, 6, 0, 79],
      [99, 42, 6, 0, 79],
    ],
    carbon,
  );
  for (const s of [-1, 1]) {
    loft(
      [
        [62.67, 10, 2, s * 10.05, 84],
        [93, 10, 2, s * 10.05, 84],
      ],
      gold,
    );
    loft(
      [
        [62.67, 0.31, 0.45, s * 21.5, 85],
        [95, 0.31, 0.45, s * 21.5, 85],
      ],
      white,
    );
    loft(
      [
        [62.68, 0.32, 170, s * 19, 251],
        [62.705, 0.32, 170, s * 19, 251],
      ],
      amber,
    );
  }
  loft(
    [
      [94, 22, 0.4, 0, 85],
      [95, 22, 0.4, 0, 85],
    ],
    white,
  );
  loft(
    [
      [282, 223, 204],
      [520, 196, 176],
      [812, 146, 145],
      [1070, 123, 105],
      [1180, 98, 79],
      [1238, 60, 62],
    ],
    glass,
  );
  // Swept radial fins follow the taper of the occupied spine. Their tips
  // break the roofline at different heights; each starts in a podium roof.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a);
    const top = 618 + Math.abs(s) * 326 + Math.sin(a * 3) * 76;
    const at = (y, r, w) => [y, w, w, s * r, c * r];
    loft(
      [
        at(164, 270, 61),
        at(451, 222, 54),
        at(top - 88, 188, 38),
        at(top, 163, 11),
      ],
      ceramic,
    );
    loft(
      [
        at(168, 314, 19),
        at(452, 266, 15),
        at(top - 85, 214, 11),
        at(top - 16, 176, 4),
      ],
      carbon,
    );
    loft([at(222, 335, 3), at(451, 282, 3), at(top - 86, 226, 3)], amber);
  }
  // Sky lobbies and transfer decks give a readable rhythm at 3.3 km.
  for (const [y, r, d] of [
    [495, 244, 226],
    [766, 198, 186],
    [985, 156, 140],
    [1129, 143, 128],
  ]) {
    drum(y - 9, 21, r, d, carbon);
    drum(y + 9, 6, r + 2, d + 2, white);
    drum(y + 16, 10, r + 5, d + 5, ceramic);
    drum(y + 29, 4, r, d, gold);
  }
  // Twin blades grow out of the same tower and curl around the aperture.
  // Cant back towards the centre above the lens without closing the slot.
  for (const side of [-1, 1]) {
    const tip = side === 1 ? 1920 : 1776;
    const blade = (y, x, w, d, z = 0) => [y, w, d, side * x, z];
    loft(
      [
        blade(704, 118, 49, 91),
        blade(1060, 142, 59, 86),
        blade(1268, 165, 51, 72),
        blade(1480, 171, 38, 63),
        blade(1612, 150, 32, 50),
        blade(tip - 76, 92, 13, 19),
        blade(tip, 77, 2, 3),
      ],
      glass,
    );
    loft(
      [
        blade(690, 151, 28, 48),
        blade(1000, 184, 30, 43),
        blade(1300, 212, 16, 34),
        blade(1470, 207, 12, 21),
        blade(1580, 178, 8, 12),
      ],
      ceramic,
    );
    loft(
      [
        blade(730, 143, 10, 8, 92),
        blade(1110, 163, 9, 7, 88),
        blade(1450, 188, 7, 6, 61),
        blade(1610, 165, 5, 7, 45),
        blade(tip - 14, 83, 3, 3, 4),
      ],
      gold,
    );
    loft(
      [
        blade(747, 144, 3, 3, 100),
        blade(1110, 164, 3, 3, 95),
        blade(1450, 188, 3, 3, 67),
        blade(1610, 165, 3, 3, 52),
        blade(tip - 15, 83, 2, 2, 6),
      ],
      white,
    );
    // Terraced observatories and split aerials on the outer shoulders.
    for (let k = 0; k < 3; k++) {
      const x = 203 + k * 24,
        high = 1245 - k * 144 + side * 28;
      loft(
        [
          blade(451, x, 28, 35),
          blade(high - 41, x, 17, 23),
          blade(high, x, 9, 15),
        ],
        k === 1 ? ceramic : glass,
      );
      loft([blade(high - 36, x, 19, 26), blade(high - 30, x, 19, 26)], amber);
      loft([blade(high - 6, x, 5, 5), blade(high + 37, x, 2, 2)], ceramic);
      loft([blade(high + 35, x, 2, 2), blade(high + 41, x, 2, 2)], white);
    }
  }
  // The great instrument. Five nested precision arcs lie in the vertical
  // plane, with a physical gap between the optical track and the centre.
  const Y = 1397;
  function ring(radius, width, depth, z, kind, segments = 64) {
    const point = (i, r, t) => {
      const a = (i * Math.PI * 2) / segments;
      return [Math.sin(a) * r, Y + Math.cos(a) * r, z + t];
    };
    let prev;
    for (let i = 0; i <= segments; i++) {
      const row = [
        point(i, radius - width, -depth),
        point(i, radius - width, depth),
        point(i, radius + width, depth),
        point(i, radius + width, -depth),
      ];
      if (prev) stitch(prev, row, kind);
      prev = row;
    }
  }
  ring(149, 16, 41, 0, carbon);
  ring(154, 6, 7, 42, ceramic);
  ring(140, 5, 9, 45, amber);
  ring(127, 3, 15, 21, white);
  ring(105, 3, 8, 0, gold);
  // Radial couplers for the inner mirror, with a longer indexing tooth at
  // every quadrant. The upper and lower forks key into the optical hub.
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    function section(r, w) {
      return [
        [-w, -7],
        [-w, 7],
        [w, 7],
        [w, -7],
      ].map(([u, z]) => [
        Math.sin(a) * r + Math.cos(a) * u,
        Y + Math.cos(a) * r - Math.sin(a) * u,
        z + 14,
      ]);
    }
    const toHub = i % 18 === 0;
    stitch(
      section(toHub ? 12 : 104, 3.4),
      section(138, 5),
      i % 9 === 0 ? white : ceramic,
    );
  }
  loft(
    [
      [Y - 76, 1, 1],
      [Y - 25, 21, 17],
      [Y, 24, 22],
      [Y + 25, 21, 17],
      [Y + 76, 1, 1],
    ],
    optic,
    12,
  );
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('finish', new T.Float32BufferAttribute(finish, 1));
  geo.computeVertexNormals();
  const material = new T.ShaderMaterial({
    uniforms: { sky: { value: ctx.GI.giSky.value[0] } },
    side: T.DoubleSide,
    vertexShader: `
      attribute float finish;
      varying vec3 p,n;
      varying float surface;
      void main(){
        p=position;n=normal;surface=finish;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 sky;
      varying vec3 p,n;
      varying float surface;
      float hash(vec2 id){
        vec3 q=fract(id.xyx*.1031); q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        float daylight=clamp(sky.y*.54,.025,1.);
        float lamps=mix(.63,2.85,daylight);
        vec3 warm=vec3(1.,.52,.196),cold=vec3(.65,.89,1.);
        vec3 normal=normalize(n);
        float key=max(0.,dot(normal,vec3(-.8,.5,.28)));
        float glint=pow(abs(normal.x),5.);
        vec3 c;
        if(surface<.5){
          // Glazing, anodised framing and occupied galleries. Integrate into
          // continuous luminous ribbons when individual windows are subpixel.
          vec2 uv=vec2(abs(normal.x)>.71?p.z:p.x,p.y)/vec2(5.,4.5);
          vec2 size=fwidth(uv);
          float lod=smoothstep(.34,1.6,max(size.x,size.y));
          vec2 cell=fract(uv);
          float pane=step(.12,cell.x)*step(.22,cell.y);
          float lit=step(.67,hash(floor(uv)));
          float bay=hash(vec2(floor(uv.x/4.),floor(uv.y/11.)));
          float rib=smoothstep(.36,.49,abs(fract(uv.x/5.)-.5));
          float belt=1.-smoothstep(.04,.102,abs(fract(uv.y/14.)-.5));
          float windows=mix(pane*lit,.21,lod)*smoothstep(.33,.77,bay);
          c=daylight*vec3(.032,.062,.09)*(.48+key+glint+bay*.58);
          c+=daylight*vec3(.24,.24,.2)*rib*(.3+key);
          c+=lamps*(windows*mix(warm,cold,step(.56,bay))*.43+belt*vec3(.14,.09,.05));
        } else if(surface<1.5){
          c=vec3(.84,.84,.78)*daylight*(.19+.5*key+.21*glint);
        } else if(surface<2.5){
          c=vec3(.018,.028,.042)*daylight;
        } else if(surface<3.5)c=warm*lamps*1.84;
        else if(surface<4.5)c=cold*lamps*1.5;
        else if(surface<5.5)c=vec3(7.,4.1,1.1)*lamps;
        else c=vec3(.73,.36,.09)*daylight*(.45+key+glint);
        // Porcelain paving, brushed reveals and amber bounce in the arcade.
        if(p.y>62.5 && p.y<100. && surface<2.5){
          if(abs(normal.y)>.8){
            vec2 tiles=p.xz/vec2(3.,6.);
            vec2 joint=min(fract(tiles),1.-fract(tiles));
            vec2 grout=smoothstep(vec2(0.),vec2(.012)+fwidth(tiles),joint);
            float mottling=.92+.11*hash(floor(tiles));
            c*=mottling*(.38+.62*grout.x*grout.y);
            float runner=exp(-abs(abs(p.x)-19.)*.51);
            float arch=exp(-abs(abs(p.x)-25.)*.12)*pow(.5+.5*cos((p.z-12.)*.17453),4.);
            c+=lamps*(runner*warm*.16+arch*cold*.12);
          }else{
            float ribs=step(.8,fract((p.x+p.z)*.5));
            c*=.53+.47*ribs;
            c+=warm*.057*exp(-abs(p.y-69.)*.13);
          }
        }
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.name = 'Lens · optical tower';
  structure.add(mesh);
}
