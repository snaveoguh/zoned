import { drawHands } from './player/hands.js';
import { outfit, dryInk } from './player/print.js';
import {climbPose} from './lens-lobby/limits.js';
// A skinned maintenance worker, driven by the existing motor and camera.
import { bound, recovery, sprintPose } from './player/sprint.js';
import { tumble } from './player/tumble.js';
import { fitRunner } from './player/mantle.js';
import { drape } from './player/drape.js';
import { comboPose } from './player/combo.js';
import { acrobaticPose } from './parkour/acrobatics.js';
import { rider } from './bicycle/pose.js';
import { swimRig } from './player/swim.js';
import { runnerLight } from './player/skylight.js';
import { gait, stroll, contactArc, hipTravel, cycle, plant, armSwing, solveLeg } from './player/gait.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
const { smoothstep, lerp } = T.MathUtils;

function worn(ctx, canvas, hideChest) {
  const m = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      envMapIntensity: canvas ? 0.035 : 0.07,
      roughness: canvas ? 0.83 : 0.58,
    }),
    { boxProj: true },
  );
  const patch = m.onBeforeCompile;
  m.customProgramCacheKey = () =>
    canvas ? 'worker-cloth-cotton5' : 'worker-skin-sky1';
  m.onBeforeCompile = (sh) => {
    patch(sh);
    sh.vertexShader =
      (canvas ? 'attribute vec3 clothBind;\n' : '') +
      'varying vec3 restP;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nrestP=' + (canvas ? 'clothBind;' : 'position;'),
      );
    if (canvas) {
      // All triangles on the shirt are rigidly bound to Spine.
      // Keep the full shadow caster, even when the bodycam leans through it.
      sh.uniforms.workerChest = hideChest;
      sh.vertexShader =
        'varying float runnerTorso;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nrunnerTorso = skinIndex.x == 1. ? 1. : 0.;',
        );
      // Clipping a vertex to a fixed offscreen point can stretch mixed
      // triangles across the view. Discard only cloth in the colour pass.
      sh.fragmentShader =
        'uniform float workerChest;\nvarying float runnerTorso;\n' +
        sh.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
          if (workerChest > .5 && (runnerTorso > .01 ||
              dot(vViewPosition, vViewPosition) < .0324)) discard;`,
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
 diffuseColor.rgb*=.86+.24*worn+.025*thread;
 diffuseColor.rgb+=vec3(.011,.009,.014)*smoothstep(.77,.82,worn);
 `
          : `#include <color_fragment>
diffuseColor.rgb*=.92+.16*vnoise(restP.xy*330.+restP.z*99.);`,
      );
    sh.fragmentShader = dryInk(runnerLight(sh.fragmentShader, canvas));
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
    const swimmingPose = swimRig(T);
    const hideChest = { value: 0 };
    const state = (ctx.state.worker = { ready: false, action: 'idle' });
    let disposed = false,
      drink = 0,
      pet = 0,
      model,
      fabric,
      fingers,
      parts;
    const off = [
      ctx.events.on('thirst:drank', () => (drink = 2.6)),
      ctx.events.on('maya:pet', () => (pet = 1.65)),
      ctx.events.on('run:started', () => {
        drink = pet = 0;
        travel.reset();
        fabric?.reset();
      }),
    ];
    // The capsule rig belongs to the motor. Never reveal it during loading.
    p.body.g.visible = false;
    state.loading = Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
      fetch('./assets/player/runner.bin',{signal:AbortSignal.timeout(15000)})
        .then(r=>r.ok?r.arrayBuffer():null).catch(()=>null),
    ])
      .then(async ([{ GLTFLoader }, { MeshoptDecoder }, print]) => {
        const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
        const url = './assets/player/worker.glb';
        for (let attempt = 0; attempt < 3; attempt++) {
          if (disposed) return;
          try {
            const response = await fetch(url, {
              cache: attempt ? 'reload' : 'default',
              signal: AbortSignal.timeout(15000),
            });
            if (!response.ok) throw new Error('Character download ' + response.status);
            return {asset:await loader.parseAsync(await response.arrayBuffer(), './assets/player/'), print};
          } catch (error) {
            if (attempt === 2) throw error;
            await new Promise(resolve => setTimeout(resolve, 350 * (attempt + 1)));
          }
        }
      })
      .then(({asset,print}) => {
        if (disposed) return;
        const { scene } = asset;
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
        if(print) {
          outfit(parts,print);
          state.outfit='ink';
        } else fitRunner(parts);
        fingers = drawHands(parts.Hands);
        // Keep the weave anchored while wind deforms the garment.
        const body = parts.Canvas.geometry;
        body.setAttribute('clothBind', body.attributes.position.clone());
        body.attributes.position.setUsage(T.DynamicDrawUsage);
        body.attributes.normal.setUsage(T.DynamicDrawUsage);
        fabric = drape(parts.Canvas);
        model = scene;
        model.name = 'Worker';
        ctx.scene.add(model);
        state.ready = true;
      })
      .catch((error) => {
        console.error('Worker GLB', error);
        state.failed = true;
      });
    this.update = (_, dt, time) => {
      if (!model) return;
      model.visible = !p.vehicle && !(p.viewPan < 1 && ctx.camera.position.distanceToSquared(p.pos.clone().add({x:0,y:1.56,z:0}))<.42);
      if(p.vehicle){state.action='drive';return;}
      drink = Math.max(0, drink - dt);
      pet = Math.max(0, pet - dt);
      const t = 2.6 - drink,
        scoop = smoothstep(t, 0, 0.53) * smoothstep(drink, 0, 0.56),
        sip = smoothstep(t, 0.64, 1.52) * smoothstep(drink, 0.2, 0.84);
      const pat = smoothstep(pet, 0, 0.35) * smoothstep(1.65 - pet, 0, 0.45);
      const passenger = !!ctx.state.port?.riding;
      const c = passenger ? 0 : p.crouch;
      const route = ctx.state.parkour;
      const swimming = !!route?.swimming;
      const gaitPose = travel.advance(p, dt, swimming, passenger);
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
        brake,
        cut,
        bank,
        lift: ascent,
        water,
      } = gaitPose;
      const arc = Math.min(contactArc(run), 0.355 / Math.max(0.01, gaitPose.step));
      const stride = gaitPose.step * arc;
      const locomotion = move * (1 - 0.8 * air);
      const breath = Math.sin(time * 1.83 + 0.19 * Math.sin(time * 0.58));
      const rest =
        (1 - move) *
        (1 - air) *
        (1 - pivot) *
        (1 - scoop) *
        (1 - pat) *
        (1 - water);
      const shift =
        rest *
        (0.74 * Math.sin(time * 0.79) + 0.26 * Math.sin(time * 1.11 + 0.4));
      const shuffle =
        pivot * (1 - move) * (1 - air) * (1 - water) * (1 - scoop) * (1 - pat);
      const brace = brake * (1 - air);
      const bend =
        0.32 * c +
        0.2 * run +
        0.47 * scoop +
        0.67 * pat +
        0.083 * lean -
        0.061 * brace +
        (0.15 + 0.087 * ascent) * air +
        1.36 * compression;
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
      model.rotation.set(0, p.yaw + Math.PI, 0, "YXZ");
      // Keep the whole silhouette while the lens is still behind the player.
      // The bodycam shader cuts out the torso and would leave floating sleeves.
      const fp = p.mode === 'fp' && p.viewPan === 1;
      parts.Face.visible = !fp;
      hideChest.value = Number(fp);
      fabric.update(time,dt,forward * p.speed, lateral * p.speed, p.vel.y);
      const combat = ctx.state.route?.combo;
      const grasp = combat?.beat ? 1 : combat?.guard ? .06 :
        swimming || scoop || pat || route?.move ? .025 :
        p.bicycle ? .75 : .16 + run * .22;
      fingers(grasp, dt);
      if (p.skate && !passenger) {
        state.action = 'skate';
        p.skate.pose(parts,model);
        return;
      }
      if (p.bicycle) {
        state.action = 'ride';
        rider(parts, model, p.bicycle, p);
        return;
      }
      model.rotation.z = 0;
      if (fp) model.translateZ((-0.135 + 0.113 * scoop) * (1 - water));
      const swivel = turn * (1 - scoop) * (1 - pat);
      const sin = Math.sin(swivel),
        cos = Math.cos(swivel);
      const side = lateral * cos - forward * sin;
      const ahead = forward * cos + lateral * sin;
      // A walker vaults over a straight leg. A runner absorbs weight on
      // that same beat and reaches the highest point between contacts.
      const walk = Math.max(0, ahead) * locomotion * (1 - run) * (1 - c) *
        (1 - scoop) * (1 - pat) * (1 - water) * (1 - air);
      const loose = stroll(phase, walk);
      const weight = route?.move || swimming ? 0 :
        Math.max(0, ahead) * move * run * (1 - air) * (1 - c) * (1 - scoop) * (1 - pat);
      const leap = bound(phase, weight, gaitPose.sprint, gaitPose.burst);
      const bob =
        locomotion * hipTravel(phase, run) + leap.height -
        0.041 * brace - loose.settle -
        0.023 * shuffle -
        rest * (0.012 - 0.0035 * breath);
      const yaw =
        swivel +
        (0.076 + 0.036 * run) * Math.sin(phase - 0.08) * locomotion * ahead +
        0.041 * shift + loose.turn;
      const sway =
        ((0.026 - 0.009 * run) * locomotion + 0.03 * shuffle) *
          Math.cos(phase - 0.12) +
        0.028 * bank +
        0.037 * shift +
        0.023 * cut + loose.sway + leap.sway;
      const counter = Math.sin(phase - 0.18) * locomotion;
      const spring = Math.cos(phase * 2 - 0.49) * locomotion;
      parts.Pelvis.position.set(
        sway,
        0.925 - 0.389 * c + bob - 0.116 * scoop - 0.16 * pat - compression,
        -0.071 * c - 0.028 * brace + leap.surge,
      );
      // Reset all axes, including those used by swimming.
      parts.Pelvis.rotation.set(0, yaw, 0);
      // Drop one shoulder and turn against the hips, keeping the gaze forward.
      const idleTilt = fp ? 0 : rest * (1 - c);
      parts.Spine.rotation.set(
        0.016 - 0.047 * walk + 0.015 * breath + bend - (0.006 + 0.008 * run) * spring,
        -.19 * idleTilt - yaw * 0.81 - loose.turn - (0.092 + 0.081 * run) * counter * ahead - 0.072 * cut,
        -.078 * idleTilt - loose.shoulder - 0.034 * Math.cos(phase - 0.19) * locomotion -
          0.069 * lateral * move -
          (0.093 + 0.11 * run) * bank -
          0.064 * cut +
          0.033 * shift,
      );
      parts.Skull.rotation.set(
        loose.nod - .054 * idleTilt - 0.33 * p.pitch - 0.53 * bend,
        .155 * idleTilt - 0.32 * yaw + 0.032 * Math.sin(time * 0.7),
        .116 * idleTilt + loose.shoulder * .72 + 0.074 * bank +
          0.028 * Math.cos(phase - 0.19) * locomotion +
          0.041 * cut -
          0.027 * shift,
      );
      const rootYaw = model.rotation.y;
      const pelvisYaw = rootYaw + yaw;
      const hipX =
        model.position.x +
        sway * Math.cos(rootYaw) +
        parts.Pelvis.position.z * Math.sin(rootYaw);
      const hipZ =
        model.position.z -
        sway * Math.sin(rootYaw) +
        parts.Pelvis.position.z * Math.cos(rootYaw);
      const lock =
        p.grounded && !route?.move && !swimming
          ? smoothstep(Math.max(move, shuffle), 0.15, 0.79) *
            (1 - air) *
            (1 - scoop) *
            (1 - pat)
          : 0;
      for (const s of [-1, 1]) {
        const ankle = travel.feet[s < 0 ? 0 : 1];
        const footPhase = phase + (s < 0 ? Math.PI : 0);
        const [sweep, lift] = cycle(footPhase, run, arc);
        const swingFoot = recovery(footPhase, arc, leap.strength, s);
        const reach =
          (stride * sweep - 0.036 * run) * ahead * locomotion +
          0.06 * c +
          s * air * (0.139 + 0.069 * ascent) +
          s * 0.042 * rest + swingFoot.reach;
        // Lateral reach is limited on the inner leg to keep the boots apart.
        const lateralStep = stride * sweep * side * locomotion + s * swingFoot.flare;
        const width =
          s *
            Math.max(-0.062, s * lateralStep + 0.046 * Math.abs(side) * move) +
          (0.029 * c + 0.018 * walk + 0.025 * rest) * s -
          sway;
        const toeOff = smoothstep(-sweep * ahead, 0.63, 1);
        const heelStrike = smoothstep(sweep * ahead, 0.7, 1);
        const rollOut =
          locomotion * ((0.14 + 0.27 * run) * toeOff - 0.103 * heelStrike);
        const rise = swingFoot.rise + lift * walk * (0.033 + 0.012 * s) +
          (rollOut > 0 ? 0.176 : -0.067) * rollOut +
          lift * ((0.053 + 0.098 * run) * locomotion + 0.045 * pivot) +
          air * (s < 0 ? 0.14 : 0.208) * (1 + 0.83 * Math.min(0, ascent));
        plant(
          ankle,
          footPhase,
          run,
          lock,
          hipX + s * 0.1 * Math.cos(pelvisYaw),
          hipZ - s * 0.1 * Math.sin(pelvisYaw),
          pelvisYaw,
          width,
          reach,
          arc,
        );
        ankle.width = s * Math.max(-0.065, s * ankle.width);
        ankle.rise = rise;
        ankle.pitch =
          rollOut + swingFoot.pitch +
          lift * locomotion * (0.156 + 0.252 * run) +
          air * (0.24 + 0.19 * ascent);
        // Lower both hips together when a long step would otherwise lift a
        // planted boot. Keep a small bend in the knee at full extension.
        const limit =
          0.074 +
          rise +
          Math.sqrt(
            Math.max(0, 0.848 ** 2 - ankle.width ** 2 - ankle.reach ** 2),
          );
        const gap = parts.Pelvis.position.y - limit;
        parts.Pelvis.position.y -= 0.5 * (gap + Math.hypot(gap, 0.015));
      }
      for (const l of ['L', 'R']) {
        const s = l === 'L' ? -1 : 1;
        const { reach, width, rise, pitch, correction } =
          travel.feet[s < 0 ? 0 : 1];
        const drop = parts.Pelvis.position.y - 0.074 - rise;
        const { hip, knee, roll } = solveLeg(drop, width, reach);
        parts[l + 'Hip'].rotation.set(hip, 0, roll, 'ZXY');
        parts[l + 'Knee'].rotation.set(knee, 0, 0);
        parts[l + 'Ankle'].rotation.set(
          -knee - hip + pitch,
          s * (0.07 + .072 * walk + .082 * rest) + correction,
          -roll,
          'XZY',
        );
        const hand = parts[l + 'Wrist'],
          arm = parts[l + 'Shoulder'],
          el = parts[l + 'Elbow'];
        const stroke = l === 'L' ? pat : 0;
        const swing = armSwing(phase, s, locomotion, run, ahead);
        arm.rotation.order = 'XYZ';
        arm.rotation.set(
          lerp(
            0.06 +
              s * .095 * idleTilt + swing.shoulder * (1 - walk * (.28 + .09 * s)) +
              0.035 * s * shift +
              0.022 * rest * Math.sin(time * 1.27 + s) -
              0.2 * c -
              0.16 * run -
              (0.27 + 0.35 * ascent - s * 0.41) * air +
              1.32 * compression,
            key(0, sip),
            scoop,
          ) -
            stroke * 1.39,
          s * key(1, sip) * scoop - 0.095 * counter * run * (1 - scoop),
          s *
            lerp(
              0.134 + .061 * s * idleTilt +
                0.016 * breath + 0.012 * walk +
                0.024 * s * shift +
                0.085 * brace +
                0.073 * shuffle +
                (0.41 - 0.25 * ascent) * air +
                0.15 * Math.abs(bank) +
                0.085 * Math.abs(side) * move,
              key(2, sip),
              scoop,
            ),
        );
        el.rotation.set(
          lerp(
            -0.19 -
              0.25 * move -
              0.71 * run + walk * (.13 - .07 * s) +
              swing.elbow -
              0.37 * air +
              0.034 * rest * Math.sin(time * 1.39 + s * 0.74),
            key(3, sip),
            scoop,
          ) -
            stroke * (0.41 + 0.16 * Math.sin(time * 11)),
          s * (key(4, sip) * scoop - 0.37 * stroke),
          s * (key(5, sip) * scoop - 0.24 * stroke),
        );
        hand.rotation.set(
          lerp(
            -0.04 + swing.wrist + 0.027 * rest * Math.sin(time * 1.53 + s),
            key(6, sip),
            scoop,
          ),
          s * key(7, sip) * scoop,
          s * key(8, sip) * scoop,
        );
      }
      swimmingPose(parts, gaitPose, fp, p.pitch);
      if (swimming) state.action = gaitPose.crawl > 0.36 ? 'swim' : 'float';
      else if (route?.move === 'boost' || route?.move === 'lower') {
        state.action = route.move;
        const f = route.lift || 0;
        const weight =
          smoothstep(route.phase, 0, 0.18) *
          (1 - smoothstep(route.phase, 0.8, 1));
        parts.Spine.rotation.x = lerp(
          parts.Spine.rotation.x,
          0.64 - 0.74 * f,
          weight,
        );
        parts.Skull.rotation.x = lerp(
          parts.Skull.rotation.x,
          0.26 - 0.95 * f,
          weight,
        );
        for (const side of ['L', 'R']) {
          const arm = parts[side + 'Shoulder'].rotation;
          arm.x = lerp(arm.x, -0.94 - 1.85 * smoothstep(f, 0, 0.7), weight);
          arm.z = lerp(arm.z, side === 'L' ? -0.14 : 0.14, weight);
          const elbow = parts[side + 'Elbow'].rotation;
          elbow.x = lerp(elbow.x, -0.38 - 0.65 * Math.sin(f * Math.PI), weight);
        }
      } else if (route?.stunt || route?.flight) {
        state.action = route.flight ? 'wallkick' : route.move;
        acrobaticPose(parts, model, route);
      } else if (route?.move) {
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
      if (p.grounded && !route?.move && !swimming && !scoop && !pat)
        sprintPose(parts, gaitPose, p, fp);
      const fall = ctx.state.outback?.fall;
      if (fall > 0 && p.grounded && !swimming && !route?.move && !ctx.state.hang?.active) {
        state.action = 'tumble';
        tumble(parts, ctx.camera, p, fall, fp);
      } else if (!scoop && !pat && !swimming) comboPose(parts, model, ctx);
      if(ctx.state.wilds?.climbing)climbPose(parts,ctx.state.wilds);
      if (ctx.state.lobby?.stage === 'climb') climbPose(parts, ctx.state.lobby);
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
