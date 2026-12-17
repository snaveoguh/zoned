import { carryPath } from './maya/lift.js';
import { legs, cycleSpeed } from './maya/paws.js';
import { face } from './maya/face.js';
import { groom } from './maya/fur.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { navigation } from './maya/path.js';

// Rest-space coat coordinates stay attached during skinning.
function coat(ctx) {
  const mat = ctx.patchMaterial(
    new T.MeshPhysicalMaterial({
      roughness: 0.89,
      sheen: 0.12,
      sheenColor: 0x827765,
      sheenRoughness: 0.85,
    }),
    { boxProj: true },
  );
  const patch = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'maya-sable';
  mat.onBeforeCompile = (sh) => {
    patch(sh);
    sh.vertexShader =
      'varying vec3 fur;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfur=position;',
      );
    sh.fragmentShader =
      'varying vec3 fur;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `

 vec3 p=vec3(abs(fur.x),fur.yz);
 vec3 cell=floor(vec3(p.x*485.,(p.y-.53*p.z)*308.,p.z*51.));
 float strand=fract(sin(dot(cell,vec3(13.13,39.31,44.19)))*4732.41);
 float ripple=.015*sin(p.z*32.+p.y*44.)+.009*cos(p.y*95.-p.x*31.);
 float edge=(strand-.5)*.067+ripple;
 float saddle=smoothstep(.53,.82,p.y+.06*cos(5.*p.z)+edge)*(1.-smoothstep(.48,.94,p.z));
 float mask=smoothstep(1.12,1.38,p.z+edge*.55);
 float ear=smoothstep(1.395,1.52,p.y+edge*.45)*smoothstep(.035,.12,p.x);
 float socket=1.-smoothstep(.18,1.32,length((p-vec3(.114,1.32,1.175))*vec3(11.,15.,9.)));
 float brow=1.-smoothstep(.2,1.25,length((p-vec3(.095,1.383,1.17))*vec3(21.,31.,14.)));
 float cream=smoothstep(.77,.9,p.z+edge)*(1.-smoothstep(.95,1.21,p.y+edge));
 cream+=smoothstep(.84,.99,p.z)*(1.-smoothstep(1.15,1.28,p.y+edge))*(1.-smoothstep(1.13,1.25,p.z));
 cream+=1.-smoothstep(.14,.32,p.y+edge);
 cream+=1.-smoothstep(-1.98,-1.78,p.z+edge);
 float lip=(1.-smoothstep(.001,.01,abs(p.y-1.19-.16*(p.z-1.28))))*smoothstep(1.17,1.27,p.z);
 vec3 russet=mix(vec3(.33,.109,.035),vec3(.52,.24,.081),smoothstep(.71,1.26,p.y));
 vec3 base=mix(russet,vec3(.84,.67,.43),clamp(cream+brow,0.,1.));
 float marking=clamp(max(max(saddle,ear),max(socket,mask))-.91*brow,0.,1.);
 vec3 coat=mix(base,vec3(.010,.008,.007),marking);
 coat=mix(coat,vec3(.008,.004,.003),lip);
 diffuseColor.rgb=coat*(.54+.88*strand+3.*ripple);
  `,
      );
  };
  return mat;
}
registerSystem({
  id: 'maya',
  keys: ['KeyK', 'Digit1', 'Pad13'],
  init(ctx) {
    const dog = new T.Group();
    dog.name = 'Maya';
    // Baked probes cannot include dynamic occlusion. Add a soft floor term
    // below the rib cage in addition to the engine's directional shadow.
    const contact = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 v;void main(){
        v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;void main(){
        float a=max(0.,1.-4.*dot(v,v));
        gl_FragColor=vec4(0.,0.,0.,.46*a*a);}`,
      }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = -0.004;
    contact.layers.set(ctx.layers.DYNAMIC);
    dog.add(contact);
    const state = (ctx.state.maya = {
      ready: false,
      sit: false,
      pose: 'sleep',
    });
    const procedural = [];
    const path = navigation(ctx.builder.colliders, ctx.O);
    let gone = false,
      mixer,
      clips,
      current,
      model,
      plant,
      eyes,
      tufts,
      tail,
      ear,
      head,
      route = [],
      next = 0,
      pet = 0,
      awake = 0;
    let carrying = false;
    const trail = [];
    const reset = () => {
      carrying = state.roof = false;
      trail.length = 0;
      contact.visible = true;
      dog.position.copy(ctx.O).add(new T.Vector3(4.28, 0.008, 5.42));
      dog.rotation.y = 0.45;
      mixer?.stopAllAction();
      current = null;
      state.sit = false;
      state.pose = 'sleep';
      route = [];
      next = pet = awake = 0;
    };
    reset();
    ctx.scene.add(dog);
    const off = ctx.events.on('run:started', reset);
    const regroup = () => {
      const {x,y,z}=ctx.player.pos;
      const outside=ctx.state.outback?.active && (x<-.3 || x>13.3 || z<-.3 || z>9.3);
      if (!outside && y < ctx.O.y + 2.6) return;
      trail.length = route.length = 0;
      carrying = state.sit = false;
      state.roof = true;
      dog.position.copy(ctx.player.pos);
      dog.position.x += .48;
      dog.position.y += .008;
      contact.visible = true;
    };
    const resume = ctx.events.on('run:resumed', regroup);
    let inArchive=false;
    ctx.hud.addKeyHint('K Maya sit / follow · 1 / D-pad ↓ pet Maya');
    Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ])
      .then(([{ GLTFLoader }, { MeshoptDecoder }]) =>
        new GLTFLoader()
          .setMeshoptDecoder(MeshoptDecoder)
          .loadAsync('./assets/maya/maya.glb'),
      )
      .then((g) => {
        if (gone) return;
        model = g.scene;
        model.scale.setScalar(0.52);
        dog.add(model);
        const fur = coat(ctx);
        const body = model.getObjectByName('Sable');
        body.layers.set(ctx.layers.DYNAMIC);
        body.castShadow = body.receiveShadow = true;
        // A single conservative bound covers the fox rig in all flat poses.
        body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.82, 0), 2.7);
        body.material = fur;
        eyes = face(ctx, body);
        tufts = groom(body);
        tail = model.getObjectByName('tail_2');
        ear = model.getObjectByName('ear_1_l');
        head = model.getObjectByName('head');
        procedural.push(head, tail, ear);
        plant = legs(model, procedural, T);
        mixer = new T.AnimationMixer(model);
        clips = Object.fromEntries(
          g.animations.map((c) => [c.name, mixer.clipAction(c)]),
        );
        clips.sit.setLoop(T.LoopOnce, 1).clampWhenFinished = true;
        state.ready = true;
      })
      .catch((err) => console.error('Maya load', err));
    this.carry = (up, low, high, height) => {
      const pos = dog.position;
      const points = up ? [pos.clone(), ...path(pos, low), low] : [low, low];
      const arc = carryPath(points, up ? high : pos.clone(), height);
      route = [];
      trail.length = 0;
      carrying = true;
      state.sit = false;
      pet = 0;
      awake = 1;
      return {
        duration: arc.duration,
        place(t) {
          const a = arc.sample((up ? t : 1 - t) * arc.duration);
          if (a.walking) dog.rotation.y = Math.atan2(a.x - pos.x, a.z - pos.z);
          else dog.rotation.y = up ? -Math.PI / 2 : Math.PI / 2;
          pos.set(a.x, ctx.O.y + 0.008 + a.y, a.z);
          contact.visible = a.y < 0.02 || a.lift >= 0.99;
          carrying = a.walking ? 'trot' : 'idle-alert';
          if (t >= 1) {
            carrying = false;
            state.roof = up;
            contact.visible = true;
          }
          return a.lift;
        },
      };
    };
    // Keep the shared interaction prompt free for doors, people and items.
    this.onKey = (_, e) => {
      if (carrying || e.repeat || !ctx.player.enabled || ctx.state.hud?.paused)
        return false;
      if (e.code === 'Digit1' || e.code === 'Pad13') {
        if (
          e.ctrlKey || e.altKey || e.metaKey || ctx.player.vehicle ||
          ctx.state.wilds?.interior || !state.ready || !dog.visible ||
          !ctx.inReach(dog.position, 1.48, 0.78)
        ) return false;
        pet = 2;
        ctx.events.emit('maya:pet');
        ctx.hud.toast('GOOD GIRL, MAYA', 1100);
        return true;
      }
      if (e.code !== 'KeyK') return false;
      state.sit = !state.sit;
      ctx.hud.toast(state.sit ? 'MAYA · STAY' : 'MAYA · WITH ME');
      return true;
    };
    this.update = (_, dt, time) => {
      if (!mixer) return;
      if (ctx.player.vehicle) {
        trail.length=0;
        state.roof=true;
        return;
      }
      if (!!ctx.state.lobby?.inside !== inArchive) {
        inArchive=!!ctx.state.lobby?.inside;
        regroup();
      }
      if (ctx.state.awake) awake += dt;
      pet = Math.max(0, pet - dt);
      const pos = dog.position,
        p = ctx.player.pos,
        d = Math.hypot(pos.x - p.x, pos.z - p.z);
      let pose =
        awake < 0.3 ? 'sleep' : state.sit ? 'sit' : pet ? 'idle-alert' : 'idle';
      let target = p;
      const x0 = pos.x,
        z0 = pos.z;
      if (carrying) pose = carrying;
      else if (state.roof) {
        // Remember turns on the roof and the bridge instead of cutting across
        // the open corner when the player disappears around a parapet.
        const last = trail.at(-1) || pos;
        if (
          pose === 'idle' &&
          Math.abs(p.y - pos.y) < (ctx.player.streetY ? 3.2 : 0.12) &&
          ctx.player.grounded &&
          !ctx.state.parkour?.move
        ) {
          if (Math.hypot(p.x - last.x, p.z - last.z) > 0.54)
            trail.push({ x: p.x, z: p.z });
          while (
            trail.length &&
            Math.hypot(trail[0].x - pos.x, trail[0].z - pos.z) < 0.14
          )
            trail.shift();
          if (d < 1.2) trail.length = 0;
          if (trail.length) {
            target = trail[0];
            const speed =
              d > 4
                ? Math.min(12, Math.max(4.8, ctx.player.speed + 1))
                : d > 2
                  ? 2.7
                  : 1.52;
            const u = Math.min(
              1,
              (dt * speed) / Math.hypot(target.x - pos.x, target.z - pos.z),
            );
            pos.x += (target.x - pos.x) * u;
            pos.z += (target.z - pos.z) * u;
            if (!inArchive && ctx.player.streetY) pos.y = ctx.player.streetY(pos) + .008;
            pose = speed > 2 ? 'trot' : 'walk';
          }
        }
      } else if (
        pose === 'idle' &&
        d > (route.length ? 1.16 : 1.46) &&
        Math.abs(p.y - ctx.O.y) < 0.5
      ) {
        if ((next -= dt) <= 0) {
          route = path(pos, p);
          next = 0.4;
        }
        while (
          route.length &&
          Math.hypot(route[0].x - pos.x, route[0].z - pos.z) < 0.1
        )
          route.shift();
        if (route.length) {
          target = route[0];
          const speed = d > 3 ? 2.15 : 1.08,
            step = Math.min(
              1,
              (speed * dt) / Math.hypot(target.x - pos.x, target.z - pos.z),
            );
          pos.x += (target.x - pos.x) * step;
          pos.z += (target.z - pos.z) * step;
          pose = d > 3 ? 'trot' : 'walk';
        }
      } else {
        next = 0;
        route.length = 0;
      }
      if (!carrying && !state.sit && awake > 0.3) {
        const delta =
          Math.atan2(target.x - pos.x, target.z - pos.z) - dog.rotation.y;
        dog.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          (1 - Math.exp(-dt * 9));
      }
      if (Object.hasOwn(clips, ctx.params.get('maya')))
        pose = ctx.params.get('maya');
      state.pose = pose;
      if (current !== clips[pose]) {
        current?.fadeOut(0.35);
        current = clips[pose];
        current.reset().fadeIn(0.35).play();
        if (!mixer.time || !awake) current.stopFading().setEffectiveWeight(1);
      }
      // Restore procedural offsets before the next mixer evaluation. A held
      // track may skip updating its property when the sample is unchanged.
      for (const b of procedural)
        if (b.userData.base) b.quaternion.copy(b.userData.base);
      current.timeScale = cycleSpeed(
        current,
        dt ? Math.min(2.65, Math.hypot(pos.x - x0, pos.z - z0) / dt) : 0,
      );
      mixer.update(dt);
      // Offsets measured from the lowest skinned vertices over each rest clip.
      const curl =
        clips.sleep.getEffectiveWeight() *
        Number(clips.sleep.enabled && clips.sleep.isRunning());
      model.position.y = 0.014 * curl + (pose === 'sit' ? 0.003 : 0);
      contact.scale.set(0.81 + 0.26 * curl, 1.52 - 0.41 * curl, 1);
      contact.position.x = 0.15 * curl;
      for (const b of procedural)
        (b.userData.base ??= new T.Quaternion()).copy(b.quaternion);
      eyes.visible = pose !== 'sleep' && time % 5.26 > 0.095;
      tufts.visible = ctx.camera.position.distanceToSquared(pos) < 22;
      tail.rotation.z += Math.sin(time * (pet ? 13 : 4)) * (pet ? 0.32 : 0.07);
      ear.rotation.x += Math.sin(time * 6) * 0.067;
      if (pet) head.rotation.z += 0.33 * Math.sin(pet * Math.PI * 0.5);
      if (pose === 'walk' || pose === 'trot' || pose === 'idle')
        plant(pos.y - 0.008, pose !== 'idle', current);
    };
    this.dispose = () => {
      gone = true;
      off();
      resume();
      mixer?.stopAllAction();
      dog.removeFromParent();
      dog.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
        m.skeleton?.dispose();
      });
    };
  },
});
