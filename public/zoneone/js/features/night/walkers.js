import * as T from 'three';
import { tailor } from '../lens-lobby/commuters.js';
import { armSwing, cycle, solveLeg, stroll } from '../player/gait.js';

// The four tailored cuts share geometry. Every active skeleton has an
// independent stride, dye and silhouette from its street identity.
function coat(quay, sheet) {
  return new T.ShaderMaterial({
    defines: quay ? { QUAY: 1 } : {},
    vertexColors: true,
    // The tailored cuffs and lash strips are single sheets, including
    // mirrored pieces with the opposite winding on the left side.
    side: T.DoubleSide,
    uniforms: {
      expressions: { value: sheet },
      tile: { value: new T.Vector2() },
      dye: { value: new T.Color() },
      trim: { value: new T.Color() },
      complexion: { value: new T.Color() },
      detail: { value: new T.Vector4() },
    },
    vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    varying vec3 n,eye,base,rest;
    varying vec2 surface;
    #ifdef QUAY
    attribute vec3 portraitUV;
    varying vec3 faceUV;
    #endif
    uniform vec3 dye,trim,complexion;
    uniform vec4 detail;
    void main(){
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      rest=position;
      // The second, unweighted joint slot marks the curved eye inlays.
      // Compress lids and irises together to preserve their depth ordering.
      float t=detail.x;
      if(skinIndex.y>0.){
        float phase=mod(t,3.12+detail.y*.65)-1.32;
        float blink=smoothstep(-.082,-.009,phase)*(1.-smoothstep(.013,.132,phase));
        transformed.y=mix(position.y,1.676+.08*(position.y-1.68),blink);
        if(skinIndex.y>4.){
          float gaze=.0024*(smoothstep(.46,.54,sin(t*1.47))-.5);
          transformed.x+=gaze;
          transformed.z-=sign(position.x)*gaze*.58;
        }
      }
      // Jaw taper, hair and headwear move with the same deformation cage.
      float head=smoothstep(1.52,1.585,position.y);
      transformed.x*=1.+head*(detail.z-.5)*(.08+.13*(1.-smoothstep(1.55,1.66,position.y)));
      // Let loose fabric trail slightly behind each step without moving skin.
      // Bind-space weights keep a continuous wave across seams, anchored
      // at the shoulder. The lower train lags behind the gust at the waist.
      float hem=(1.-smoothstep(.34,1.43,position.y))*smoothstep(.12,.23,-position.z);
      float gust=1.91*t+position.y*3.7+position.x*1.9;
      transformed.x+=hem*(.06*sin(gust)+.017*sin(gust*2.25));
      transformed.z+=hem*(.036*cos(gust)+.009*sin(gust*2.6)-.025);
      transformed.y+=hem*.019*(1.+cos(gust*.91));
      #include <skinning_vertex>
      // The Fold is 5 km from the origin. Keep submillimetre seams
      // camera-relative for projection and correct the nonuniform scale.
      n=transpose(mat3(viewMatrix))*normalMatrix*objectNormal;
      vec4 mv=modelViewMatrix*vec4(transformed,1.);
      eye=transpose(mat3(viewMatrix))*(-mv.xyz);
      float brightness=max(max(color.r,color.b),color.g);
      float garment=1.-smoothstep(1.44,1.54,position.y);
      float skin=step(.14,color.r)*step(.025,color.g)*step(color.g*1.85,color.r)
        *step(color.b*1.42,color.g)*step(color.r,.55);
      float eyes=step(.5,skinIndex.y);
      skin*=head*(1.-eyes);
      vec3 dyed=color*(.61+1.25*dye)+.11*dye;
      vec3 reflective=trim*.8+color*.39;
      base=mix(color,mix(dyed,reflective,smoothstep(.68,.98,brightness)),garment);
      base=mix(base,mix(color,complexion,.82),skin);
      #ifdef QUAY
      faceUV=portraitUV;
      // Preserve the eye whites and ink seams when tinting hair.
      float strands=head*(1.-eyes)*(1.-skin)*smoothstep(1.706,1.76,rest.y)
        *smoothstep(.016,.08,brightness);
      base=mix(base,base*(.35+1.6*trim)+.085*dye,strands);
      base=mix(base,complexion,faceUV.z);
      #endif
      surface=vec2(garment,eyes);
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `
    varying vec3 n,eye,base,rest;
    varying vec2 surface;
    uniform vec4 detail;
    uniform vec3 trim;
    #ifdef QUAY
    varying vec3 faceUV;
    uniform sampler2D expressions;
    uniform vec2 tile;
    #endif
    void main(){
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
      vec3 E=normalize(eye);
      float left=max(0.,dot(N,vec3(.34,.59,-.73)));
      float right=max(0.,dot(N,vec3(-.39,.47,.79)));
      float edge=1.-clamp(dot(N,E),0.,1.);
      vec3 light=vec3(.34,.36,.48)+left*vec3(.13,1.1,1.61)+right*vec3(1.8,.2,.5);
      vec3 rim=mix(vec3(.025,.59,.89),vec3(1.1,.085,.32),smoothstep(-.35,.35,N.z));
      // Folds catch light along the bias of the weave. Fade the stitch
      // pattern before it is smaller than a screen pixel.
      float near=1.-smoothstep(3.,14.,length(eye));
      float u=rest.y*31.+sin(rest.x*17.+detail.y)+rest.z*7.;
      float weave=.5+.5*cos(u*3.5)*(1.-smoothstep(.55,2.8,fwidth(u)*3.5));
      float cloth=surface.x*near;
      float band=1.-smoothstep(.18,.24,abs(rest.y-1.24));
      float phase=rest.x*59.+u;
      float stripe=mix(smoothstep(.7,.95,sin(phase)),.19,smoothstep(.35,2.35,fwidth(phase)));
      if(detail.w>1.5)stripe*=mix(smoothstep(-.45,.25,sin(u*2.)),.53,smoothstep(.4,2.4,fwidth(u)*2.));
      vec3 albedo=mix(base,trim,band*stripe*.095*cloth*step(.5,detail.w));
      albedo*=1.+cloth*(.085*weave+.055*sin(u));
      float soft=1.-surface.x;
      light+=soft*vec3(.72,.49,.36)*max(dot(N,E),0.);
      vec3 c=albedo*light+rim*(.02+.21*edge*edge*edge)*(.16+left+right);
      float glint=pow(max(0.,dot(reflect(-E,N),normalize(vec3(-.3,.67,.8)))),21.);
      c+=glint*(.045+.53*surface.y)*vec3(.95,.76,.48);
      c*=.41+.59*smoothstep(.02,.48,rest.y);
      #ifdef QUAY
      // Hard shadows on the coats, softer cheek light, one warm rim
      // against the cool water. Fade the internal ink before it aliases.
      float key=dot(N,normalize(vec3(-.52,.69,.56)));
      float feather=mix(.055,.175,soft)+.3*fwidth(key);
      vec3 bands=vec3(.29,.245,.40)+vec3(.56,.52,.45)*smoothstep(-feather,feather,key)
        +vec3(.43,.37,.21)*smoothstep(.59-feather,.59+feather,key);
      vec3 paint=albedo*(bands+soft*.22*max(dot(N,E),0.));
      paint+=vec3(.39,.26,.095)*smoothstep(.78,.95,edge)*smoothstep(.0,.65,key);
      paint+=glint*(.035+.73*surface.y)*vec3(1.,.88,.72);
      // Keep silhouette ink around the jaw, not across the nose bridge.
      float cheek=faceUV.z*(1.-smoothstep(.02,.053,abs(rest.x)))*smoothstep(.085,.106,rest.z);
      paint=mix(paint,vec3(.012,.008,.025),near*smoothstep(.88,.975,edge)*(1.-.89*cheek));
      if(faceUV.z>.5 && rest.z>.022) {
        vec2 at=(tile+clamp(faceUV.xy,.014,.986))*.25;
        vec4 marks=texture2D(expressions,at);
        paint=mix(paint,marks.rgb*(.8+.27*bands),marks.a*smoothstep(.022,.057,rest.z));
      }
      paint*=.55+.45*smoothstep(.015,.40,rest.y);
      gl_FragColor=vec4(mix(paint,vec3(.075,.108,.151),smoothstep(15.,110.,length(eye))),-1.);
      #else
      gl_FragColor=vec4(mix(c,vec3(.065,.102,.15),smoothstep(24.,145.,length(eye))),1.);
      #endif
    }`,
  });
}

function pose({ actor, parts: b }, a, time) {
  const move = a.pace ?? 1;
  const down = a.down || 0,
    brace = a.brace || 0;
  const angry = a.angry && !a.fall ? Math.min(1, a.angry * 3) : 0;
  const phase =
    ((time - a.delay) * Math.abs(a.speed) * Math.PI) / (0.614 * actor.scale.z) +
    a.offset;
  const t = time + a.profile.id;
  const walk = stroll(phase, move);
  const height = 0.916 - 0.046 * move * Math.sin(phase) ** 2 - walk.settle;
  b.Pelvis.position.set(
    walk.sway + 0.006 * move * Math.cos(phase),
    height - 0.21 * brace,
    0,
  );
  b.Pelvis.rotation.y = walk.turn;
  b.Spine.rotation.set(
    0.54 * brace +
      0.16 * angry +
      0.045 +
      0.045 * move +
      0.016 * Math.sin(t * 1.5),
    0.106 * move * Math.sin(phase - 0.23) - walk.turn,
    walk.shoulder + 0.011 * Math.cos(t),
  );
  b.Skull.rotation.set(
    -0.026 -
      walk.nod +
      0.018 * Math.cos(1.24 * t) +
      (1 - move) * 0.064 * Math.sin(t * 4.6),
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
    b[k + 'Hip'].rotation.set(
      hip - 0.8 * brace - down * (side > 0 ? 0.38 : 0.15),
      0,
      roll + side * 0.13 * down,
    );
    b[k + 'Knee'].rotation.x =
      knee + 1.4 * brace + down * (side > 0 ? 0.72 : 0.31);
    b[k + 'Ankle'].rotation.x = -hip - knee - 0.14 * lift * reach * move;
    const swing = armSwing(phase, side, move, 0, 1);
    const gesture = side > 0 && !a.fall && !angry ? 1 - move : 0;
    const protest = angry * (1 + 0.23 * Math.sin(7 * t + side));
    b[k + 'Shoulder'].rotation.set(
      -0.98 * protest -
        0.33 * brace -
        0.45 * gesture +
        swing.shoulder * (0.64 + 0.22 * a.profile.stride),
      0,
      side *
        (0.65 * down +
          0.31 * protest +
          0.16 +
          0.23 * gesture +
          0.021 * Math.sin(phase - 0.51) * move),
    );
    b[k + 'Elbow'].rotation.x =
      -0.83 * protest -
      0.2 +
      swing.elbow +
      gesture * (-0.86 + 0.32 * Math.cos(t * 4));
    b[k + 'Wrist'].rotation.x = 0.05 * Math.sin(t) + swing.wrist;
  }
}

export function walkers(ctx, root, quay = false) {
  const group = new T.Group();
  root.add(group);
  const capacity = ctx.quality?.low ? 24 : 32;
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
    capacity,
  );
  shadow.layers.set(ctx.layers.EXTERIOR);
  shadow.frustumCulled = false;
  shadow.count = 0;
  group.add(shadow);
  const matrix = new T.Matrix4(),
    shadowSize = new T.Vector3();
  let headGeometry, sheet;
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
    if (quay) {
      const [heads, art] = await Promise.all([
        import('../port/faces.js'),
        import('../port/face-sheet.js'),
      ]);
      headGeometry = heads.headGeometry;
      sheet = art.faceSheet();
    }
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
        const head = headGeometry?.(next);
        pool[next].push(
          place(tailor(source, null, next, coat(quay, sheet), null, head)),
        );
        head?.dispose();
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
      // Asha Omari wears the gold-edged hood rather than the high collar.
      const style = quay && a.profile.id === 283 ? 0 : a.profile.id % 4,
        list = pool[style];
      if (!list.length || shadow.count >= capacity) return false;
      const index = used[style]++;
      if (!list[index]) {
        const actor = clone(list[0].actor);
        actor.material = coat(quay, sheet);
        const parts = Object.fromEntries(
          actor.skeleton.bones.map((b) => [b.name, b]),
        );
        list.push(place({ actor, parts }));
      }
      const person = list[index],
        { actor } = person;
      actor.visible = true;
      if (quay && actor.userData.characterId !== a.profile.id) {
        actor.name = 'Quay · ' + a.profile.name;
        actor.userData.characterId = a.profile.id;
      }
      const down = a.down || 0;
      actor.position.set(X, floor + (a.lift || 0), Z);
      actor.rotation.set(-1.53 * down, heading, 0, 'YXZ');
      actor.scale.set(
        0.84 + 0.43 * (a.profile.width - 1),
        0.98 * a.profile.height,
        a.profile.stride,
      );
      actor.material.uniforms.dye.value.setHex(a.profile.cloth);
      actor.material.uniforms.trim.value.setHex(a.profile.trim);
      actor.material.uniforms.complexion.value.setHex(a.profile.skin);
      actor.material.uniforms.detail.value.set(
        time + a.profile.id * 0.527,
        (a.profile.id % 11) / 10,
        ['long', 'angular', 'round', 'square'].indexOf(a.profile.face) / 3,
        ['plain', 'stripe', 'check', 'border'].indexOf(a.profile.pattern),
      );
      if (quay) {
        const clock = time + a.profile.id * 0.527;
        const blink = clock % (3.14 + (a.profile.id % 9) * 0.12) < 0.125;
        const wary = a.alarm > 0 || a.hit > 0;
        const speak =
          a.talk > 0 && Math.sin(clock * 17 + Math.cos(clock * 5)) > -0.12;
        actor.material.uniforms.tile.value.set(
          blink ? 1 : wary ? 2 : speak ? 3 : 0,
          style,
        );
      }
      pose(person, a, time);
      if (quay && a.seated) {
        const b = person.parts;
        b.Pelvis.position.y = 0.565;
        b.Spine.rotation.x += 0.12;
        for (const side of [-1, 1]) {
          const k = side > 0 ? 'R' : 'L';
          const thigh = -1.44 + side * 0.032;
          const calf = 1.48 + side * 0.124;
          b[k + 'Hip'].rotation.set(thigh, side * 0.1, side * 0.075);
          b[k + 'Knee'].rotation.x = calf;
          b[k + 'Ankle'].rotation.x = -thigh - calf;
          b[k + 'Elbow'].rotation.x -= 0.56;
        }
      }
      shadow.setMatrixAt(
        shadow.count++,
        matrix
          .makeRotationY(heading)
          .scale(shadowSize.set(1, 1, 1 + down * 1.7))
          .setPosition(
            X - Math.sin(heading) * down * 0.8,
            floor + 0.009,
            Z - Math.cos(heading) * down * 0.8,
          ),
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
