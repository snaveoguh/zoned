// A skinned maintenance worker, driven by the existing motor and camera.
import * as T from 'three';
import { registerSystem } from '../systems.js';
const { smoothstep, lerp, clamp } = T.MathUtils;

function worn(ctx, canvas, hideChest) {
  const m = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      vertexColors: true,
      envMapIntensity: canvas ? 0.035 : 0.07,
      roughness: canvas ? 0.83 : 0.58,
    }),
    { boxProj: true },
  );
  const patch = m.onBeforeCompile;
  m.customProgramCacheKey = () => (canvas ? 'worker-cloth' : 'worker-skin');
  m.onBeforeCompile = (sh) => {
    patch(sh);
    sh.vertexShader =
      'varying vec3 restP;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nrestP=position;',
      );
    if (canvas) {
      // All triangles on the vest and sling are rigidly bound to Spine.
      // Keep the full shadow caster, even when the bodycam leans through it.
      sh.uniforms.workerChest = hideChest;
      sh.vertexShader =
        'uniform float workerChest;\n' +
        sh.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nif(workerChest > .5 && skinIndex.x == 1.)gl_Position=vec4(2.,2.,2.,1.);',
        );
    }
    sh.fragmentShader =
      'varying vec3 restP;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        canvas
          ? `
#include <color_fragment>
 float worn=vnoise(restP.xy*12.+restP.z*7.)*.5+vnoise(restP.yz*33.+restP.x*12.)*.35+vnoise(restP.xy*131.)*.15;
 float thread=sin(restP.y*1140.)*sin((restP.x+restP.z)*920.);
 diffuseColor.rgb*=.59+.78*worn+.09*thread;
 diffuseColor.rgb+=vec3(.08,.061,.037)*smoothstep(.68,.9,worn);
 `
          : `#include <color_fragment>
diffuseColor.rgb*=.92+.16*vnoise(restP.xy*330.+restP.z*99.);`,
      );
  };
  return m;
}

// Symmetric arm angles at the stream, over the bowl, then up to the mouth.
// The palms turn upwards and meet on the body's midline as the elbows bend.
const reach = [
  -0.684, 0.006, -0.31, -1.078, 0.167, -0.076, -0.342, 0.857, -0.032,
];
const carry = [
  -0.907, -0.22, -0.22, -1.491, 0.109, -0.066, -0.471, 0.971, 0.372,
];
const swallow = [
  -1.245, -0.693, -0.193, -2.553, 0.003, -0.183, -0.314, 0.632, 0.576,
];
function key(i, t) {
  return t < 0.5
    ? lerp(reach[i], carry[i], 2 * t)
    : lerp(carry[i], swallow[i], 2 * t - 1);
}
registerSystem({
  id: 'player',
  init(ctx) {
    const p = ctx.player;
    const hideChest = { value: 0 };
    const state = (ctx.state.worker = { ready: false, action: 'idle' });
    let disposed = false,
      drink = 0,
      pet = 0,
      model,
      parts,
      phase = 0;
    const off = [
      ctx.events.on('thirst:drank', () => (drink = 2.6)),
      ctx.events.on('maya:pet', () => (pet = 1.65)),
      ctx.events.on('run:started', () => {
        drink = pet = phase = 0;
      }),
    ];
    Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ])
      .then(([{ GLTFLoader }, { MeshoptDecoder }]) =>
        new GLTFLoader()
          .setMeshoptDecoder(MeshoptDecoder)
          .loadAsync('./assets/player/worker.glb'),
      )
      .then(({ scene }) => {
        if (disposed) return;
        parts = {};
        const cloth = worn(ctx, true, hideChest),
          skin = worn(ctx, false);
        scene.traverse((o) => {
          parts[o.name] = o;
          if (!o.isMesh) return;
          o.frustumCulled = false;
          o.layers.set(ctx.layers.DYNAMIC);
          o.castShadow = o.receiveShadow = true;
          o.material.dispose();
          o.material = o.name === 'Canvas' ? cloth : skin;
        });
        model = scene;
        model.name = 'Worker';
        ctx.scene.add(model);
        p.body.g.visible = false;
        state.ready = true;
      })
      .catch((e) => console.error('Worker GLB', e));
    this.update = (_, dt, time) => {
      if (!model) return;
      drink = Math.max(0, drink - dt);
      pet = Math.max(0, pet - dt);
      const t = 2.6 - drink,
        scoop = smoothstep(t, 0, 0.53) * smoothstep(drink, 0, 0.56),
        sip = smoothstep(t, 0.64, 1.52) * smoothstep(drink, 0.2, 0.84);
      const pat = smoothstep(pet, 0, 0.35) * smoothstep(1.65 - pet, 0, 0.45);
      const c = p.crouch,
        move = clamp(p.speed / 1.55, 0, 1),
        run = smoothstep(p.speed, 1.8, 4);
      phase += dt * p.speed * lerp(4.5, 2.84, run);
      const breath = Math.sin(time * 1.83),
        bend = 0.32 * c + 0.15 * run + 0.47 * scoop + 0.67 * pat;
      state.action = drink
        ? 'drink'
        : pet
          ? 'pet'
          : c > 0.45
            ? 'crouch'
            : run > 0.5
              ? 'run'
              : move > 0.1
                ? 'walk'
                : 'idle';
      model.position.copy(p.pos);
      model.rotation.y = p.yaw + Math.PI;
      const fp = p.mode === 'fp';
      parts.Face.visible = !fp;
      hideChest.value = Number(fp && (scoop > 0 || pat > 0));
      if (fp) model.translateZ(-0.135 + 0.113 * scoop);
      // At heel strike the pelvis drops so the leading foot can still reach the floor.
      const bob = -(0.058 + 0.028 * run) * Math.abs(Math.sin(phase)) * move;
      parts.Pelvis.position.y =
        0.925 - 0.389 * c + bob - 0.009 * move - 0.116 * scoop - 0.16 * pat;
      parts.Pelvis.rotation.y = Math.cos(phase) * move * 0.082;
      parts.Spine.rotation.set(
        0.016 + 0.009 * breath + bend,
        -parts.Pelvis.rotation.y * 1.8,
        0.032 * Math.sin(phase) * move,
      );
      parts.Skull.rotation.set(
        -0.33 * p.pitch - 0.44 * bend,
        0.043 * Math.sin(time * 0.7),
        0,
      );
      for (const l of ['L', 'R']) {
        const s = l === 'L' ? -1 : 1;
        const swing = Math.sin(phase) * s * move;
        const lift = Math.max(0, Math.cos(phase) * s) * move;
        // Solve the 43 cm thigh and 42.1 cm shin from a floor-relative ankle
        // trajectory. Reverse the leg cycle when backing up.
        const fwd = -Math.sin(p.yaw) * p.vel.x - Math.cos(p.yaw) * p.vel.z;
        const sign = fwd < -0.05 ? -1 : 1;
        const reach = sign * swing * (0.307 + 0.059 * run) * (1 - 0.3 * c);
        const drop =
          parts.Pelvis.position.y - 0.074 - lift * (0.076 + 0.154 * run);
        const d = clamp(Math.hypot(drop, reach), 0.11, 0.8509);
        const knee = Math.acos(
          clamp((d * d - 0.43 ** 2 - 0.421 ** 2) / (2 * 0.43 * 0.421), -1, 1),
        );
        const hip =
          -Math.atan2(reach, drop) -
          Math.atan2(0.421 * Math.sin(knee), 0.43 + 0.421 * Math.cos(knee));
        parts[l + 'Hip'].rotation.x = hip;
        parts[l + 'Knee'].rotation.x = knee;
        parts[l + 'Ankle'].rotation.x = -knee - hip + lift * 0.42;
        const hand = parts[l + 'Wrist'],
          arm = parts[l + 'Shoulder'],
          el = parts[l + 'Elbow'];
        const stroke = l === 'L' ? pat : 0;
        arm.rotation.set(
          lerp(0.06 + swing * 0.65 - 0.2 * c - 0.16 * run, key(0, sip), scoop) -
            stroke * 1.39,
          s * key(1, sip) * scoop,
          s * lerp(0.15 + 0.024 * breath, key(2, sip), scoop),
        );
        el.rotation.set(
          lerp(-0.19 - 0.27 * move - 0.78 * run, key(3, sip), scoop) -
            stroke * (0.41 + 0.16 * Math.sin(time * 11)),
          s * (key(4, sip) * scoop - 0.37 * stroke),
          s * (key(5, sip) * scoop - 0.24 * stroke),
        );
        hand.rotation.set(
          lerp(-0.04, key(6, sip), scoop),
          s * key(7, sip) * scoop,
          s * key(8, sip) * scoop,
        );
      }
    };
    this.dispose = () => {
      disposed = true;
      off.forEach((f) => f());
      p.body.g.visible = true;
      model?.removeFromParent();
      model?.traverse((o) => {
        o.skeleton?.dispose();
        o.material?.dispose();
        o.geometry?.dispose();
      });
    };
  },
});
