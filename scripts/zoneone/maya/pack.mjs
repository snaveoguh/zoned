import { NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
} from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readdirSync } from 'node:fs';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
const d = await io.read('body.glb'),
  r = d.getRoot(),
  buffer = r.listBuffers()[0];
for (let file of readdirSync('.').filter(
  (s) => s.endsWith('.glb') && !['body.glb', 'skeleton.glb', 'maya.glb'].includes(s),
)) {
  const src = await io.read(file);
  const a = d.createAnimation(file.slice(0, -4));
  const access = new Map();
  function copy(v) {
    if (!access.has(v))
      access.set(
        v,
        d
          .createAccessor()
          .setType(v.getType())
          .setArray(
            v.getNormalized()
              ? Float32Array.from(v.getArray(), (x) => x / 32767)
              : v.getArray(),
          )
          .setBuffer(buffer),
      );
    return access.get(v);
  }
  for (const c of src.getRoot().listAnimations()[0].listChannels()) {
    const name = c.getTargetNode().getName(),
      path = c.getTargetPath();
    if (path !== 'rotation' && !(path === 'translation' && name === 'hips'))
      continue;
    const old = c.getSampler(),
      s = d
        .createAnimationSampler()
        .setInput(copy(old.getInput()))
        .setOutput(copy(old.getOutput()));
    a.addSampler(s).addChannel(
      d
        .createAnimationChannel()
        .setSampler(s)
        .setTargetNode(r.listNodes().find((n) => n.getName() === name))
        .setTargetPath(path),
    );
  }
}
d.createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write('maya.glb', d);
