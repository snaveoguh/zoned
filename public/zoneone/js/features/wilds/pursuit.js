import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { size } from './plan.js';

// A ceramic cowling on a black articulated carrier. +Z is the nose.
// Bake the two rotors separately so the fleet costs just two submissions.
function fleet(ctx) {
  const parts = [],
    blades = [];
  const ink = [0.018, 0.024, 0.031],
    porcelain = [0.91, 0.89, 0.73],
    steel = [0.24, 0.27, 0.28],
    gold = [0.85, 0.39, 0.065],
    red = [9, 0.09, 0.012],
    white = [4, 5, 4];
  function part(geo, dye, x, y, z, pitch = 0, bank = 0, group = parts) {
    const g = geo.toNonIndexed();
    geo.dispose();
    g.rotateX(pitch).rotateZ(bank).translate(x, y, z);
    const count = g.attributes.position.count,
      colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set(dye, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    group.push(g);
  }
  function box(dye, x, y, z, w, h, d, bank = 0, group) {
    part(new T.BoxGeometry(w, h, d), dye, x, y, z, 0, bank, group);
  }
  function shell(dye, x, y, z, w, h, d) {
    part(new T.SphereGeometry(1, 18, 12).scale(w, h, d), dye, x, y, z);
  }
  shell(ink, 0, 0, 0, 0.35, 0.24, 0.42);
  shell(porcelain, 0, 0.095, -0.063, 0.34, 0.195, 0.4);
  shell(steel, 0, -0.14, 0.19, 0.21, 0.19, 0.23);
  shell(ink, 0, -0.14, 0.23, 0.193, 0.167, 0.225);
  part(new T.TorusGeometry(0.093, 0.011, 6, 24), red, 0, -0.14, 0.429);
  shell(red, 0, -0.143, 0.452, 0.042, 0.04, 0.02);
  box(red, 0, 0.057, 0.411, 0.38, 0.031, 0.028);
  box(ink, 0, 0.013, 0, 1.37, 0.077, 0.18);
  for (const side of [-1, 1]) {
    const x = 0.62 * side;
    part(
      new T.CylinderGeometry(0.32, 0.285, 0.107, 24, 1, true),
      steel,
      x,
      0.03,
      0,
    );
    part(new T.TorusGeometry(0.31, 0.035, 7, 26), ink, x, 0.08, 0, Math.PI / 2);
    part(
      new T.TorusGeometry(0.298, 0.012, 5, 26),
      white,
      x,
      -0.02,
      0,
      Math.PI / 2,
    );
    part(new T.CylinderGeometry(0.081, 0.065, 0.19, 12), ink, x, 0.055, 0);
    box(porcelain, 0.31 * side, -0.043, 0.064, 0.105, 0.22, 0.41, 0.22 * side);
    box(gold, 0.332 * side, -0.123, 0.101, 0.12, 0.05, 0.35, 0.22 * side);
    box(ink, 0.235 * side, -0.276, 0.06, 0.031, 0.19, 0.049, 0.27 * side);
    box(steel, 0.254 * side, -0.37, 0.085, 0.044, 0.038, 0.31);
    box(red, 0.25 * side, 0.08, -0.32, 0.082, 0.058, 0.09);
    for (let i = 0; i < 5; i++)
      box(
        ink,
        0.19 * side,
        0.233,
        0.028 - i * 0.047,
        0.084,
        0.04,
        0.018,
        -0.41 * side,
      );
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5;
    part(
      new T.BoxGeometry(0.065, 0.013, 0.224).rotateY(a),
      steel,
      0.17 * Math.sin(a),
      0,
      0.17 * Math.cos(a),
      0,
      0,
      blades,
    );
  }
  const material = new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 paint,n,v;
      void main(){
        mat4 mv=modelViewMatrix*instanceMatrix;
        vec4 view=mv*vec4(position,1.);
        n=mat3(mv)*normal;
        v=-view.xyz;
        paint=color;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      varying vec3 paint,n,v;
      void main(){
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.), E=normalize(v);
        vec3 L=normalize(vec3(-.46,.75,.51));
        float edge=pow(1.-clamp(dot(N,E),0.,1.),3.);
        vec3 light=vec3(.23,.26,.29)+max(0.,dot(N,L))*vec3(.71,1.16,1.03);
        vec3 c=paint*light+edge*vec3(.42,.53,.52)
          +pow(max(0.,dot(reflect(-L,N),E)),28.)*.72;
        gl_FragColor=vec4(max(paint.r,paint.g)>2.?paint:c,1.);
      }`,
  });
  function batch(geos, n) {
    const m = new T.InstancedMesh(mergeGeometries(geos), material, n);
    geos.forEach((g) => g.dispose());
    m.name = 'Salt Quay · Warden';
    m.layers.set(ctx.layers.EXTERIOR);
    m.frustumCulled = false;
    m.count = 0;
    ctx.scene.add(m);
    return m;
  }
  const hull = batch(parts, 3),
    fans = batch(blades, 6),
    pose = new T.Object3D(),
    blade = new T.Matrix4(),
    local = new T.Matrix4();
  return {
    put(i, pos, heading, time, bank) {
      pose.position.copy(pos);
      pose.rotation.set(
        0.12 + 0.04 * Math.sin(time * 2.7),
        heading,
        bank,
        'YXZ',
      );
      pose.updateMatrix();
      hull.setMatrixAt(i, pose.matrix);
      for (const s of [-1, 1]) {
        local.makeRotationY(s * time * 7).setPosition(0.62 * s, 0.084, 0);
        fans.setMatrixAt(
          i * 2 + (s > 0 ? 1 : 0),
          blade.multiplyMatrices(pose.matrix, local),
        );
      }
    },
    show(n) {
      hull.count = n;
      fans.count = 2 * n;
      hull.instanceMatrix.needsUpdate = fans.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const m of [hull, fans]) {
        m.removeFromParent();
        m.geometry.dispose();
        m.dispose();
      }
      material.dispose();
    },
  };
}

export function pursuit(ctx) {
  const { state, player: p, run } = ctx;
  const panel =
    typeof document === 'undefined'
      ? null
      : ctx.hud.addPanel(document.createElement('div'), { slot: 'tr' });
  if (panel) {
    panel.hidden = true;
    panel.style.cssText =
      'font:600 12px/1.5 monospace;letter-spacing:.045em;background:#081612df;border-left:2px solid #ff974a;color:#ffe2ae;padding:6px 10px';
  }
  const units = [],
    offset = new T.Vector3(),
    here = new T.Vector3(),
    render = new T.Vector3();
  let mesh,
    hot = 0,
    charge = 0,
    lost = 0,
    cooldown = 0;
  function reset() {
    units.length = 0;
    hot = charge = lost = cooldown = 0;
    mesh?.show(0);
    if (panel) panel.hidden = true;
  }
  // Store positions in persistent parcel coordinates across floating-origin shifts.
  function locate() {
    const w = state.wilds;
    offset.set(w.x * size - w.base.x, -w.base.y, w.z * size - w.base.z);
    here.copy(p.pos).add(offset);
  }
  function send() {
    while (units.length < Math.min(hot, 3)) {
      const i = units.length,
        pos = here.clone();
      const roadX = Math.round(here.x / size) * size,
        roadZ = Math.round(here.z / size) * size;
      const alongX =
        Math.max(Math.abs(here.z - roadZ), Math.abs(here.x - roadX)) < 4
          ? Math.abs(Math.sin(p.yaw)) > Math.abs(Math.cos(p.yaw))
          : Math.abs(here.z - roadZ) < Math.abs(here.x - roadX);
      const forward = alongX ? -Math.sin(p.yaw) : -Math.cos(p.yaw);
      const runout =
        (forward < 0 ? -1 : 1) * (i === 1 ? -12 : i === 2 ? 18 : 10);
      if (Math.min(Math.abs(here.z - roadZ), Math.abs(here.x - roadX)) < 5) {
        if (alongX) {
          pos.z = roadZ;
          pos.x += runout;
        } else {
          pos.x = roadX;
          pos.z += runout;
        }
        pos.y += 3.22;
      } else pos.y += 6 + i;
      units.push({ pos, trail: [], heading: 0 });
    }
  }
  function raise() {
    state.route?.report();
    hot = Math.min(5, state.wanted || hot + 1);
    send();
    lost = charge = 0;
  }
  function alarm() {
    if (
      cooldown > 0 ||
      !run.active ||
      run.dying ||
      !state.wilds.inside ||
      state.wilds.interior
    )
      return;
    cooldown = 1.6;
    locate();
    mesh ??= fleet(ctx);
    raise();
  }
  function update(dt, time) {
    if (!hot) return;
    const w = state.wilds;
    if (!run.active || run.dying || !w.inside || w.interior) {
      reset();
      return;
    }
    if (!p.enabled || state.hud?.paused || !(dt > 0)) return;
    // Route owns the shared stars, including its timed cooling between reports.
    if (state.route && state.wanted < hot) {
      if (!state.wanted) {
        reset();
        ctx.hud.toast('Patrol lost', 1700);
        return;
      }
      hot = state.wanted;
      units.length = Math.min(units.length, hot);
    }
    locate();
    cooldown = Math.max(0, cooldown - dt);
    let nearest = Infinity;
    for (const [i, u] of units.entries()) {
      const { pos, trail } = u;
      // Retain turns instead of cutting diagonally through the next block.
      if (!trail.length || trail.at(-1).distanceToSquared(here) > 1.44)
        trail.push(here.clone());
      if (trail.length > 100) trail.shift();
      while (
        trail.length > 1 &&
        Math.hypot(trail[0].x - pos.x, trail[0].z - pos.z) < 1.45
      )
        trail.shift();
      const target = trail.length > 1 ? trail[0] : here;
      const phase = time * 1.8 + i * 2.094;
      const tx = target.x - pos.x,
        tz = target.z - pos.z;
      const d = Math.hypot(tx, tz);
      const speed = p.vehicle?.night ? 9 + hot * 1.6 : 3.15 + hot * 0.5;
      const stop = trail.length > 1 ? 0 : 2.3 + 0.24 * i;
      const delta = T.MathUtils.clamp(d - stop, -1.45 * dt, speed * dt);
      const heading = d > 0.01 ? Math.atan2(tx, tz) : u.heading;
      const turn = Math.atan2(
        Math.sin(heading - u.heading),
        Math.cos(heading - u.heading),
      );
      u.heading += turn * (1 - Math.exp(-dt * 9));
      pos.x += Math.sin(heading) * delta;
      pos.z += Math.cos(heading) * delta;
      pos.y +=
        (target.y + 2.04 + i * 0.36 + 0.13 * Math.sin(phase) - pos.y) *
        (1 - Math.exp(-dt * 4));
      nearest = Math.min(nearest, here.distanceTo(pos));
      render.copy(pos).sub(offset);
      render.x += 0.68 * Math.cos(u.heading) * Math.sin(phase * 0.64);
      render.z -= 0.68 * Math.sin(u.heading) * Math.sin(phase * 0.64);
      mesh.put(
        i,
        render,
        u.heading,
        time,
        0.095 * Math.sin(phase) - 0.17 * turn,
      );
    }
    mesh.show(units.length);
    lost = nearest > 16 ? lost + dt : 0;
    if (lost > 2) {
      reset();
      ctx.hud.toast('Patrol lost', 1700);
      return;
    }
    charge = Math.max(0, charge + (nearest < 4.5 ? dt : -dt * 2));
    if (charge >= 6) raise();
    if (panel) {
      panel.hidden = false;
      const text =
        '★'.repeat(hot) +
        '☆'.repeat(5 - hot) +
        ' · ' +
        (lost
          ? 'LOSING PATROL'
          : charge > 0
            ? 'LOCK ' + Math.floor((charge / 6) * 100) + '%'
            : 'WARDEN ' + Math.round(nearest) + ' M');
      if (panel.textContent !== text) panel.textContent = text;
    }
  }
  return {
    alarm,
    update,
    reset,
    dispose() {
      reset();
      mesh?.dispose();
      panel?.remove();
    },
  };
}
