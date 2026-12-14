"""Generate a Z5 maintenance worker in bind space. Run from the repo root, Python + numpy."""

import json, struct, random
import numpy as np
from math import pi, cos, sin

random.seed(573)
rnd = random.random
nodes = []
bones = {}
materials = [dict(name=n) for n in ["Canvas", "Face", "Hands"]]
vertices = [[], [], []]
indices = [[], [], []]
group = 0


def joint(name, x, y, z, parent=None):
    bones[name] = len(nodes)
    p = np.array([x, y, z])
    if parent:
        node = nodes[bones[parent]]
        node["children"].append(len(nodes))
        p = p - node["bind"]
    nodes.append(
        dict(name=name, translation=p.tolist(), children=[], bind=np.array([x, y, z]))
    )


joint("Pelvis", 0, 0.925, 0)
joint("Spine", 0, 1, 0, "Pelvis")
joint("Skull", 0, 1.564, 0.024, "Spine")
for s, l in [(-1, "L"), (1, "R")]:
    joint(l + "Hip", s * 0.1, 0.925, 0, "Pelvis")
    joint(l + "Knee", s * 0.1, 0.495, 0.01, l + "Hip")
    joint(l + "Ankle", s * 0.1, 0.074, -0.005, l + "Knee")
    joint(l + "Shoulder", s * 0.207, 1.438, 0, "Spine")
    joint(l + "Elbow", s * 0.207, 1.137, 0, l + "Shoulder")
    joint(l + "Wrist", s * 0.207, 0.857, 0, l + "Elbow")


def sweep(rings, col, j, n=18, crumple=0, power=1):
    # x, y, z, radii, optional joint name, colour multiplier
    m = len(vertices[group])
    b = bones[j]
    rgb = np.array([int(col[i : i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2
    for k, r in enumerate(rings):
        x, y, z, w, d = r[:5]
        for i in range(n):
            a = i * 2 * pi / n
            f = sin(k * 2.2 + 3 * a + sin(a * 5)) * crumple
            e = 1 + f + crumple * (rnd() - 0.5)
            c, t = cos(a), sin(a)
            c = np.sign(c) * abs(c) ** power
            t = np.sign(t) * abs(t) ** power
            val = rgb * (0.84 + 0.26 * rnd() + f * 1.8) * (r[6] if len(r) > 6 else 1)
            vertices[group].append(
                (
                    [x + c * w * e, y + f * 0.1, z + t * d * e],
                    val,
                    bones[r[5]] if len(r) > 5 else b,
                )
            )
            if k:
                u = m + (k - 1) * n + i
                v = m + (k - 1) * n + (i + 1) % n
                indices[group].extend([(u, u + n, v), (u + n, v + n, v)])
    last = m + (len(rings) - 1) * n
    for i in range(1, n - 1):
        indices[group].extend([(m, m + i, m + i + 1), (last, last + i + 1, last + i)])


def oval(x, y, z, w, h, d, col, b, n=12, rows=7):
    rings = []
    for i in range(rows + 1):
        a = (i / rows - 0.5) * pi
        rings.append((x, y + h * sin(a), z, w * cos(a), d * cos(a)))
    sweep(rings, col, b, n)


def pad(x, y, z, w, h, d, col, b="Spine", n=10):
    sweep(
        [
            (x, y + h * t, z, w * k, d * k)
            for t, k in [(-1, 0.82), (-0.83, 1), (0.84, 1), (1, 0.8)]
        ],
        col,
        b,
        n,
        power=0.44,
    )


jacket = "405051"
boot = "302d29"
cloth = "323b45"
leather = "4a3629"
trim = "242727"
rust = "c66929"
tape = "c2b791"
skin = "aa7252"
hair = "231e19"
# Ribbed hem, ballooning shoulders, water-darkened creases.
sweep(
    [
        (0, 0.838, 0, 0.172, 0.128),
        (0, 0.905, -0.012, 0.186, 0.135),
        (0, 1, 0, 0.14, 0.102),
    ],
    cloth,
    "Pelvis",
    24,
    0.035,
)
sweep(
    [
        (0, y, z, w, d, "Spine", v)
        for y, w, d, z, v in [
            (0.905, 0.181, 0.135, 0, 0.44),
            (0.953, 0.185, 0.139, 0, 0.75),
            (0.966, 0.18, 0.14, 0, 0.48),
            (0.99, 0.197, 0.146, 0, 1),
            (1.033, 0.182, 0.126, 0, 0.67),
            (1.07, 0.19, 0.143, 0, 1),
            (1.09, 0.176, 0.132, 0, 0.6),
            (1.12, 0.172, 0.133, 0, 0.8),
            (1.17, 0.172, 0.136, 0, 1),
            (1.207, 0.18, 0.135, 0, 0.75),
            (1.29, 0.196, 0.151, 0, 1),
            (1.35, 0.21, 0.159, 0.004, 1),
            (1.398, 0.213, 0.153, 0, 1),
            (1.43, 0.23, 0.133, 0, 0.95),
            (1.46, 0.218, 0.119, 0, 1),
            (1.5, 0.141, 0.096, 0.008, 0.63),
            (1.522, 0.09, 0.086, 0.012, 0.5),
        ]
    ],
    jacket,
    "Spine",
    32,
    0.047,
)
# Cross-body webbing joined to gusseted emergency bag.
for front in [-1, 1]:
    sweep(
        [
            (
                -0.135 + i * 0.035,
                1.05 + i * 0.041,
                front * (0.134 + 0.025 * sin(i * 0.27)),
                0.034,
                0.014,
            )
            for i in range(11)
        ],
        trim,
        "Spine",
        10,
        0.018,
        0.33,
    )
pad(-0.032, 1.17, -0.171, 0.157, 0.115, 0.056, "555340")
pad(-0.032, 1.213, -0.219, 0.155, 0.063, 0.02, "69654b")
pad(-0.028, 1.157, -0.239, 0.149, 0.005, 0.006, leather)
pad(-0.026, 1.235, -0.243, 0.125, 0.012, 0.003, rust)
pad(-0.026, 1.229, -0.247, 0.123, 0.003, 0.002, tape)
for s in (-1, 1):
    pad(-0.032 + s * 0.096, 1.125, -0.238, 0.017, 0.06, 0.006, trim)
    pad(-0.032 + s * 0.096, 1.137, -0.245, 0.02, 0.012, 0.006, "8a8170")
    pad(-0.032 + s * 0.096, 1.137, -0.251, 0.013, 0.006, 0.002, trim)
    pad(s * 0.128, 1.104, 0.102, 0.041, 0.067, 0.022, jacket)
    pad(s * 0.128, 1.148, 0.12, 0.044, 0.018, 0.01, "515c58")
pad(0, 1.211, 0.15, 0.008, 0.263, 0.012, trim)
pad(0.032, 1.386, 0.175, 0.048, 0.041, 0.023, trim)
oval(0.031, 1.393, 0.201, 0.022, 0.022, 0.007, "10161b", "Spine")
for s, l in [(-1, "L"), (1, "R")]:
    x = s * 0.1
    hip, knee, ankle = l + "Hip", l + "Knee", l + "Ankle"
    sweep(
        [
            (x, y, z, w, d)
            for y, w, d, z in [
                (0.453, 0.075, 0.084, 0.014),
                (0.49, 0.077, 0.085, 0.018),
                (0.524, 0.079, 0.082, 0.009),
                (0.55, 0.08, 0.088, 0),
                (0.585, 0.079, 0.092, 0),
                (0.615, 0.089, 0.092, 0),
                (0.683, 0.087, 0.105, 0),
                (0.77, 0.094, 0.117, 0),
                (0.82, 0.092, 0.124, 0),
                (0.935, 0.082, 0.115, 0),
            ]
        ],
        cloth,
        hip,
        18,
        0.071,
    )
    pad(x + s * 0.081, 0.68, 0, 0.025, 0.083, 0.083, "404648", hip)
    pad(x + s * 0.099, 0.736, 0, 0.014, 0.031, 0.087, "565854", hip)
    sweep(
        [
            (x, y, z, w, d)
            for y, w, d, z in [
                (0.133, 0.068, 0.075, 0),
                (0.155, 0.078, 0.084, 0),
                (0.176, 0.071, 0.08, 0),
                (0.19, 0.08, 0.083, 0),
                (0.217, 0.069, 0.07, 0),
                (0.254, 0.075, 0.074, -0.01),
                (0.285, 0.079, 0.079, -0.014),
                (0.375, 0.079, 0.086, -0.01),
                (0.43, 0.069, 0.068, 0),
                (0.49, 0.074, 0.082, 0.014),
                (0.515, 0.069, 0.077, 0.025),
            ]
        ],
        cloth,
        knee,
        18,
        0.086,
    )
    pad(x, 0.472, 0.082, 0.058, 0.06, 0.015, "333937", knee)
    pad(x, 0.025, 0.063, 0.067, 0.022, 0.142, "151617", ankle)
    sweep(
        [
            (x, 0.036, 0.06, 0.068, 0.141),
            (x, 0.071, 0.062, 0.07, 0.139),
            (x, 0.088, 0.053, 0.066, 0.128),
            (x, 0.12, 0.008, 0.063, 0.088),
            (x, 0.164, -0.004, 0.063, 0.075),
            (x, 0.196, -0.008, 0.064, 0.076),
        ],
        boot,
        ankle,
        18,
        0.019,
        0.7,
    )
    for i in range(4):
        pad(
            x,
            0.098 + i * 0.011,
            0.139 - i * 0.017,
            0.037,
            0.004,
            0.009,
            "726453",
            ankle,
            6,
        )
    sh, el, wr = l + "Shoulder", l + "Elbow", l + "Wrist"
    x = 0.207 * s
    sweep(
        [
            (x, y, 0, w, w * 1.12)
            for y, w in [
                (1.096, 0.049),
                (1.136, 0.073),
                (1.169, 0.07),
                (1.185, 0.076),
                (1.23, 0.073),
                (1.29, 0.08),
                (1.35, 0.081),
                (1.401, 0.084),
                (1.448, 0.076),
                (1.478, 0.056),
                (1.498, 0.017),
            ]
        ],
        jacket,
        sh,
        20,
        0.072,
    )
    for y, w, h, c in [
        (1.322, 0.084, 0.044, rust),
        (1.346, 0.085, 0.01, tape),
        (1.313, 0.086, 0.004, trim),
    ]:
        sweep([(x, y, 0, w, w * 1.14), (x, y + h, 0, w, w * 1.14)], c, sh, 18, 0.024)
    sweep(
        [
            (x, y, z, w, w * 1.1)
            for y, w, z in [
                (0.863, 0.041, 0),
                (0.921, 0.048, 0),
                (0.928, 0.061, 0),
                (0.949, 0.055, 0),
                (0.965, 0.064, 0),
                (1, 0.063, 0),
                (1.033, 0.066, 0),
                (1.06, 0.063, 0),
                (1.083, 0.074, 0),
                (1.105, 0.067, 0),
                (1.14, 0.071, 0),
                (1.175, 0.05, 0),
            ]
        ],
        jacket,
        el,
        18,
        0.065,
    )
    sweep([(x, 0.85, 0, 0.041, 0.044), (x, 0.901, 0, 0.045, 0.048)], trim, el, 16)
    pad(x, 1.055, -0.062, 0.046, 0.07, 0.013, "383937", el)
    group = 2
    # Hands point down in bind pose; palms face inward.
    sweep(
        [
            (x, 0.759, 0.004, 0.018, 0.04),
            (x, 0.782, 0.005, 0.024, 0.047),
            (x, 0.816, 0.007, 0.025, 0.046),
            (x, 0.845, 0, 0.023, 0.035),
            (x, 0.892, 0, 0.03, 0.036),
        ],
        skin,
        wr,
    )
    oval(x - s * 0.013, 0.804, 0.029, 0.024, 0.037, 0.021, "ae7757", wr)
    for i in range(4):
        z = 0.035 - i * 0.022
        h = [0.082, 0.09, 0.084, 0.065][i]
        sweep(
            [
                (x - s * dx, 0.775 - u * h, z + u * (1.5 - i) * 0.002, r, r * 1.03)
                for u, dx, r in [
                    (1, 0.022, 0.004),
                    (0.945, 0.019, 0.008),
                    (0.79, 0.013, 0.009),
                    (0.73, 0.011, 0.008),
                    (0.51, 0.005, 0.01),
                    (0.43, 0.004, 0.009),
                    (0.1, 0.003, 0.011),
                    (0, 0.002, 0.011),
                ]
            ],
            skin,
            wr,
            10,
        )
        oval(
            x - s * 0.006, 0.775 - h * 0.859, z, 0.003, 0.008, 0.005, "d39976", wr, 7, 4
        )
    sweep(
        [
            (x - s * 0.041, 0.757, 0.058, 0.006, 0.007),
            (x - s * 0.038, 0.765, 0.058, 0.012, 0.012),
            (x - s * 0.029, 0.788, 0.057, 0.013, 0.014),
            (x - s * 0.016, 0.819, 0.036, 0.019, 0.023),
        ],
        skin,
        wr,
    )
    group = 0
# Separate cowl and head, hidden in bodycam.
group = 1
sweep(
    [
        (0, 1.46, 0.015, 0.063, 0.066),
        (0, 1.554, 0.021, 0.07, 0.073),
        (0, 1.621, 0.016, 0.067, 0.075),
    ],
    skin,
    "Skull",
)
sweep(
    [
        (0, y, z, w, d)
        for y, w, d, z in [
            (1.563, 0.036, 0.036, 0.091),
            (1.578, 0.061, 0.061, 0.065),
            (1.6, 0.073, 0.085, 0.045),
            (1.637, 0.081, 0.099, 0.035),
            (1.684, 0.089, 0.103, 0.027),
            (1.733, 0.086, 0.104, 0.023),
            (1.779, 0.076, 0.089, 0.021),
            (1.809, 0.054, 0.061, 0.018),
            (1.821, 0.018, 0.021, 0.018),
        ]
    ],
    skin,
    "Skull",
    28,
)
sweep(
    [
        (0, y, z, w, d)
        for y, w, d, z in [
            (1.594, 0.056, 0.044, -0.006),
            (1.641, 0.082, 0.08, -0.004),
            (1.71, 0.093, 0.102, 0.014),
            (1.753, 0.09, 0.108, 0.023),
            (1.798, 0.076, 0.089, 0.018),
            (1.823, 0.042, 0.057, 0.014),
            (1.828, 0.01, 0.015, 0.013),
        ]
    ],
    hair,
    "Skull",
    32,
    0.03,
)
for i in range(140):
    a = rnd() * 2 * pi
    t = rnd() * 1.5
    oval(
        0.083 * cos(a) * sin(t),
        1.722 + 0.092 * cos(t),
        0.018 + 0.099 * sin(a) * sin(t),
        0.011,
        0.017,
        0.012,
        random.choice([hair, "292320", "362f27"]),
        "Skull",
        6,
        4,
    )
for s in [-1, 1]:
    oval(0.087 * s, 1.658, 0.01, 0.016, 0.035, 0.019, skin, "Skull")
    oval(0.098 * s, 1.661, 0.011, 0.006, 0.018, 0.01, "824d3a", "Skull")
    oval(0.036 * s, 1.68, 0.119, 0.021, 0.007, 0.008, "957565", "Skull")
    oval(0.035 * s, 1.68, 0.126, 0.006, 0.006, 0.003, hair, "Skull")
    oval(0.036 * s, 1.696, 0.121, 0.029, 0.005, 0.007, hair, "Skull")
oval(0, 1.65, 0.132, 0.014, 0.037, 0.017, skin, "Skull")
oval(0, 1.631, 0.141, 0.021, 0.011, 0.015, skin, "Skull")
oval(0, 1.603, 0.13, 0.031, 0.005, 0.006, "63362a", "Skull")
oval(0, 1.574, 0.104, 0.048, 0.02, 0.03, "47372d", "Skull")
# Dropped rain hood folds down the back.
for i in range(3):
    oval(
        0,
        1.424 + i * 0.035,
        -0.123,
        0.145 + i * 0.009,
        0.077,
        0.064,
        "343c3a" if i == 0 else jacket,
        "Spine",
        24,
    )
sweep(
    [
        (0, 1.475, 0, 0.142, 0.126),
        (0, 1.514, 0, 0.133, 0.13),
        (0, 1.551, 0.003, 0.117, 0.116),
    ],
    "4b5755",
    "Spine",
    26,
    0.046,
)
sweep(
    [(0, 1.546, 0, 0.12, 0.121), (0, 1.557, 0, 0.116, 0.115)], rust, "Spine", 26, 0.024
)
# GLB serialization
data = bytearray()
views = []
access = []
meshes = []


def buf(arr, typ, dtype="<f4", bounds=False):
    a = np.asarray(arr, dtype=dtype)
    views.append(dict(buffer=0, byteOffset=len(data), byteLength=a.nbytes))
    data.extend(a.tobytes())
    data.extend(bytes(-len(data) % 4))
    obj = dict(
        bufferView=len(views) - 1,
        componentType={"<f4": 5126, "<u2": 5123, "u1": 5121}[dtype],
        count=len(a),
        type=typ,
    )
    if bounds:
        obj.update(min=a.min(axis=0).tolist(), max=a.max(axis=0).tolist())
    access.append(obj)
    return len(access) - 1


ib = []
for node in nodes:
    m = np.eye(4)
    m[3, :3] = -node.pop("bind")
    ib.append(m.flatten())
    if not node["children"]:
        del node["children"]
skinDef = dict(
    joints=list(range(len(nodes))), inverseBindMatrices=buf(ib, "MAT4"), skeleton=0
)
for i, v in enumerate(vertices):
    p, c, b = zip(*v)
    p = np.array(p)
    f = np.array(indices[i])
    norm = np.zeros_like(p)
    tri = p[f]
    normals = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    for j in range(3):
        np.add.at(norm, f[:, j], normals)
    norm /= np.maximum(1e-10, np.linalg.norm(norm, axis=1)[:, None])
    attr = dict(
        POSITION=buf(p, "VEC3", bounds=True),
        NORMAL=buf(norm, "VEC3"),
        COLOR_0=buf(c, "VEC3"),
        JOINTS_0=buf([[n, 0, 0, 0] for n in b], "VEC4", "u1"),
        WEIGHTS_0=buf([[1, 0, 0, 0]] * len(b), "VEC4"),
    )
    meshes.append(
        dict(
            primitives=[
                dict(
                    attributes=attr,
                    indices=buf(f.flatten(), "SCALAR", "<u2"),
                    material=i,
                )
            ]
        )
    )
    nodes.append(dict(name=materials[i]["name"], mesh=i, skin=0))
    print(i, len(p), len(f))
doc = dict(
    asset=dict(version="2.0"),
    scene=0,
    scenes=[dict(nodes=[0] + list(range(len(bones), len(nodes))))],
    nodes=nodes,
    meshes=meshes,
    materials=materials,
    skins=[skinDef],
    bufferViews=views,
    buffers=[dict(byteLength=len(data))],
    accessors=access,
)
chunk = json.dumps(doc, separators=(",", ":")).encode()
chunk += b" " * (-len(chunk) % 4)
with open("public/zoneone/assets/player/worker.glb", "wb") as f:
    f.write(
        struct.pack(
            "<4sIIII", b"glTF", 2, 28 + len(chunk) + len(data), len(chunk), 0x4E4F534A
        )
        + chunk
        + struct.pack("<I4s", len(data), b"BIN\0")
        + data
    )
