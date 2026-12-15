// The distances are metres per full stride on the 0.52-scale fox rig.
// Phase zero for each leg is the first contact in the authored clip.
const strides = { walk: 0.635, trot: 0.645 };
export function cycleSpeed(action, speed) {
  const c = action.getClip();
  return strides[c.name] && speed > 0
    ? (speed * c.duration) / strides[c.name]
    : 1;
}

export function legs(model, procedural, T) {
  const dog = model.parent;
  const v = () => new T.Vector3(),
    q = () => new T.Quaternion();
  model.updateWorldMatrix(true, true);
  const chains = [];
  for (const front of [true, false])
    for (const left of [true, false]) {
      const joint = (part) =>
        model.getObjectByName(
          (front ? 'front' : 'back') +
            '_leg_' +
            part +
            '_' +
            (left ? 'l' : 'r'),
        );
      const upper = joint('upper'),
        knee = joint('lower'),
        ankle = joint('ankle'),
        paw = joint(front ? 'foot' : 'toe');
      const pad = joint('foot');
      const facing = dog
        .getWorldQuaternion(q())
        .invert()
        .multiply(ankle.getWorldQuaternion(q()));
      const padRest = pad.quaternion.clone();
      procedural.push(upper, knee, ankle, pad);
      chains.push({
        pad,
        facing,
        padRest,
        upper,
        knee,
        ankle,
        paw,
        front,
        left,
        walk: front ? (left ? 0.84 : 0.46) : left ? 0.79 : 0.19,
        trot: front ? (left ? 0 : 0.54) : left ? 0.54 : 0,
      });
    }
  const hip = v(),
    bend = v(),
    end = v(),
    toe = v(),
    target = v(),
    axis = v(),
    pole = v(),
    delta = v();
  const a = v(),
    b = v(),
    parentInv = q(),
    rotate = q(),
    initial = q();
  // Rotate in world space while preserving each joint's authored twist.
  function aim(bone, from, to, origin) {
    bone.parent.getWorldQuaternion(parentInv).invert();
    a.subVectors(from, origin).normalize().applyQuaternion(parentInv);
    b.subVectors(to, origin).normalize().applyQuaternion(parentInv);
    bone.quaternion.premultiply(rotate.setFromUnitVectors(a, b));
    bone.updateWorldMatrix(false, false);
  }
  return (ground, walking, action) => {
    model.updateWorldMatrix(true, true);
    const clip = action.getClip(),
      pose = clip.name,
      stride = strides[pose];
    for (const leg of chains) {
      const { upper, knee, ankle, paw, front, left } = leg;
      hip.setFromMatrixPosition(upper.matrixWorld);
      bend.setFromMatrixPosition(knee.matrixWorld);
      end.setFromMatrixPosition(ankle.matrixWorld);
      toe.setFromMatrixPosition(paw.matrixWorld);
      const y = front ? 0.02 : 0.016;
      target.copy(toe);
      target.y = ground + y;
      if (!walking && action.getEffectiveWeight() < 1) continue;
      if (walking && stride) {
        const phase = (action.time / clip.duration + 1 - leg[pose]) % 1;
        const stance = pose === 'trot' ? 0.49 : 0.5;
        const swing = Math.max(0, (phase - stance) / (1 - stance));
        const z =
          (front ? 0.262 : -0.342) +
          stride * (stance * 0.5 - phase + swing * swing * (3 - 2 * swing));
        target
          .set((left ? 1 : -1) * (front ? 0.079 : 0.083), 0, z)
          .applyMatrix4(dog.matrixWorld);
        target.y =
          ground + y + (front ? 0.077 : 0.066) * Math.sin(Math.PI * swing);
        target.lerp(toe, 1 - action.getEffectiveWeight());
        // Unroll the pad during swing. Keep the bind-pose pad flat in stance
        // so tilted toe bones cannot drive the visible nails through the slab.
        const flat =
          action.getEffectiveWeight() *
          (1 - 0.7 * Math.sin(Math.PI * swing) ** 2);
        const flatWorld = dog.getWorldQuaternion(initial).multiply(leg.facing);
        ankle.quaternion.slerp(
          knee.getWorldQuaternion(parentInv).invert().multiply(flatWorld),
          flat,
        );
        leg.pad.quaternion.slerp(leg.padRest, flat);
        ankle.updateMatrixWorld(true);
        toe.setFromMatrixPosition(paw.matrixWorld);
      }
      // Solve upper and lower segments. The animated ankle orientation carries
      // through to the toe, so subtract that vector before solving the ankle.
      delta.subVectors(target, toe);
      target.copy(end).add(delta);
      const u = hip.distanceTo(bend),
        l = bend.distanceTo(end);
      axis.subVectors(target, hip);
      const reach = Math.min(
        u + l - 0.0001,
        Math.max(Math.abs(u - l) + 0.0001, axis.length()),
      );
      axis.normalize();
      const along = (u * u - l * l + reach * reach) / (2 * reach);
      pole.set(0, 0, front ? -1 : 1).transformDirection(dog.matrixWorld);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      pole
        .multiplyScalar(Math.sqrt(Math.max(0, u * u - along * along)))
        .addScaledVector(axis, along)
        .add(hip);
      ankle.getWorldQuaternion(initial);
      aim(upper, bend, pole, hip);
      knee.updateWorldMatrix(false, false);
      ankle.updateWorldMatrix(false, false);
      end.setFromMatrixPosition(ankle.matrixWorld);
      aim(knee, end, target, pole);
      ankle.quaternion
        .copy(knee.getWorldQuaternion(parentInv).invert())
        .multiply(initial);
      ankle.updateMatrixWorld(true);
    }
  };
}
