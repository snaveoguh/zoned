import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Put details in the fox rig's original bind space, then transform them
// into head space once. Even the wet catchlights use the room probe.
export function face(ctx, body) {
  const head = body.skeleton.getBoneByName('head');
  const inverse = body.skeleton.boneInverses[body.skeleton.bones.indexOf(head)];
  const eye = [],
    muzzle = [];
  function lobe(batch, color, x, y, z, w, h, d, angle = 0) {
    const g = new T.SphereGeometry(1, 16, 10);
    g.scale(w, h, d).rotateY(angle).translate(x, y, z).applyMatrix4(inverse);
    const rgb = new T.Color(color),
      n = g.attributes.position.count;
    const attr = new T.Float32BufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) attr.setXYZ(i, rgb.r, rgb.g, rgb.b);
    g.setAttribute('color', attr);
    batch.push(g);
  }
  lobe(muzzle, 0x191717, 0, 1.259, 1.443, 0.067, 0.044, 0.043);
  lobe(muzzle, 0x120e0c, 0, 1.227, 1.452, 0.032, 0.029, 0.027);
  for (const s of [-1, 1]) {
    lobe(
      muzzle,
      0x080605,
      0.034 * s,
      1.26,
      1.478,
      0.017,
      0.012,
      0.007,
      0.5 * s,
    );
    lobe(
      muzzle,
      0x1b1311,
      0.112 * s,
      1.323,
      1.172,
      0.051,
      0.034,
      0.024,
      0.62 * s,
    );
    lobe(eye, 0x0d0804, 0.119 * s, 1.323, 1.182, 0.039, 0.027, 0.023, 0.62 * s);
    lobe(eye, 0x9c5922, 0.121 * s, 1.324, 1.193, 0.023, 0.022, 0.014, 0.53 * s);
    lobe(eye, 0x090708, 0.124 * s, 1.326, 1.198, 0.015, 0.018, 0.012, 0.53 * s);
    lobe(eye, 0xece6d2, 0.13 * s, 1.336, 1.204, 0.004, 0.004, 0.004);
  }
  function join(batch, roughness) {
    const m = ctx.patchMaterial(
      new T.MeshStandardMaterial({ vertexColors: true, roughness }),
      { boxProj: true },
    );
    const o = new T.Mesh(mergeGeometries(batch), m);
    o.castShadow = o.receiveShadow = true;
    o.layers.set(ctx.layers.DYNAMIC);
    head.add(o);
    return o;
  }
  join(muzzle, 0.36);
  return join(eye, 0.08);
}
