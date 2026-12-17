import * as T from 'three';
import { tailor } from '../lens-lobby/commuters.js';

// Warm task lamp above the till, cool light on cheeks from the opposite
// shop, the sign above the canopy catching on cloth edges. No extra lights.
function lamp() {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { side: { value: 1 }, dye: { value: new T.Color() } },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 surface, front, pigment;
      uniform vec3 dye;
      void main(){
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 p=modelMatrix*vec4(transformed,1.);
        surface=mat3(modelMatrix)*objectNormal;
        front=cameraPosition-p.xyz;
        pigment=mix(color*(.48+dye*1.6)+.06*dye,color,smoothstep(1.46,1.58,position.y));
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 surface,front,pigment;
      uniform float side;
      void main(){
        vec3 n=normalize(surface);
        vec3 ice=vec3(.045,1.27,1.83),pink=vec3(1.8,.041,.34);
        vec3 signLight=side>0.?pink:ice;
        vec3 bounce=side>0.?ice:pink;
        float spot=max(0.,dot(n,vec3(-.3,.69,-.64*side)));
        float rim=pow(1.-clamp(dot(n,normalize(front)),0.,1.),3.);
        float strip=max(0.,dot(n,vec3(.8,.4,.44*side)));
        vec3 key=vec3(.23,.18,.27)+vec3(2.4,1.48,.78)*spot;
        key+=signLight*(.1+strip)+bounce*.48*max(0.,-side*n.z);
        gl_FragColor=vec4(pigment*key+rim*(.025+strip*.52)*signLight,1.);
      }`,
  });
}

const dyes = [0x2d5370, 0x753524, 0x47655d, 0xe48342, 0x8e436f, 0x916cbd];
function attend(person, shop, view, time) {
  const { actor, parts: b } = person;
  const { id, x, side } = shop;
  const phase = time * (0.86 + 0.07 * (id % 5)) + id * 11;
  const dx = (x - view.x) * side;
  const attention = 1 - T.MathUtils.smoothstep(shop.d2, 4, 39);
  const greet = attention * Math.max(0, Math.sin(phase)) ** 3;
  const glance = Math.atan2(dx, Math.max(1, 6.78 - side * view.z)) * attention;
  actor.visible = true;
  actor.material.uniforms.side.value = side;
  actor.material.uniforms.dye.value.setHex(dyes[(id * 5) % dyes.length]);
  actor.position.set(x, 0.18, 6.79 * side);
  actor.rotation.y = side > 0 ? Math.PI : 0;
  actor.scale.set(0.84 + 0.045 * (id % 5), 0.89 + 0.025 * (id % 6), 0.89);
  b.Pelvis.position.set(
    0.023 * Math.sin(phase),
    0.922 + 0.005 * Math.cos(phase * 2.4),
    0,
  );
  b.Spine.rotation.set(
    0.09 + 0.065 * Math.sin(phase),
    glance * 0.27 + 0.16 * Math.sin(phase * 1.12),
    0.05 * Math.cos(phase),
  );
  b.Skull.rotation.set(
    0.26 * (1 - attention) + 0.1 * greet * Math.sin(phase * 6),
    glance * 0.57 + 0.16 * Math.sin(phase * 1.7),
    0.06 * Math.sin(phase * 1.3),
  );
  // Sorting with the off hand; occasionally raise a hand to a visitor.
  for (const s of [-1, 1]) {
    const k = s > 0 ? 'R' : 'L',
      reach = Math.sin(phase * 2.6 + s),
      wave = s === (id % 2 ? 1 : -1) ? greet : 0;
    b[k + 'Shoulder'].rotation.set(
      -0.44 - 0.17 * reach - wave * 0.35,
      0.14 * reach,
      s * (0.26 + 0.28 * wave),
    );
    b[k + 'Elbow'].rotation.set(
      -0.68 - 0.18 * Math.cos(phase * 2.6 + s) - wave * 1.56,
      0,
      s * wave * 0.25,
    );
    b[k + 'Wrist'].rotation.set(
      -0.15,
      s * 0.17 * reach,
      0.45 * wave * Math.sin(phase * 10),
    );
  }
}

export function vendors(ctx, root, stalls) {
  const pools = [[], [], [], []],
    position = new T.Vector3(),
    counts = new Uint8Array(4);
  let closed = false,
    source,
    clone,
    next = 0;
  function release(scene) {
    scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
        o.skeleton?.dispose();
      }
    });
  }
  async function load() {
    const [{ GLTFLoader }, { MeshoptDecoder }, utils] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
      import('three/addons/utils/SkeletonUtils.js'),
    ]);
    clone = utils.clone;
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    if (closed) release(scene);
    else source = scene;
  }
  if (typeof window !== 'undefined')
    load().catch((e) => console.warn('Night market staff unavailable', e));
  function place(person) {
    const actor = person.actor;
    actor.name = 'Night Swim vendor';
    actor.layers.set(ctx.layers.EXTERIOR);
    actor.castShadow = actor.receiveShadow = false;
    root.add(actor);
    return person;
  }
  return {
    update(time) {
      if (source) {
        pools[next].push(place(tailor(source, null, next, lamp())));
        if (++next === 4) {
          release(source);
          source = null;
        }
      }
      if (!next) return;
      for (const pool of pools)
        for (const { actor } of pool) actor.visible = false;
      counts.fill(0);
      root.worldToLocal(position.copy(ctx.camera.position));
      for (const shop of stalls)
        shop.d2 =
          (shop.x - position.x) ** 2 + (shop.side * 6.79 - position.z) ** 2;
      stalls.sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < Math.min(6, stalls.length); i++) {
        const shop = stalls[i];
        if (shop.d2 > 26 ** 2) break;
        const style = shop.id % 4,
          pool = pools[style];
        if (!pool.length) continue;
        const index = counts[style]++;
        if (!pool[index]) {
          const actor = clone(pool[0].actor);
          actor.material = lamp();
          pool.push(
            place({
              actor,
              parts: Object.fromEntries(
                actor.skeleton.bones.map((b) => [b.name, b]),
              ),
            }),
          );
        }
        attend(pool[index], shop, position, time);
      }
    },
    dispose() {
      closed = true;
      if (source) release(source);
      for (const pool of pools) {
        pool[0]?.actor.geometry.dispose();
        for (const { actor } of pool) {
          actor.removeFromParent();
          actor.skeleton.dispose();
          actor.material.dispose();
        }
      }
    },
  };
}
