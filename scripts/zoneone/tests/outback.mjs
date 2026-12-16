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
