import * as T from 'three';

// Blender export, Y up. The crowd keeps its existing shared skeleton and mesh.
const names = [
  'Pelvis',
  'Spine',
  'Skull',
  ...['L', 'R'].flatMap((s) =>
    ['Hip', 'Knee', 'Ankle', 'Shoulder', 'Elbow', 'Wrist'].map((b) => s + b),
  ),
];
export function outfit(parts, bytes) {
  let offset = 0;
  const data = new DataView(bytes);
  function read(mesh) {
    const joints = names.map((name) =>
      mesh.skeleton.bones.findIndex((b) => b.name === name),
    );
    if (joints.includes(-1)) throw Error('Missing bind joint');
    const n = data.getUint32(offset, true),
      count = data.getUint32(offset + 4, true);
    offset += 8;
    const pos = [],
      rgb = [],
      weights = [],
      indices = [],
      color = new T.Color();
    for (let i = 0; i < n; i++, offset += 12) {
      for (let j = 0; j < 3; j++)
        pos.push(data.getInt16(offset + j * 2, true) / 10000);
      color.setRGB(
        data.getUint8(offset + 6),
        data.getUint8(offset + 7),
        data.getUint8(offset + 8),
      );
      color.multiplyScalar(1 / 255).convertSRGBToLinear();
      rgb.push(color.r, color.g, color.b);
      const w = data.getUint8(offset + 11) / 255;
      weights.push(w, 1 - w, 0, 0);
      indices.push(
        joints[data.getUint8(offset + 9)],
        joints[data.getUint8(offset + 10)],
        0,
        0,
      );
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes, offset, count), 1));
    offset += count * 2;
    g.computeVertexNormals();
    return g;
  }
  const body = read(parts.Canvas),
    head = read(parts.Face);
  for (const [obj, g] of [
    [parts.Canvas, body],
    [parts.Face, head],
  ]) {
    obj.geometry.dispose();
    obj.geometry = g;
  }
}

// Derivative filtering removes fine pen strokes as the camera backs away.
export function dryInk(shader) {
  return shader.replace(
    '#include <opaque_fragment>',
    `
    vec3 N=geometryNormal;
    float key=dot(N,normalize(vec3(-.54,.72,.55)));
    float rim=abs(dot(N,geometryViewDir));
    vec3 dye=diffuseColor.rgb;
    float wash=vnoise(restP.xy*159.+restP.z*76.);
    float tooth=vnoise(restP.zy*555.+restP.x*372.);
    float slope=(restP.y+restP.x*.61+restP.z*.32)*218.+.36*wash;
    float hatch=(1.-smoothstep(.13,.31,abs(fract(slope)-.5)))*(1.-smoothstep(.22,.62,fwidth(slope)));
    float shadow=smoothstep(-.12,.015,key+.11*(wash-.5));
    vec3 shade=mix(vec3(.39,.32,.42),vec3(1.12,.99,.9),shadow);
    shade+=vec3(.34,.27,.16)*smoothstep(.57,.72,key);
    outgoingLight=shade*dye+.17*min(outgoingLight,dye*1.8+.012);
    outgoingLight*=.89+.22*tooth-.46*hatch*(1.-shadow);
    outgoingLight+=vec3(.28,.135,.04)*smoothstep(.22,.45,key)*(1.-smoothstep(.12,.32,rim));
    outgoingLight=mix(vec3(.005,.003,.007),outgoingLight,smoothstep(.025,.092,rim));
    #include <opaque_fragment>
    gl_FragColor.a=-1.;
  `,
  );
}
