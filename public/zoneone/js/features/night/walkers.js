import * as T from 'three';
import { tailor } from '../lens-lobby/commuters.js';
import { armSwing, cycle, solveLeg } from '../player/gait.js';

// The four tailored cuts share geometry. Every active skeleton has an
// independent stride, dye and silhouette from its street identity.
function coat() {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { dye: { value: new T.Color() }, trim: { value: new T.Color() } },
    vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    varying vec3 n,eye,base;
    uniform vec3 dye,trim;
    void main(){
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      n=mat3(modelMatrix)*objectNormal;
      vec4 world=modelMatrix*vec4(transformed,1.);
      eye=cameraPosition-world.xyz;
      float brightness=max(max(color.r,color.b),color.g);
      float garment=1.-smoothstep(1.44,1.56,position.y);
      vec3 dyed=color*(.48+1.6*dye)+.065*dye;
      vec3 reflective=trim*.85+color*.36;
      base=mix(color,mix(dyed,reflective,smoothstep(.68,.98,brightness)),garment);
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader: `
    varying vec3 n,eye,base;
    void main(){
      vec3 N=normalize(n);
      float left=max(0.,dot(N,vec3(.34,.59,-.73)));
      float right=max(0.,dot(N,vec3(-.39,.47,.79)));
      float edge=1.-clamp(dot(N,normalize(eye)),0.,1.);
      vec3 light=vec3(.27,.32,.45)+left*vec3(.24,1.2,1.65)+right*vec3(1.9,.31,.68);
      vec3 rim=mix(vec3(.025,.45,.72),vec3(.96,.085,.29),smoothstep(-.35,.35,N.z));
      vec3 c=base*light+rim*(.03+.72*edge*edge*edge)*(.16+left+right);
      gl_FragColor=vec4(c,1.);
    }`,
  });
}

function pose({ actor, parts: b }, a, time) {
  const move = a.talk ? 0 : 1;
  const phase =
    ((time - a.delay) * Math.abs(a.speed) * Math.PI) / (0.614 * actor.scale.z) +
    a.offset;
  const t = time + a.profile.id;
  const height = 0.917 - 0.038 * move * Math.sin(phase) ** 2;
  b.Pelvis.position.set(0.015 * move * Math.cos(phase), height, 0);
  b.Spine.rotation.set(
    0.045 + 0.045 * move + 0.016 * Math.sin(t * 1.5),
    0.1 * move * Math.sin(phase),
    0.019 * Math.cos(t),
  );
  b.Skull.rotation.set(
    a.talk ? 0.095 * Math.sin(6 * t) : -0.035,
    0.26 * move * Math.sin(0.57 * t),
    0.016 * Math.sin(t),
  );
  for (const side of [-1, 1]) {
    const k = side > 0 ? 'R' : 'L';
    const [reach, lift] = cycle(phase + (side === 1 ? 0 : Math.PI), 0);
    const { hip, knee, roll } = solveLeg(
      height - 0.074 - lift * 0.089 * move,
      side * 0.01,
      0.307 * reach * move,
    );
    b[k + 'Hip'].rotation.set(hip, 0, roll);
    b[k + 'Knee'].rotation.x = knee;
    b[k + 'Ankle'].rotation.x = -hip - knee;
    const swing = armSwing(phase, side, move, 0, 1);
    const gesture = a.talk && side > 0;
    b[k + 'Shoulder'].rotation.set(
      gesture ? -0.45 : swing.shoulder * 0.8,
      0,
      side * (gesture ? 0.39 : 0.18),
    );
    b[k + 'Elbow'].rotation.x = gesture
      ? -1.06 + 0.32 * Math.cos(t * 4)
      : -0.2 + swing.elbow;
    b[k + 'Wrist'].rotation.x = 0.05 * Math.sin(t);
  }
}

export function walkers(ctx, root) {
  const group = new T.Group();
  root.add(group);
  const pool = Array.from({ length: 4 }, () => []);
  const used = new Uint8Array(4);
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(1.08, 0.86).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.002,.004,.008,.86*(1.-smoothstep(.0,.5,length(p))));}`,
    }),
    14,
  );
  shadow.layers.set(ctx.layers.EXTERIOR);
  shadow.frustumCulled = false;
  shadow.count = 0;
  group.add(shadow);
  const matrix = new T.Matrix4();
  let source,
    clone,
    closed = false,
    loading = false,
    next = 0;
  function release(scene) {
    scene.traverse((m) => {
      if (!m.isMesh) return;
      m.geometry.dispose();
      m.skeleton?.dispose();
      m.material.dispose();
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
  function start() {
    if (closed || loading || typeof window === 'undefined') return;
    loading = true;
    load().catch((e) => console.warn('Night market wardrobe unavailable', e));
  }
  start();
  function place(person) {
    const { actor } = person;
    actor.castShadow = actor.receiveShadow = false;
    actor.visible = false;
    actor.layers.set(ctx.layers.EXTERIOR);
    group.add(actor);
    return person;
  }
  return {
    begin() {
      if (source) {
        pool[next].push(place(tailor(source, null, next, coat())));
        if (++next === 4) {
          release(source);
          source = null;
        }
      }
      for (const cut of pool)
        for (const { actor } of cut) actor.visible = false;
      used.fill(0);
      shadow.count = 0;
    },
    draw(a, X, Z, heading, time, floor = 0) {
      const style = a.profile.id % 4,
        list = pool[style];
      if (!list.length || shadow.count >= 14) return false;
      const index = used[style]++;
      if (!list[index]) {
        const actor = clone(list[0].actor);
        actor.material = coat();
        const parts = Object.fromEntries(
          actor.skeleton.bones.map((b) => [b.name, b]),
        );
        list.push(place({ actor, parts }));
      }
      const person = list[index],
        { actor } = person;
      actor.visible = true;
      actor.position.set(X, floor, Z);
      actor.rotation.y = heading;
      actor.scale.set(
        0.9 * a.profile.width,
        0.98 * a.profile.height,
        a.profile.stride,
      );
      actor.material.uniforms.dye.value.setHex(a.profile.cloth);
      actor.material.uniforms.trim.value.setHex(a.profile.trim);
      pose(person, a, time);
      shadow.setMatrixAt(
        shadow.count++,
        matrix.makeTranslation(X, floor + 0.009, Z),
      );
      shadow.instanceMatrix.needsUpdate = true;
      return true;
    },
    dispose() {
      closed = true;
      group.removeFromParent();
      if (source) release(source);
      for (const list of pool) {
        list[0]?.actor.geometry.dispose();
        for (const { actor } of list) {
          actor.skeleton.dispose();
          actor.material.dispose();
        }
      }
      shadow.geometry.dispose();
      shadow.material.dispose();
      shadow.dispose();
    },
  };
}
