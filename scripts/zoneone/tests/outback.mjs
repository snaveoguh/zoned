import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Mirror index.html's import map without installing another Three build.
const base = new URL('../../../public/zoneone/vendor/', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`
  export function resolve(id,ctx,next){
    if(id==='three')return next('${base}three.module.min.js',ctx);
    if(id.startsWith('three/addons/'))return next('${base}'+id.slice(6),ctx);
    return next(id,ctx);
  }
`),
);
const { paths } =
  await import('../../../public/zoneone/js/features/outback/trail.js');
test('Kilima has wide alternate paths with shared meeting points', () => {
  for (const s of [23, 130, 138, 243, 260])
    assert.deepEqual(paths(s), [5, 5, 5]);
  for (const s of [78, 191]) {
    const [a, b, c] = paths(s);
    assert.ok(b - a > 23 && c - b > 23);
  }
  for (let s = 0; s <= 263; s++) {
    const [a, b, c] = paths(s);
    assert.ok(-69 < a && a <= b && b <= c && c < 79);
  }
});

test('the live map tracks off-road movement and the stolen purse', async () => {
  const { valleyMap } =
    await import('../../../public/zoneone/js/features/outback/map.js');
  const nodes = [];
  const panel = {
    svg: { append: (n) => nodes.push(n) },
    footer: {},
    b: {},
    querySelector(name) {
      return this[name];
    },
  };
  globalThis.document = {
    createElementNS(_, kind) {
      return {
        kind,
        setAttribute(k, v) {
          this[k] = v;
        },
      };
    },
  };
  try {
    const paint = valleyMap(panel, [{ x: 12, z: -20, w: 7, d: 5 }]);
    const state = { money: 4, trailTrade: { chase: 1 } };
    const player = { pos: { x: -45, z: -72 }, yaw: 0 };
    paint({ state, player });
    assert.equal(nodes.filter((n) => n.kind === 'polyline').length, 3);
    assert.match(nodes.at(-1).transform, /translate\(-45 -72\)/);
    assert.match(panel.footer.textContent, /purse/);
    player.pos.x = 60;
    state.trailTrade = { chase: 2, first: 2, second: 1 };
    paint({ state, player });
    assert.match(nodes.at(-1).transform, /translate\(60 -72\)/);
    assert.match(panel.footer.textContent, /Nori/);
  } finally {
    delete globalThis.document;
  }
});

test('market goods and moving well keep the central path clear', async () => {
  const { stalls } =
    await import('../../../public/zoneone/js/features/outback/market.js');
  const { well } =
    await import('../../../public/zoneone/js/features/outback/well.js');
  const T = await import('three');
  const batches = [[], [], [], [], []];
  function add(shape, c, x, y, z, w, h, d) {
    assert.ok([x, y, z, w, h, d].every(Number.isFinite));
    if (y - h / 2 < 2) assert.ok(x + w / 2 < 4 || x - w / 2 > 6);
    batches[shape].push({
      matrix: new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
    });
  }
  stalls(add);
  const turn = well(add);
  const meshes = batches.map(
    (a) =>
      new T.InstancedMesh(
        new T.BoxGeometry(),
        new T.MeshBasicMaterial(),
        a.length,
      ),
  );
  turn(meshes, batches, 0);
  const before = meshes[1].instanceMatrix.array.slice();
  turn(meshes, batches, 1);
  assert.notDeepEqual(before, meshes[1].instanceMatrix.array);
  assert.ok(meshes[1].instanceMatrix.array.every(Number.isFinite));
});

test('sun clock uses one batch and leaves the roof exit open', async () => {
  const Three = await import('three');
  const { sunhouse } =
    await import('../../../public/zoneone/js/features/outback/sunhouse.js');
  const root = new Three.Group();
  const dispose = sunhouse({ mats: { rust: { map: null } } }, root);
  assert.equal(root.children.length, 1);
  const exit = new Three.Raycaster(
    new Three.Vector3(2, 3.3, 7),
    new Three.Vector3(-1, 0, 0),
    0,
    4,
  );
  assert.equal(exit.intersectObject(root, true).length, 0);
  const dial = new Three.Raycaster(
    new Three.Vector3(5, 4.25, -10),
    new Three.Vector3(0, 0, 1),
    0,
    6.4,
  );
  assert.ok(dial.intersectObject(root, true).length);
  dispose();
  assert.equal(root.children.length, 0);
});

test('Kilima upper rooms block movement and support landings at the rendered roof height', async () => {
  const T = await import('three');
  const { Player } = await import('../../../public/zoneone/js/player.js');
  const { settlement } =
    await import('../../../public/zoneone/js/features/outback/settlement.js');
  const root = new T.Group();
  root.position.y = 59.96;
  const ctx = {
    params: new URLSearchParams(),
    mats: { wallPaint: {}, rust: {} },
    layers: { DYNAMIC: 1 },
  };
  const noop = () => {};
  const grass = {
    beginPath: noop,
    moveTo: noop,
    quadraticCurveTo: noop,
    stroke: noop,
    lineTo: noop,
  };
  globalThis.document = { createElement: () => ({ getContext: () => grass }) };
  let village;
  try {
    village = settlement(ctx, root);
  } finally {
    delete globalThis.document;
  }
  const p = Object.create(Player.prototype);
  p.col = village.solids;
  const boxes = root.getObjectByName('Salt works').children[0];
  const matrix = new T.Matrix4();
  let rooms = 0,
    towers = 0,
    balconies = 0;
  const near = (a, b) => Math.abs(a - b) < 1e-5;
  for (let i = 0; i < boxes.count; i++) {
    boxes.getMatrixAt(i, matrix);
    const { x, y, z } = new T.Vector3()
      .setFromMatrixPosition(matrix)
      .add(root.position);
    const size = new T.Vector3().setFromMatrixScale(matrix);
    if (near(size.y, 0.169) && near(size.x, 1.89)) {
      const deck = p.col.find(
        (b) =>
          near(b.max.y, y + size.y / 2) &&
          b.containsPoint(new T.Vector3(x, y, z)),
      );
      assert.ok(deck && near(deck.min.y, y - size.y / 2));
      assert.ok(deck.min.y > root.position.y + 1.8);
      balconies++;
      continue;
    }
    let top;
    if (near(size.y, 2.62) && size.x > 2) {
      rooms++;
      top = y + 1.433;
    } else if (near(size.y, 2.94) && near(size.x, 1.68)) {
      towers++;
      top = y + 1.75;
    } else continue;
    const feet = new T.Vector3(x, top, z);
    assert.ok(near(p._ground(feet, top + 0.5), top));
    const body = new T.Vector3(x, y, z + size.z / 2 + 0.05);
    p._blocked(body, y, y + 1.7);
    assert.ok(near(body.z, z + size.z / 2 + 0.26));
    assert.ok(
      p.col.some(
        (b) =>
          b.mantle &&
          near(b.max.y, top) &&
          b.containsPoint(new T.Vector3(x, y, z)),
      ),
    );
  }
  assert.ok(rooms > 0 && towers > 0 && balconies === rooms);
  village.dispose();
});
