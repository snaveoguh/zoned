import * as T from 'three';

const desks = [4, -2, -8];
const { abs, sin, cos, hypot, atan2, min, max } = Math;

// The three aisles are continuous. Connect the open corners of the desks
// so the figures round the furniture instead of passing through its drawers.
const corners = [];
for (const z of desks)
  for (const side of [-1, 1])
    for (const x of [-7.4, -2.2, 2.2, 7.4]) corners.push({ x, z: z + side * 1.28 });

function clear(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const z of desks) {
    const lo = z - 1.028, hi = z + 1.028;
    if (max(a.z, b.z) < lo || min(a.z, b.z) > hi) continue;
    const start = dz ? T.MathUtils.clamp((lo - a.z) / dz, 0, 1) : 0;
    const end = dz ? T.MathUtils.clamp((hi - a.z) / dz, 0, 1) : 1;
    const x0 = a.x + dx * start, x1 = a.x + dx * end;
    const left = min(x0, x1), right = max(x0, x1);
    if ((left < 7.152 && right > 2.448) || (left < -2.448 && right > -7.152))
      return false;
  }
  return true;
}

const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const links = corners.map(a => corners.filter(b => a !== b && clear(a, b)));
function waypoint(a, b) {
  if (clear(a, b)) return b;
  let best = Infinity, waypoint = a;
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i];
    if (!clear(a, c)) continue;
    const first = dist(a, c);
    if (first + dist(c, b) >= best) continue;
    if (clear(c, b)) {
      best = first + dist(c, b);
      waypoint = c;
    } else {
      for (const d of links[i]) {
        const cost = first + dist(c, d) + dist(d, b);
        if (cost < best && clear(d, b)) {
          best = cost;
          waypoint = c;
        }
      }
    }
  }
  return waypoint;
}

const ceramic = [.92, .88, .79], joint = [.018, .024, .033], gilt = [.57, .27, .07];
const red = [5.2, .042, .007], cool = [.18, 2.6, 3.5];

function model(ctx, root, side) {
  const group = new T.Group();
  group.name = 'The Lens · Porcelain usher';
  root.add(group);
  const ball = new T.SphereGeometry(.5, 12, 10);
  function batch(material, count) {
    const mesh = new T.InstancedMesh(ball, material, count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  const shell = batch(ctx.patchMaterial(new T.MeshStandardMaterial({
    roughness: .21, metalness: .12, emissive: 0x171818,
  })), 78);
  shell.castShadow = shell.receiveShadow = true;
  const glow = batch(new T.MeshBasicMaterial(), 10);
  const shadow = new T.Mesh(new T.CircleGeometry(.62, 24),
    new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .47, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .013;
  group.add(shadow);
  group.traverse(o => o.layers.set(ctx.layers.DYNAMIC));
  const o = new T.Object3D(), tint = new T.Color();
  function part(color, x, y, z, w, h, d, rx = 0, rz = 0) {
    const mesh = color === cool || color === red ? glow : shell;
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, 0, rz);
    o.updateMatrix();
    mesh.setMatrixAt(mesh.count, o.matrix);
    mesh.setColorAt(mesh.count++, tint.setRGB(...color));
  }

  function pose(time, stride, hunting, moving) {
    shell.count = glow.count = 0;
    const light = hunting ? red : cool;
    const bob = .035 * cos(2 * stride) * moving + .025 * sin(time * 1.6);
    const y = 1.97 + bob, lean = hunting ? .24 : .055;
    // Narrow waist, black vertebrae and overlapping ribs under a glazed shell.
    part(joint, 0, y - .24, .03, .25, 1.1, .23, lean);
    part(ceramic, 0, y - .59, 0, .42, .33, .28);
    for (let i = 0; i < 4; i++)
      part(i === 2 ? gilt : ceramic, 0, y - .41 + .091 * i, .04, .28 + i*.044, .065, .31);
    part(ceramic, 0, y + .075, .09, .64, .54, .42, lean);
    part(joint, 0, y + .09, .284, .115, .28, .05);
    part(light, 0, y + .11, .31, .031, .19, .016);
    part(joint, 0, y + .39, .09, .13, .46, .13, lean);
    // The mask tilts independently. A single hairline of light splits the face.
    const nod = hunting ? -.14 * side : .24 * sin(.8 * time + side);
    const head = y + .66, nose = lean + .045;
    part(joint, 0, head, nose, .353, .56, .35);
    part(light, 0, head + .04, nose + .173, .014, .33, .06);
    for (const s of [-1, 1]) {
      part(ceramic, .093*s, head + nod*s*.1, nose+.092, .171, .55, .26, -.13, nod-.09*s);
      part(joint, .083*s, head+.023+nod*s*.1, nose+.216, .133, .067, .034, 0, nod+.18*s);
      part(light, .081*s, head+.023+nod*s*.1, nose+.231, .032, .036, .018);
      part(gilt, s*.18, head+.13, nose-.04, .031, .52, .04, -.37, -.16*s);
      // Arms hang below the knees until the pursuit starts.
      const swing = s * sin(stride) * moving;
      const reach = hunting ? .57 + .16*swing : .085 - swing*.25;
      const wrist = .02 + reach * 1.23;
      const palm = y - 1.09 + reach * .39;
      part(joint, s*.37, y+.18, .044, .21, .21, .21);
      part(ceramic, s*.407, y+.22, .05, .27, .31, .297, 0, s*.52);
      part(joint, s*.465, y-.076, .02+reach*.26, .106, .68, .113, -reach*.85, s*.19);
      part(ceramic, s*.466, y-.046, .013+reach*.23, .158, .48, .17, -reach*.85, s*.19);
      part(gilt, s*.52, y-.36+reach*.115, .015+reach*.51, .145, .148, .147);
      part(ceramic, s*.514, y-.727+reach*.24, .019+reach*.87, .14, .81, .148, -reach);
      part(joint, s*.507, palm, wrist, .142, .19, .119, -reach);
      for (let j = -1; j <= 1; j++)
        part(ceramic, s*.507 + .058*j, palm-.18, wrist+reach*.21, .032, .32-.06*abs(j), .042, -reach, .13*j);
      const step = .39*swing, lift = .17*max(0, s*cos(stride))*moving;
      part(joint, s*.144, 1.03+bob, step*.56+.045, .17, .78, .17, -step*1.6);
      part(ceramic, s*.144, 1.053+bob, step*.56+.05, .22, .64, .208, -step*1.6);
      part(gilt, s*.144, .706+lift*.64, step+.08, .155, .166, .16);
      part(joint, s*.144, .39+lift, step, .105, .71, .099, .21);
      part(ceramic, s*.144, .439+lift, step+.028, .135, .52, .131, .21);
      part(joint, s*.144, .092+lift, step, .146, .171, .327);
    }
    for (const m of [shell, glow]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
  }
  return { group, pose, dispose() {
    group.removeFromParent();
    for (const obj of [shell, glow, shell.material, glow.material, shadow.geometry, shadow.material, ball])
      obj.dispose();
  } };
}

export function porcelain(ctx, root) {
  const info = ctx.state.lobby, p = ctx.player;
  const panel = ctx.hud.addPanel(document.createElement('div'), { slot: 'bl' });
  panel.style.cssText = 'padding:7px 10px;background:#0a101adb;border-left:3px solid currentColor';
  const figures = [-1, 1].map(side => ({
    side, ...model(ctx, root, side), stride: 0, station: 0,
    route: [
      {x: side*8.6, z: side*4.6 - 4},
      {x: side*8.6, z: 6.2},
      {x: side*1.3, z: 6.2},
      {x: side*1.3, z: -11.5},
      {x: side*8.6, z: -11.5},
    ],
  }));
  let clock = 0, grace = 0, active = false;
  function reset() {
    info.hidden = info.pursuit = false;
    panel.hidden = true;
    grace = .95;
    clock = 0;
    for (const f of figures) {
      const home = f.route[0];
      f.group.position.set(home.x, 0, home.z);
      f.group.rotation.y = f.stride = 0;
      f.station = 1;
      f.group.visible = false;
    }
  }
  reset();
  function update(dt, inside) {
    if (!inside || !ctx.run.active) {
      if (active) reset();
      active = false;
      return;
    }
    active = true;
    if (ctx.state.hud?.paused || !p.enabled) dt = 0;
    clock += dt;
    const x = p.pos.x - root.position.x, z = p.pos.z - root.position.z;
    const trespass = !info.paid && z < 8;
    const cover = abs(abs(x) - 4.8) <= 1.8 && desks.some(row => {
      const gap = abs(z - row);
      return gap >= 1.2 && gap <= 2.2;
    });
    info.hidden = trespass && cover && p.crouch > .52;
    const pursue = trespass && !info.hidden;
    if (pursue && !info.pursuit) ctx.sound.burst(640, 3, .24, .21);
    info.pursuit = pursue;
    grace = pursue ? max(0, grace - dt) : .95;
    panel.hidden = !trespass;
    if (trespass) {
      const line = info.hidden ? 'HIDDEN  ·  WAIT FOR THE USHERS TO PASS' :
        cover ? 'HOLD C  ·  HIDE AT THE DESK' : 'PURSUIT  ·  CROUCH BY A DESK TO HIDE';
      if (line !== panel.textContent) {
        panel.textContent = line;
        panel.style.color = info.hidden ? '#6bffc4' : '#ff977b';
      }
    }
    const player = { x, z };
    for (const f of figures) {
      const pos = f.group.position;
      f.group.visible = true;
      if (!pursue && dist(pos, f.route[f.station]) < .12)
        f.station = (f.station + 1) % f.route.length;
      const goal = pursue ? player : f.route[f.station];
      const target = waypoint(pos, goal);
      const d = dist(pos, target);
      const speed = pursue ? grace > 0 ? .36 : 3.32 : 1.17;
      const step = min(d, speed * dt);
      if (d > .001) {
        const angle = atan2(target.x - pos.x, target.z - pos.z) - f.group.rotation.y;
        f.group.rotation.y += atan2(sin(angle), cos(angle)) * (1 - Math.exp(-9 * dt));
        pos.x += (target.x - pos.x) * step / d;
        pos.z += (target.z - pos.z) * step / d;
      }
      f.stride += step * 3.75;
      f.pose(clock, f.stride, pursue, min(1, d * 4));
      if (pursue && !grace && dt > 0 && dist(pos, player) < 1.03 && clear(pos, player)) {
        reset();
        info.caught();
        return;
      }
    }
  }
  return { update, dispose() {
    panel.remove();
    for (const f of figures) f.dispose();
  } };
}
