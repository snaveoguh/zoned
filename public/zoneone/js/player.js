// You: a body, a bodycam, and a third-person camera.
// Collision: a vertical capsule (radius R) against the level's AABBs, with step-up. The AABBs are the
// builder's live collider list (build.js): add / remove them with builder.addCollider / removeCollider.
import * as THREE from 'three';
import { patchMaterial } from './materials.js';

const R = 0.26, STEP = 0.34, EYE = 1.66, CROUCH_EYE = 1.08;

// Boom length, elevation from the eye, shoulder offset and optical tilt.
// Aim slightly above the rider so the path ahead stays in the upper frame.
const views = [
  { distance: 2.4, elevation: .08, shoulder: .42, tilt: .044 },
  { distance: 5.6, elevation: .355, shoulder: .28, tilt: .238 },
  { distance: 8, elevation: .68, shoulder: .12, tilt: .556 },
];
const boomRay = new THREE.Ray(), padded = new THREE.Box3(), hit = new THREE.Vector3();

function makeBody() {
  const mat = (c, r = 0.9) => patchMaterial(new THREE.MeshStandardMaterial({ color: c, roughness: r }), { boxProj: true });
  const jacket = mat(0x3b4033), jeans = mat(0x2c3441), boot = mat(0x1d1a17, 0.7), skin = mat(0xa97c63, 0.6), shirt = mat(0x6d6258);
  const g = new THREE.Group();
  const part = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const pivot = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); return p; };
  const hips = part(new THREE.BoxGeometry(0.36, 0.2, 0.22), jeans, 0, 0.94, 0);
  const torso = part(new THREE.CapsuleGeometry(0.17, 0.36, 6, 14), jacket, 0, 1.27, 0); torso.scale.set(1.15, 1, 0.78);
  part(new THREE.CylinderGeometry(0.055, 0.06, 0.09, 10), skin, 0, 1.56, 0);
  const head = part(new THREE.SphereGeometry(0.115, 18, 14), skin, 0, 1.7, 0.01); head.scale.set(0.9, 1.08, 1);
  part(new THREE.SphereGeometry(0.118, 18, 10, 0, Math.PI * 2, 0, 1.3), mat(0x2a2420, 1), 0, 1.72, -0.005, head.parent).scale.set(0.92, 1, 1.04);
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const hip = pivot(sx * 0.1, 0.92, 0);
    part(new THREE.CapsuleGeometry(0.07, 0.36, 4, 10), jeans, 0, -0.22, 0, hip);
    const knee = new THREE.Group(); knee.position.set(0, -0.44, 0); hip.add(knee);
    part(new THREE.CapsuleGeometry(0.06, 0.34, 4, 10), jeans, 0, -0.2, 0, knee);
    const foot = part(new THREE.BoxGeometry(0.11, 0.1, 0.27), boot, 0, -0.42, 0.05, knee);
    legs.push({ hip, knee, foot });
    const sh = pivot(sx * 0.24, 1.45, 0);
    part(new THREE.CapsuleGeometry(0.055, 0.25, 4, 10), jacket, 0, -0.16, 0, sh);
    const el = new THREE.Group(); el.position.set(0, -0.32, 0); sh.add(el);
    part(new THREE.CapsuleGeometry(0.048, 0.22, 4, 10), jacket, 0, -0.14, 0, el);
    part(new THREE.BoxGeometry(0.07, 0.1, 0.05), skin, 0, -0.32, 0.01, el);
    arms.push({ sh, el });
  }
  part(new THREE.BoxGeometry(0.2, 0.12, 0.04), shirt, 0, 1.18, 0.135); // the bodycam itself, on the chest
  return { g, head, legs, arms, torso, hips };
}

export class Player {
  constructor(scene, camera, world) {   // world: the level's Builder (the collider list + its ray test)
    this.cam = camera; this.world = world; this.col = world.colliders;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.grounded = false; this.crouch = 0;
    this.mode = 'fp'; this.setViewPreset(1); this.viewTilt = 0; this.stride = 0; this.speed = 0;
    this.keys = {}; this.locked = false; this.enabled = false; this.bob = 0;
    this.sprinting = false;
    this.sprintBurst = this.sprintLean = this.burstCooldown = 0;
    this.lookLag = new THREE.Vector2();
    const b = makeBody(); this.body = b; b.g.traverse((o) => o.layers.set(1));
    scene.add(b.g);
    this.torch = new THREE.SpotLight(0xfff1dc, 0, 18, 0.5, 0.55, 2);
    this.torch.castShadow = true; this.torch.shadow.mapSize.set(512, 512); this.torch.shadow.bias = -0.0008;
    this.torch.shadow.camera.near = 0.15;
    scene.add(this.torch, this.torch.target);
    this.torchOn = false;
    this.camOff = new THREE.Vector3();
    this.compression = 0;
    this.bank = 0;
    this.rideOffset = 0;
    this.viewPan = 1;
    this.panOffset = new THREE.Vector3();
    this.lastMode = this.mode;
    this.reducePan = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    addEventListener('keydown', (e) => { this.keys[e.code] = true; });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    // A key released in another tab never sends this window its keyup.
    addEventListener('blur', () => {
      for (const code in this.keys) this.keys[code] = false;
    });
    addEventListener('mousemove', (e) => {
      if (!this.locked || !this.enabled) return;
      this.yaw -= e.movementX * 0.0022; this.pitch -= e.movementY * 0.0022;
      this.lookLag.x += e.movementX * 0.0004; this.lookLag.y += e.movementY * 0.0004;
      this.pitch = Math.max(-1.45, Math.min(1.42, this.pitch));
    });
  }
  // ---- collision against AABBs (capsule as a column)
  _blocked(p, y0, y1, out) {
    for (const b of this.col) {
      if (b.max.y <= y0 || b.min.y >= y1) continue;
      const cx = Math.max(b.min.x, Math.min(p.x, b.max.x)), cz = Math.max(b.min.z, Math.min(p.z, b.max.z));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x += dx / d * (R - d); p.z += dz / d * (R - d); }
        else { // centre inside the box: push out along the shallowest axis
          const ox = Math.min(p.x - b.min.x, b.max.x - p.x), oz = Math.min(p.z - b.min.z, b.max.z - p.z);
          if (ox < oz) p.x += (p.x - b.min.x < b.max.x - p.x ? -(ox + R) : ox + R); else p.z += (p.z - b.min.z < b.max.z - p.z ? -(oz + R) : oz + R);
        }
        out && (out.hit = true);
      }
    }
  }
  _ground(p, from) {
    if (this.portGround) return this.portGround(p, from);
    let best = -1e9;
    for (const b of this.col) {
      if (b.max.y > from + STEP || b.max.y < from - 4) continue;
      if (p.x + R * 0.6 < b.min.x || p.x - R * 0.6 > b.max.x || p.z + R * 0.6 < b.min.z || p.z - R * 0.6 > b.max.z) continue;
      best = Math.max(best, b.max.y);
    }
    if (best === 62.75 && this.streetY) {
      const top = this.streetY(p);
      if (top <= from + STEP) best = top;
    }
    return best;
  }
  _ceiling(p, from) {
    let best = 1e9;
    for (const b of this.col) {
      if (b.min.y < from + 0.5) continue;
      if (p.x < b.min.x - R * .5 || p.x > b.max.x + R * .5 || p.z < b.min.z - R * .5 || p.z > b.max.z + R * .5) continue;
      best = Math.min(best, b.min.y);
    }
    return best;
  }
  setViewPreset(index) {
    if (!Number.isInteger(index) || !views[index]) return;
    this.viewPreset = index;
    this.tpDist = views[index].distance;
  }
  rayDist(o, dir, max) {
    // The outback swaps in local boxes. Include clearance for the near plane.
    boomRay.set(o, dir);
    for (const box of this.col) {
      padded.copy(box).expandByScalar(.093);
      if (padded.containsPoint(o)) continue;
      if (boomRay.intersectBox(padded, hit)) max = Math.min(max, hit.distanceTo(o));
    }
    return max;
  }

  update(dt, gp) {
    const k = this.keys;
    this.burstCooldown = Math.max(0, this.burstCooldown - dt);
    if (!this.enabled || this.vehicle || this.skate || this.bicycle || this.swimming) {
      this.sprinting = false;
      this.sprintBurst = this.sprintLean = 0;
    }
    if (this.vehicle) { this.vehicle.tick(dt,gp); return; }
    if (this.bicycle) {
      this.bicycle.tick(dt, gp);
      this.animate(dt);
      this.placeCamera(dt);
      return;
    }
    if (!this.skate && this.traverse?.(dt, gp)) { this.animate(dt); this.placeCamera(dt); return; }
    const wasGrounded = this.grounded;
    const landingSpeed = -this.vel.y;
    if (this.skate) this.skate.tick(dt, gp);
    else {
      let fx = 0, fz = 0;
      if (this.enabled) {
        fz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
        fx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
        if (gp) { fx += gp.mx; fz += gp.mz; this.yaw -= gp.lx * dt * 2.4; this.pitch = Math.max(-1.45, Math.min(1.42, this.pitch - gp.ly * dt * 1.8)); }
      }
      const crouching = k.KeyC || k.ControlLeft || gp?.crouch;
      const ceil = this._ceiling(this.pos, this.pos.y);
      const wantCrouch = crouching || ceil - this.pos.y < 1.8;
      this.crouch += ((wantCrouch ? 1 : 0) - this.crouch) * Math.min(1, dt * 8);
      const run = !!(k.ShiftLeft || k.ShiftRight || gp?.run) && !wantCrouch;
      const forward = run && fz > .5;
      // Launch on a fresh forward sprint, then settle into a long stride.
      // Holding Shift through a landing never buys another burst.
      if (forward && !this.sprinting && this.grounded && !this.burstCooldown) {
        this.sprintBurst = 1;
        this.burstCooldown = .95;
      }
      this.sprinting = forward;
      this.sprintBurst = forward && this.grounded ? Math.max(0, this.sprintBurst - dt / .38) : 0;
      const maxV = wantCrouch ? 1.2 : forward ? 6.6 + 2.4 * this.sprintBurst : run ? 4.4 : 1.6;
      const len = Math.hypot(fx, fz) || 1;
      const sx = Math.sin(this.yaw), cz = Math.cos(this.yaw);
      const wx = (-sx * fz + cz * fx) / len * maxV * Math.min(1, Math.hypot(fx, fz));
      const wz = (-cz * fz - sx * fx) / len * maxV * Math.min(1, Math.hypot(fx, fz));
      // Ease into a sprint, brake more firmly and preserve momentum in air.
      const reversing = wx * this.vel.x + wz * this.vel.z < 0;
      // Signed turn from actual momentum to desired heading in the ground plane.
      const turn = (this.vel.x * wz - this.vel.z * wx) / Math.max(1, this.speed * maxV);
      const bank = forward && this.grounded ? THREE.MathUtils.clamp(2.4 * turn + .48 * fx, -1, 1) : 0;
      this.sprintLean += (bank - this.sprintLean) * -Math.expm1(-dt * 10);
      // Preserve the impulse between wall contacts while allowing air steering.
      const rate = !this.grounded ? (this.wallCarry ? .48 : 2) : reversing ? 14 : !(fx || fz) ? 16 : forward ? 9 + 15 * this.sprintBurst : run ? 8.5 : 11;
      const response = -Math.expm1(-dt * rate);
      this.vel.x += (wx - this.vel.x) * response;
      this.vel.z += (wz - this.vel.z) * response;
      this.vel.y -= 9.81 * dt;
      if (this.enabled && this.grounded && (this.traverse ? this.jumpEdge : (k.Space || gp?.jump))) { this.vel.y = 3.4; this.grounded = false; }
    }
    // integrate in substeps
    const n = Math.ceil(Math.max(0.0001, this.vel.length() * dt) / 0.08);
    for (let i = 0; i < n; i++) {
      const p = this.pos;
      p.x += this.vel.x * dt / n; p.z += this.vel.z * dt / n;
      this._blocked(p, p.y + STEP, p.y + 1.7 - this.crouch * 0.6, null);
      p.y += this.vel.y * dt / n;
      const gy = this._ground(p, p.y - this.vel.y * dt / n);
      if (p.y <= gy || (this.grounded && this.vel.y <= 0 && gy >= 62.75 && p.y-gy < .19 && this.streetY)) { p.y = gy; if (this.vel.y < 0) this.vel.y = 0; this.grounded = true; }
      else if (p.y - gy > 0.05) this.grounded = false;
      const cy = this._ceiling(p, p.y);
      if (p.y + 1.75 - this.crouch * 0.6 > cy && this.vel.y > 0) this.vel.y = 0;
    }
    if (!wasGrounded && this.grounded && landingSpeed > 2)
      this.compression = Math.min(.115, (landingSpeed - 2) * .027);
    // Standalone motor fallback only. Never recycle a falling player into the sky.
    if (!this.traverse && this.pos.y < -30) {
      this.pos.copy(this.world.o || new THREE.Vector3(0, 60, 0)).add(new THREE.Vector3(3.15, 0, 6.6));
      this.vel.set(0, 0, 0);
    }
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    // One heel strike per step. Share the distance scale with the visible gait.
    const stepLength = .76 + .60 * THREE.MathUtils.clamp((this.speed - 1.8) / 2.6, 0, 1) + .18 * Math.max(0, this.speed - 4.4) - .15 * this.crouch;
    this.stride += this.speed * dt * Math.PI / (1.2 * stepLength);
    this.animate(dt);
    this.placeCamera(dt);
  }

  animate(dt) {
    const b = this.body, s = Math.min(1, this.speed / 1.6), ph = this.stride * 1.2;
    b.g.position.copy(this.pos);
    b.g.rotation.y = this.yaw + Math.PI;   // the body is modelled facing +z
    // first person: shift the body back so the camera sits just in front of the neck
    const back = this.mode === 'fp' ? 0.14 : 0;
    b.g.position.x += Math.sin(this.yaw) * back; b.g.position.z += Math.cos(this.yaw) * back;
    b.g.position.y -= this.crouch * 0.42;
    b.legs.forEach((l, i) => {
      const a = Math.sin(ph + i * Math.PI) * 0.55 * s;
      l.hip.rotation.x = a + this.crouch * -1.1;
      l.knee.rotation.x = Math.max(0, -Math.sin(ph + i * Math.PI + 0.9)) * 0.9 * s + this.crouch * 1.9;
    });
    b.arms.forEach((a, i) => { a.sh.rotation.x = -Math.sin(ph + i * Math.PI) * 0.4 * s; a.el.rotation.x = -0.25 - s * 0.2; a.sh.rotation.z = (i ? -1 : 1) * 0.06; });
    b.torso.rotation.x = this.crouch * 0.35;
    b.head.visible = this.mode !== 'fp';
    b.head.parent.children.forEach((c) => { if (c.position.y > 1.6) c.visible = this.mode !== 'fp'; });
  }

  placeCamera(dt) {
    this.compression *= Math.exp(-dt * 10);
    const sideSpeed = this.vel.x * Math.cos(this.yaw) - this.vel.z * Math.sin(this.yaw);
    this.bank += (THREE.MathUtils.clamp(-.009 * sideSpeed, -.035, .035) - this.bank) * -Math.expm1(-8 * dt);
    const eye = this.bicycle ? 1.584 + .1 * (this.bicycle.stand || 0) : this.swimming ? 1.30 : EYE - (EYE - CROUCH_EYE) * this.crouch - this.compression;
    // bodycam: bob with the gait, lag a touch behind the head, roll into turns
    const s = this.grounded && !this.swimming && !this.bicycle ? Math.min(1, this.speed / 1.6) : 0;
    this.bob += dt * 6;
    const by = Math.sin(this.stride * 1.2) ** 2 * (this.mode === 'fp' ? 0.01 : 0.004) * s + Math.sin(this.bob * 0.21) * 0.004;
    const bx = Math.sin(this.stride * 0.6) * 0.012 * s;
    this.lookLag.multiplyScalar(Math.exp(-dt * 7));
    const head = new THREE.Vector3(this.pos.x, this.pos.y + eye + by, this.pos.z);
    // Follow the rider's rise without copying every tyre displacement into the lens.
    const bike = this.bicycle;
    const target = bike ? (bike.hover ?? .2) * (bike.progress ?? 1) + (bike.lift || 0) - .09 * (bike.squash || 0) : 0;
    const close = this.mode === 'fp';
    this.rideOffset = close ? target : THREE.MathUtils.damp(this.rideOffset, target, 12, dt);
    head.y += this.rideOffset;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch + this.lookLag.y, this.yaw + this.lookLag.x, -this.lookLag.x * 1.4 + bx * 0.3 + this.bank, 'YXZ'));
    if (this.lastMode !== this.mode) {
      this.lastMode=this.mode;
      this.viewPan=this.reducePan?1:0;
      this.panOffset.copy(this.cam.position).sub(head);
    }
    if (this.mode === 'fp') {
      if (this.bicycle) {
        head.x -= Math.sin(this.bicycle.heading)*(.22 + .09 * (this.bicycle.stand || 0));
        head.z -= Math.cos(this.bicycle.heading)*(.22 + .09 * (this.bicycle.stand || 0));
      }
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
      head.addScaledVector(fwd, 0.08);
      head.x += Math.cos(this.yaw) * bx; head.z -= Math.sin(this.yaw) * bx;
      this.cam.position.copy(head); this.cam.quaternion.copy(q);
    } else {
      const preset = views[this.viewPreset];
      // Preserve the full look range near the poles without orbiting upside down.
      const lift = Math.min(preset.elevation, Math.max(0, 1.49 + this.pitch));
      const desired = new THREE.Vector3(preset.shoulder, Math.sin(lift) * this.tpDist, Math.cos(lift) * this.tpDist).applyQuaternion(q);
      const ease = this.reducePan || !dt ? 1 : -Math.expm1(-12 * dt);
      this.camOff.lerp(desired, ease);
      // Sweep the actual eased offset, including its lateral component.
      const len = this.camOff.length();
      if (len > .001) {
        const dir = this.camOff.clone().divideScalar(len);
        const clear = Math.max(.025, this.rayDist(head, dir, len + .05) - .05);
        this.camOff.clampLength(0, clear);
      }
      this.cam.position.copy(head).add(this.camOff);
      this.cam.quaternion.copy(q);
    }
    const tilt = close ? 0 : Math.min(views[this.viewPreset].tilt, Math.max(0, 1.49 + this.pitch));
    this.viewTilt = this.reducePan || !dt ? tilt : THREE.MathUtils.damp(this.viewTilt, tilt, 10, dt);
    this.cam.rotateX(-this.viewTilt);
    if (this.viewPan < 1) {
      this.viewPan=Math.min(1,this.viewPan+dt/.44);
      const t=THREE.MathUtils.smoothstep(this.viewPan,0,1);
      const offset=this.cam.position.sub(head).lerp(this.panOffset,1-t);
      const len=offset.length();
      if(len>.08) {
        offset.normalize();
        const clear=Math.max(.06,this.rayDist(head,offset,len+.11)-.11);
        offset.multiplyScalar(Math.min(len,clear));
      }
      offset.add(head);
    }
    if (this.swimming) this.cam.position.y = Math.max(1.52, this.cam.position.y);
    // torch rides on the chest cam
    const chest = new THREE.Vector3(this.pos.x, this.pos.y + 1.2 - this.crouch * 0.4, this.pos.z);
    this.torch.position.copy(chest).add(new THREE.Vector3(-Math.sin(this.yaw) * 0.2, 0, -Math.cos(this.yaw) * 0.2));
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    this.torch.target.position.copy(this.torch.position).addScaledVector(look, 4);
    this.torch.intensity += ((this.torchOn ? 22 : 0) - this.torch.intensity) * Math.min(1, dt * 12);
  }
}
