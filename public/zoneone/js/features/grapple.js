// Rooftop market crossings. Every crossing is one uninterrupted strip of
// pedestrian deck. An anchor never links separate rows or different markets.
import * as T from 'three';
import { registerSystem } from '../systems.js';
import {
  point,
  coords,
  quarters,
  quarterClamp,
  gates,
  length,
} from './route/path.js';
import { crossings } from './route/quarter.js';

const deck = point(0).y;
const rows = quarters.flatMap((base) =>
  crossings.map((c) => {
    const s = base + c;
    const edge = c === 24 ? 1 : -1;
    const anchors = [];
    for (const sign of [-1, 1]) {
      for (const [bracket, landing] of [
        [4.46, 1.8],
        [11.57, 14],
        [25.52, 28],
      ]) {
        const pin = point(s + edge * 1.51, bracket * sign);
        pin.y += 3.72;
        anchors.push({ pin, edge, s, lateral: sign * landing });
      }
    }
    return { s, anchors };
  }),
);
const direction = new T.Vector3();
const allowed = (s, paid) =>
  Number.isInteger(paid) &&
  paid >= 0 &&
  paid <= gates.length &&
  s >= 20 &&
  s < (gates[paid] ?? length) - 1.2;
export function targetAt(feet, eye, look, paid) {
  const { s, lateral } = coords(feet);
  if (
    !allowed(s, paid) ||
    Math.abs(feet.y - deck) > 0.08 ||
    Math.abs(lateral) > 31.5
  )
    return null;
  const row = rows.find((r) => Math.abs(s - r.s) <= 1.45);
  if (!row || !allowed(row.s, paid)) return null;
  let best = null,
    score = 0.953;
  for (const a of row.anchors) {
    const distance = Math.abs(a.lateral - lateral);
    if (distance < 6 || distance > 18.5) continue;
    const dot = direction.subVectors(a.pin, eye).normalize().dot(look);
    if (dot > score) {
      best = a;
      score = dot;
    }
  }
  return best;
}

export function zipPoint(from, anchor, f) {
  // A quick launch, a low arc beneath the wire bundles and a soft stop.
  const t = T.MathUtils.smoothstep(f, 0.095, 1);
  const s = T.MathUtils.lerp(from.s, anchor.s, t);
  const x = T.MathUtils.lerp(from.lateral, anchor.lateral, t);
  const safe = quarterClamp(s, x);
  const pos = point(safe.s, safe.lateral);
  pos.y += 0.98 * 4 * t * (1 - t);
  return pos;
}

// Stream only the nearest market's six markers per row into a single draw.
function signals(root) {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    18 * 8,
  );
  mesh.name = 'Market · crossing diamonds';
  mesh.frustumCulled = false;
  root.add(mesh);
  const axis = point(1).sub(point(0));
  const yaw = Math.atan2(axis.x, axis.z);
  const pose = new T.Object3D(),
    c = new T.Color();
  let current;
  return (s) => {
    const base = quarters.find((b) => Math.abs(s - b - 47) < 62);
    mesh.visible = base !== undefined;
    if (base === current) return;
    current = base;
    mesh.count = 0;
    if (base === undefined) return;
    for (const row of rows) {
      if (row.s < base + 20 || row.s > base + 73) continue;
      for (const { pin, edge } of row.anchors) {
        function bar(x, y, z, w, h, d, rot, tint) {
          pose.rotation.set(0, yaw, 0);
          pose.position.copy(pin);
          // Face the length of the alley. The steel support itself runs
          // back to the shop wall along the route's longitudinal axis.
          if (rot !== 0) pose.rotateY(Math.PI / 2);
          pose.translateX(x);
          pose.translateY(y);
          pose.translateZ(z);
          pose.rotateZ(rot);
          pose.scale.set(w, h, d);
          pose.updateMatrix();
          mesh.setMatrixAt(mesh.count, pose.matrix);
          mesh.setColorAt(mesh.count++, c.setRGB(...tint));
        }
        const zinc = [0.079, 0.095, 0.11],
          ice = [0.066, 2.38, 1.85];
        bar(0, 0, 0.44 * edge, 0.135, 0.14, 1.01, 0, zinc);
        bar(0, -0.24, 0.66 * edge, 0.17, 0.67, 0.16, 0, zinc);
        bar(0, 0, 0, 0.54, 0.54, 0.172, Math.PI / 4, zinc);
        bar(0, 0, 0, 0.16, 0.16, 0.245, Math.PI / 4, [3.9, 2.86, 0.8]);
        for (const dx of [-1, 1])
          for (const dy of [-1, 1])
            bar(
              0.175 * dx,
              0.175 * dy,
              0,
              0.057,
              0.54,
              0.21,
              Math.PI * 0.25 * dx * dy,
              ice,
            );
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
}

registerSystem({
  id: 'grapple',
  keys: ['KeyR', 'Pad4'],
  init(ctx) {
    const { player: p, scene, camera, state, controls, hud } = ctx;
    const info = (state.grapple = { active: false, ready: false, phase: 0 });
    const root = new T.Group(),
      markers = signals(root);
    const reticle = new T.Mesh(
      new T.TorusGeometry(0.56, 0.034, 6, 32),
      new T.MeshBasicMaterial({ color: new T.Color(1.67, 3.1, 2.7) }),
    );
    const tether = new T.Mesh(
      new T.CylinderGeometry(0.014, 0.022, 1, 7),
      new T.MeshBasicMaterial({ color: new T.Color(0.14, 1.96, 1.53) }),
    );
    const pulse = new T.Mesh(
      new T.OctahedronGeometry(0.086),
      new T.MeshBasicMaterial({ color: new T.Color(4, 3.4, 1) }),
    );
    tether.name = 'Arc tether';
    root.add(reticle, tether, pulse);
    root.traverse((o) => o.layers.set(ctx.layers.EXTERIOR));
    scene.add(root);
    root.visible = reticle.visible = pulse.visible = tether.visible = false;
    hud.addKeyHint('R / LB Grapple');
    const forward = new T.Vector3(),
      origin = new T.Vector3(),
      tip = new T.Vector3(),
      up = new T.Vector3(0, 1, 0),
      delta = new T.Vector3();
    let flight,
      shown = false;
    function aim() {
      if (
        !p.enabled ||
        !p.grounded ||
        p.swimming ||
        p.vehicle || p.bicycle ||
        state.parkour?.move ||
        !ctx.run.active ||
        ctx.run.dying
      )
        return null;
      return targetAt(
        p.pos,
        camera.position,
        camera.getWorldDirection(forward),
        state.route?.paid,
      );
    }
    function stop() {
      if (flight) controls.unlock('grapple');
      flight = null;
      info.active =
        info.ready =
        reticle.visible =
        tether.visible =
        pulse.visible =
          false;
      info.phase = 0;
    }
    const reset = ctx.events.on('run:started', () => {
      stop();
      shown = false;
    });
    const end = ctx.events.on('run:ended', stop);
    this.onKey = (_, e) => {
      if (ctx.state.outback?.active || ctx.state.wilds?.interior) return false;
      if (!['KeyR', 'Pad4'].includes(e.code) || e.repeat || flight)
        return false;
      const anchor = aim();
      if (!anchor) {
        if (p.enabled && ctx.run.active)
          hud.toast('Aim at a turquoise diamond from a market crossing', 1850);
        return false;
      }
      const from = coords(p.pos);
      flight = {
        from,
        anchor,
        elapsed: 0,
        duration: 0.34 + Math.abs(anchor.lateral - from.lateral) * 0.041,
      };
      controls.lock('grapple');
      p.vel.set(0, 0, 0);
      p.speed = 0;
      info.active = true;
      info.ready = false;
      return true;
    };
    this.onInteract = () => !!flight;
    this.update = (_, dt) => {
      root.visible = !!state.route && ctx.run.active && !ctx.run.dying;
      if (!root.visible) {
        stop();
        return;
      }
      const here = coords(p.pos);
      markers(here.s);
      if (!flight) {
        const anchor = aim();
        reticle.visible = info.ready = !!anchor;
        if (anchor) {
          reticle.position.copy(anchor.pin);
          reticle.quaternion.copy(camera.quaternion);
          if (!shown) {
            hud.toast('R / LB · Zip across the market', 2400);
            shown = true;
          }
        }
        return;
      }
      const { anchor, from, duration } = flight;
      if (
        !allowed(anchor.s, state.route?.paid) ||
        Math.abs(here.s - anchor.s) > 1.6
      ) {
        stop();
        return;
      }
      flight.elapsed += dt;
      const f = (info.phase = Math.min(1, flight.elapsed / duration));
      const pos = zipPoint(from, anchor, f);
      camera.position.add(delta.subVectors(pos, p.pos));
      p.pos.copy(pos);
      p.vel.set(0, 0, 0);
      p.speed = 0;
      p.grounded = f === 1;
      if (f === 1) {
        stop();
        return;
      }
      reticle.visible = false;
      const fp = p.mode === 'fp';
      origin.set(0.24, fp ? -0.21 : 1.3, fp ? -0.42 : 0);
      if (fp) origin.applyQuaternion(camera.quaternion).add(camera.position);
      else origin.applyAxisAngle(up, p.yaw).add(pos);
      tip.lerpVectors(
        origin,
        anchor.pin,
        T.MathUtils.smoothstep(f, 0, 0.095) *
          (1 - T.MathUtils.smoothstep(f, 0.84, 1)),
      );
      const span = delta.subVectors(tip, origin).length();
      pulse.visible = tether.visible = span > 0.09;
      tether.position.lerpVectors(origin, tip, 0.5);
      tether.scale.y = span;
      tether.quaternion.setFromUnitVectors(up, delta.normalize());
      pulse.position.lerpVectors(origin, tip, 1 - ((f * 2) % 1));
    };
    this.dispose = () => {
      stop();
      reset();
      end();
      root.removeFromParent();
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
      delete state.grapple;
    };
  },
});
