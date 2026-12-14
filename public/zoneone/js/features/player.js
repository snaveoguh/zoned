// A skinned maintenance worker, driven by the existing motor and camera.
import { runnerLight } from './player/skylight.js';
import { gait, cycle } from './player/gait.js';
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
  m.customProgramCacheKey = () => (canvas ? 'worker-cloth-sky1' : 'worker-skin-sky1');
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
    sh.fragmentShader = runnerLight(sh.fragmentShader, canvas);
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
    const travel = gait();
    const hideChest = { value: 0 };
    const state = (ctx.state.worker = { ready: false, action: 'idle' });
    let disposed = false,
      drink = 0,
      pet = 0,
      model,
      parts;
    const off = [
      ctx.events.on('thirst:drank', () => (drink = 2.6)),
      ctx.events.on('maya:pet', () => (pet = 1.65)),
      ctx.events.on('run:started', () => {
        drink = pet = 0;
        travel.reset();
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
      const c = p.crouch;
      const {
        move,
        run,
        phase,
        air,
        turn,
        pivot,
        compression,
        forward,
        lateral,
        lean,
      } = travel.advance(p, dt);
      const stride =
        (0.34 + 0.195 * run - 0.075 * c - 0.065 * Math.abs(lateral)) *
        (1 - 0.36 * run);
      const locomotion = move * (1 - 0.8 * air);
      const breath = Math.sin(time * 1.83);
      const bend =
        0.32 * c +
        0.2 * run +
        0.47 * scoop +
        0.67 * pat +
        0.105 * lean +
        0.11 * air +
        compression;
      state.action = !p.grounded
        ? 'jump'
        : drink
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
      const swivel = turn * (1 - scoop) * (1 - pat);
      const sin = Math.sin(swivel),
        cos = Math.cos(swivel);
      const side = lateral * cos - forward * sin;
      const ahead = forward * cos + lateral * sin;
      const bob =
        -0.007 * move -
        0.069 * Math.sin(phase) ** 2 * locomotion +
        0.018 * run * Math.cos(phase * 2);
      const yaw = swivel + 0.089 * Math.sin(phase) * locomotion * ahead;
      const sway = 0.028 * Math.cos(phase) * locomotion;
      parts.Pelvis.position.set(
        sway,
        0.925 - 0.389 * c + bob - 0.116 * scoop - 0.16 * pat - compression,
        -0.071 * c,
      );
      parts.Pelvis.rotation.y = yaw;
      parts.Spine.rotation.set(
        0.016 + 0.009 * breath + bend,
        -yaw * 0.81 - 0.084 * Math.sin(phase) * locomotion,
        -0.047 * Math.cos(phase) * move - 0.069 * lateral * move - 0.042 * turn,
      );
      parts.Skull.rotation.set(
        -0.33 * p.pitch - 0.53 * bend,
        -0.32 * yaw + 0.032 * Math.sin(time * 0.7),
        0.02 * turn,
      );
      for (const l of ['L', 'R']) {
        const s = l === 'L' ? -1 : 1;
        const [sweep, lift] = cycle(phase + (s < 0 ? Math.PI : 0), run);
        const swing = sweep * move * (0.3 + 0.7 * ahead);
        const reach =
          stride * sweep * ahead * locomotion + 0.06 * c + s * air * 0.125;
        // Lateral reach is limited on the inner leg to keep the boots apart.
        const lateralStep = stride * sweep * side * locomotion;
        const width =
          s *
            Math.max(-0.062, s * lateralStep + 0.046 * Math.abs(side) * move) +
          0.029 * c * s -
          sway;
        const rise =
          lift * ((0.092 + 0.115 * run) * locomotion + 0.045 * pivot) +
          air * (s < 0 ? 0.195 : 0.105);
        const drop = parts.Pelvis.position.y - 0.074 - rise;
        const vertical = Math.hypot(drop, width);
        const d = clamp(Math.hypot(vertical, reach), 0.11, 0.8509);
        const knee = Math.acos(
          clamp((d * d - 0.43 ** 2 - 0.421 ** 2) / (2 * 0.43 * 0.421), -1, 1),
        );
        const hip =
          -Math.atan2(reach, vertical) -
          Math.atan2(0.421 * Math.sin(knee), 0.43 + 0.421 * Math.cos(knee));
        const roll = Math.atan2(width, drop);
        parts[l + 'Hip'].rotation.set(hip, 0, roll, 'ZXY');
        parts[l + 'Knee'].rotation.x = knee;
        parts[l + 'Ankle'].rotation.set(
          -knee - hip + lift * locomotion * (0.23 + 0.31 * run) + air * 0.24,
          s * 0.07,
          -roll,
          'XZY',
        );
        const hand = parts[l + 'Wrist'],
          arm = parts[l + 'Shoulder'],
          el = parts[l + 'Elbow'];
        const stroke = l === 'L' ? pat : 0;
        arm.rotation.set(
          lerp(
            0.06 +
              swing * (0.44 + 0.23 * run) -
              0.2 * c -
              0.16 * run -
              0.29 * air,
            key(0, sip),
            scoop,
          ) -
            stroke * 1.39,
          s * key(1, sip) * scoop,
          s *
            lerp(
              0.15 +
                0.024 * breath +
                0.19 * air +
                0.085 * Math.abs(side) * move,
              key(2, sip),
              scoop,
            ),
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
      const route = ctx.state.parkour;
      if (route?.move) {
        state.action = route.move;
        const climb = route.move === 'climb' || route.move === 'descend';
        const slide = route.move === 'slide';
        const f = route.move === 'descend' ? 1 - route.phase : route.phase;
        const w = smoothstep(f, 0, 0.21) * (1 - smoothstep(f, 0.75, 1));
        const pull = smoothstep(f, 0.32, 0.69);
        const blend = (angle, target) => lerp(angle, target, w);
        parts.Pelvis.rotation.y = blend(
          yaw,
          slide ? 0.39 : climb ? -0.08 : 0.48,
        );
        parts.Pelvis.position.y = blend(
          parts.Pelvis.position.y,
          slide ? 0.29 : climb ? 0.9 - 0.24 * pull : 0.66,
        );
        parts.Spine.rotation.x = blend(
          parts.Spine.rotation.x,
          slide ? -0.46 : climb ? 0.07 + 0.66 * pull : 0.59,
        );
        parts.Spine.rotation.z = blend(
          parts.Spine.rotation.z,
          slide ? -0.31 : climb ? 0.04 : 0.29,
        );
        parts.Skull.rotation.x = blend(
          parts.Skull.rotation.x,
          slide ? 0.4 : climb ? -0.52 : -0.32,
        );
        for (const l of ['L', 'R']) {
          const left = l === 'L',
            sign = left ? -1 : 1;
          const arm = parts[l + 'Shoulder'].rotation;
          const leg = parts[l + 'Hip'].rotation;
          const knee = parts[l + 'Knee'].rotation;
          const el = parts[l + 'Elbow'].rotation;
          arm.x = blend(
            arm.x,
            climb
              ? -2.51 + 2.24 * pull
              : slide
                ? left
                  ? 0.16
                  : -0.96
                : left
                  ? -0.82
                  : 0.56,
          );
          arm.z = blend(arm.z, sign * (climb ? 0.16 : slide ? 0.49 : 0.64));
          el.x = blend(
            el.x,
            climb ? -0.28 - 1.07 * Math.sin(pull * Math.PI) : -0.42,
          );
          leg.x = blend(
            leg.x,
            slide
              ? left
                ? -2.21
                : -1.47
              : climb
                ? (left ? -1.44 : -0.53) - 0.39 * pull
                : left
                  ? -1.96
                  : -1.1,
          );
          leg.z = blend(leg.z, sign * (climb ? 0.14 : 0.32));
          knee.x = blend(
            knee.x,
            slide ? (left ? 1.51 : 0.28) : climb ? (left ? 1.65 : 0.95) : 1.87,
          );
        }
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
