import json, struct, sys
def glb_json(p):
    b = open(p, 'rb').read()
    magic, ver, length = struct.unpack('<III', b[:12])
    cl, ct = struct.unpack('<II', b[12:20])
    return json.loads(b[20:20 + cl])
for p in sys.argv[1:]:
    j = glb_json(p)
    print('==', p, 'ext used:', j.get('extensionsUsed'), 'nodes', len(j.get('nodes', [])), 'meshes', len(j.get('meshes', [])), 'skins', len(j.get('skins', [])), 'anims', len(j.get('animations', [])))
    if '-v' in p or len(sys.argv) == 2:
        for i, n in enumerate(j['nodes']):
            print('  node', i, n.get('name'), 'T', [round(x, 3) for x in n.get('translation', [0,0,0])], 'R', [round(x, 3) for x in n.get('rotation', [0,0,0,1])], 'S', n.get('scale'), 'children', n.get('children'))
    for a in j.get('animations', []):
        paths = {}
        for c in a['channels']:
            nm = j['nodes'][c['target']['node']].get('name')
            paths.setdefault(c['target']['path'], []).append(nm)
        print('  anim', a.get('name'), {k: len(v) for k, v in paths.items()}, 'translation bones:', paths.get('translation'), 'scale bones:', (paths.get('scale') or [])[:6])
