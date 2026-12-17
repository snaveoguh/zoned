import { Box3, Matrix4, Vector3 } from 'three';
import { WATER_Y } from '../../exterior.js';
import { FLAT } from '../../build.js';

const RADIUS = 26,
  FLOAT = WATER_Y - 1.06;

// The flood contains instanced low buildings, submerged cars and leaning
// lamp posts. Only copy bounds near this block into the player's collider list.
export function swimming(ctx, bounds) {
  const { player: p, builder, exterior, O } = ctx;
  const x = O.x + FLAT.x1 / 2,
    z = O.z + FLAT.z1 / 2;
  const center = new Vector3(x, WATER_Y, z);
  const transform = new Matrix4(),
    box = new Box3();
  for (const mesh of exterior?.root.children || []) {
    if (
      !mesh.isInstancedMesh ||
      mesh === exterior.blocks ||
      mesh === exterior.roofs ||
      mesh.name === 'estate'
    )
      continue;
    const geo = mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      box
        .copy(geo.boundingBox)
        .applyMatrix4(transform.premultiply(mesh.matrixWorld));
      if (
        box.min.y > WATER_Y + 1 ||
        box.max.y < FLOAT ||
        box.distanceToPoint(center) > RADIUS + 1
      )
        continue;
      bounds.push(builder.addCollider(box.clone()));
    }
  }

  let time = 0;
  const aim = new Vector3(),
    offset = new Vector3();
  return {
    enter() {
      time = 0;
      p.pos.y = FLOAT;
      p.vel.set(0, 0, 0);
      p.speed = p.crouch = 0;
      p.grounded = false;
      p.placeCamera(0);
    },
    move(dt, gp) {
      if (dt <= 0) return;
      const k = p.keys;
      let side = 0,
        forward = 0;
      if (p.enabled) {
        side =
          Number(!!(k.KeyD || k.ArrowRight)) -
          Number(!!(k.KeyA || k.ArrowLeft)) +
          (gp?.mx || 0);
        forward =
          Number(!!(k.KeyW || k.ArrowUp)) -
          Number(!!(k.KeyS || k.ArrowDown)) +
          (gp?.mz || 0);
        p.yaw -= (gp?.lx || 0) * dt * 2.4;
        p.pitch = Math.max(
          -1.45,
          Math.min(1.42, p.pitch - (gp?.ly || 0) * dt * 1.8),
        );
      }
      const speed =
        (k.ShiftLeft || gp?.run ? 2.45 : 1.4) /
        Math.max(1, Math.hypot(side, forward));
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw);
      const vx = (side * c - forward * s) * speed,
        vz = (-side * s - forward * c) * speed;
      const { pos, vel } = p;
      // Integrate dv/dt = 5(target - v) exactly, then resolve each short step.
      const steps = Math.ceil(dt * 30),
        h = dt / steps,
        drag = 1 - Math.exp(-5 * h);
      for (let i = 0; i < steps; i++) {
        const oldX = pos.x,
          oldZ = pos.z;
        pos.x += vx * h + ((vel.x - vx) * drag) / 5;
        pos.z += vz * h + ((vel.z - vz) * drag) / 5;
        vel.x += (vx - vel.x) * drag;
        vel.z += (vz - vel.z) * drag;
        const r = Math.hypot(pos.x - x, pos.z - z);
        if (ctx.state.port?.inside) ctx.state.port.swimLimit(pos);
        else if (r > RADIUS) {
          pos.x = x + ((pos.x - x) * RADIUS) / r;
          pos.z = z + ((pos.z - z) * RADIUS) / r;
        }
        p._blocked(pos, FLOAT, WATER_Y + 0.68);
        p.speed = Math.hypot(pos.x - oldX, pos.z - oldZ) / h;
        p.stride += p.speed * h * 1.8;
      }
      time += dt;
      pos.y =
        FLOAT + 0.045 * Math.sin(2.8 * time) + 0.024 * Math.sin(p.stride * 1.4);
      p.crouch = 0;
      p.grounded = false;
    },
    camera() {
      // In shoulder view an upward look can swing the camera under water
      // or start the normal camera collision ray inside the tower.
      const cam = p.cam.position;
      cam.y = Math.max(cam.y, WATER_Y + 0.2);
      if (p.mode !== 'tp') return;
      aim.copy(p.pos);
      aim.y += 1.6;
      offset.subVectors(cam, aim);
      const d = offset.length();
      if (d < 0.001) return;
      const hit = builder.rayDist(aim, offset.normalize(), d);
      if (hit < d) cam.copy(aim).addScaledVector(offset, Math.max(0.04, hit - 0.12));
    },
  };
}
