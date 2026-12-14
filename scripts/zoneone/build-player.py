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


jacket = "22252b"
boot = "141417"
cloth = "1b1d22"
leather = "211f20"
trim = "12191e"
rust = "16171b"
tape = "7b8284"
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


# Storm shell over the dark undershirt, slight fishtail to the back hem.
def band(x, y, z, w, d, height, color, bone="Spine"):
    sweep([(x, y, z, w, d), (x, y + height, z, w, d)], color, bone, 24, 0.009)


sweep(
    [
        (0, y, z, w, d)
        for y, z, w, d in [
            (1.002, -0.006, 0.204, 0.154),
            (1.036, -0.008, 0.209, 0.16),
            (1.084, 0.001, 0.191, 0.15),
            (1.13, -0.003, 0.188, 0.145),
            (1.18, -0.008, 0.193, 0.155),
            (1.24, -0.009, 0.199, 0.159),
            (1.26, -0.01, 0.207, 0.163),
            (1.34, -0.003, 0.211, 0.173),
            (1.401, -0.006, 0.228, 0.163),
            (1.453, -0.003, 0.218, 0.131),
            (1.49, 0, 0.159, 0.116),
        ]
    ],
    jacket,
    "Spine",
    32,
    0.036,
)
band(0, 1.009, -0.005, 0.21, 0.16, 0.018, trim)
band(0, 0.937, 0, 0.193, 0.149, 0.034, trim)
for s in [-1, 1]:
    pad(0.134 * s, 0.956, -0.109, 0.012, 0.027, 0.013, "5c6261")
    pad(0.141 * s, 1.043, -0.134, 0.012, 0.024, 0.021, trim)


# Tilt the entire gusseted sling bag from left waist to right shoulder.
def tilt(first, cx, cy, angle):
    for v, _, _ in vertices[group][first:]:
        u, vv = v[0] - cx, v[1] - cy
        v[0] = cx + cos(angle) * u - sin(angle) * vv
        v[1] = cy + sin(angle) * u + cos(angle) * vv


for front in (-1, 1):
    sweep(
        [
            (
                -0.185 + i * 0.034,
                1.027 + i * 0.039,
                front * (0.138 + 0.048 * sin(i * 0.26)),
                0.037,
                0.013,
            )
            for i in range(12)
        ],
        trim,
        "Spine",
        12,
        0.008,
        0.32,
    )
# Sling and angled pocket zip. Broken numeral printed on the shell of the bag.
bag = len(vertices[group])
pad(-0.025, 1.185, -0.188, 0.168, 0.106, 0.061, trim)
pad(-0.025, 1.19, -0.216, 0.162, 0.094, 0.053, "24262b")
pad(-0.041, 1.173, -0.254, 0.131, 0.062, 0.024, "17181d")
pad(-0.033, 1.228, -0.274, 0.122, 0.007, 0.005, trim)
pad(-0.033, 1.232, -0.28, 0.119, 0.0017, 0.003, "888677")
for i in range(8):
    pad(-0.026 + i * 0.014, 1.128, -0.279, 0.005, 0.002, 0.001, "b8b59e")
for x in [-0.121, 0.063]:
    pad(x, 1.182, -0.28, 0.014, 0.095, 0.006, trim)
    pad(x, 1.177, -0.287, 0.017, 0.018, 0.005, "6d7471")
    pad(x, 1.177, -0.294, 0.011, 0.014, 0.004, trim)
    pad(x, 1.171, -0.298, 0.009, 0.004, 0.002, "4f5957")
for y in [1.152, 1.18, 1.208]:
    pad(-0.07, y, -0.28, 0.021, 0.005, 0.002, tape)
pad(-0.087, 1.195, -0.28, 0.005, 0.014, 0.002, tape)
pad(-0.053, 1.166, -0.28, 0.005, 0.014, 0.002, tape)
for i in range(3):
    pad(0.092, 1.153 + i * 0.018, -0.268, 0.014, 0.005, 0.003, rust)
pad(0.021, 1.219, -0.286, 0.007, 0.019, 0.006, rust)
tilt(bag, -0.02, 1.19, 0.374)
# Webbing ends and the release tab.
for x, h in [(-0.164, 0.099), (-0.138, 0.068), (0.114, 0.046)]:
    pad(x, 1.084 - h, -0.159, 0.011, h, 0.006, trim)
    pad(x, 1.084 - 2 * h, -0.16, 0.01, 0.016, 0.007, rust if x < -0.15 else "636965")
for s in (-1, 1):
    pad(s * 0.128, 1.104, 0.102, 0.041, 0.067, 0.022, jacket)
    pad(s * 0.128, 1.148, 0.12, 0.044, 0.018, 0.01, "303139")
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
    # Strapped cargo pouches and a contrast tab on the outside of the thigh.
    for y, w, d in [(0.594, 0.091, 0.103), (0.775, 0.099, 0.125)]:
        band(x, y, 0, w, d, 0.027, trim, hip)
    pad(x + s * 0.086, 0.691, -0.014, 0.032, 0.092, 0.079, "191a20", hip)
    pad(x + s * 0.104, 0.749, -0.012, 0.022, 0.033, 0.082, "2b2c30", hip)
    pad(x + s * 0.122, 0.682, -0.011, 0.008, 0.054, 0.021, trim, hip)
    pad(x + s * 0.093, 0.714, -0.094, 0.014, 0.021, 0.005, rust if s > 0 else tape, hip)
    pad(x + s * 0.09, 0.599, -0.048, 0.016, 0.013, 0.034, trim, hip)
    pad(x + s * 0.101, 0.561, -0.061, 0.01, 0.05, 0.004, "212928", hip)
    sweep(
        [
            (x, y, z, w * min(1, 0.55 + y * 1.34), d * min(1, 0.55 + y * 1.34))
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
    pad(x, 0.472, 0.082, 0.058, 0.06, 0.015, "17181a", knee)
    # Split skirt. Each leather panel follows a separate hip. Rack the
    # lower corners diagonally to keep a slit at the centre back in stride.
    base = 0.282 if s < 0 else 0.383
    tail = len(vertices[group])
    sweep(
        [
            (s * cx, y, z, w, d)
            for cx, y, z, w, d in [
                (0.164, base, -0.203, 0.119, 0.039),
                (0.162, base + 0.014, -0.204, 0.119, 0.04),
                (0.154, base + 0.105, -0.195, 0.127, 0.046),
                (0.144, 0.54, -0.176, 0.129, 0.052),
                (0.128, 0.654, -0.164, 0.124, 0.046),
                (0.116, 0.715, -0.149, 0.119, 0.046),
                (0.112, 0.82, -0.13, 0.112, 0.048),
                (0.103, 0.932, -0.115, 0.104, 0.045),
                (0.098, 1.049, -0.104, 0.093, 0.042),
            ]
        ],
        "25272e",
        hip,
        26,
        0.04,
        0.68,
    )
    for v, col, j in vertices[group][tail:]:
        if v[1] < base + 0.08:
            v[1] += (abs(v[0]) - 0.15) * 0.35 * s
        if abs(v[0]) < 0.046:
            col *= 0.56
    # Side vent shield, vertical seam, double rivets on the binding.
    sweep(
        [
            (s * x0, y, z, w, d)
            for x0, y, z, w, d in [
                (0.252, base + 0.115, -0.142, 0.036, 0.067),
                (0.238, 0.57, -0.11, 0.037, 0.105),
                (0.211, 0.78, -0.068, 0.041, 0.112),
                (0.19, 0.925, -0.054, 0.031, 0.115),
                (0.174, 1.005, -0.046, 0.025, 0.095),
            ]
        ],
        "191c20",
        hip,
        18,
        0.054,
        0.68,
    )
    sweep(
        [
            (s * xx, y, z, 0.006, 0.004)
            for xx, y, z in [
                (0.08, base + 0.025, -0.242),
                (0.064, 0.52, -0.23),
                (0.053, 0.695, -0.201),
                (0.037, 0.92, -0.16),
            ]
        ],
        "393b40",
        hip,
        6,
    )
    for k in range(3):
        oval(
            0.226 * s,
            base + 0.127 + k * 0.024,
            -0.236,
            0.005,
            0.005,
            0.004,
            "939598",
            hip,
            6,
            4,
        )
    # Reinforced tread and an off-white midsole with an inset heel wedge.
    band(x, 0.142, -0.004, 0.062, 0.074, 0.046, trim, knee)
    band(x, 0.185, -0.004, 0.065, 0.075, 0.009, tape, knee)
    pad(x, 0.015, 0.062, 0.072, 0.013, 0.146, trim, ankle)
    pad(x, 0.041, 0.06, 0.074, 0.022, 0.145, "1a191b", ankle)
    pad(x, 0.047, -0.049, 0.073, 0.019, 0.043, "303234", ankle)
    pad(x, 0.07, -0.077, 0.059, 0.013, 0.013, rust, ankle)
    pad(x, 0.105, -0.083, 0.013, 0.043, 0.009, "19191a", ankle)
    for j in range(4):
        pad(
            x + s * 0.067,
            0.057 + j * 0.011,
            0.072 - j * 0.02,
            0.007,
            0.005,
            0.021,
            "33363c",
            ankle,
        )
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
    # High boots over gathered trouser cuffs.
    sweep(
        [
            (x, y, -0.008, w, d)
            for y, w, d in [
                (0.105, 0.071, 0.086),
                (0.147, 0.073, 0.084),
                (0.176, 0.069, 0.081),
                (0.218, 0.075, 0.084),
                (0.244, 0.072, 0.084),
                (0.279, 0.076, 0.089),
                (0.301, 0.079, 0.092),
            ]
        ],
        "19191d",
        knee,
        18,
        0.036,
    )
    for y in [0.142, 0.213, 0.279]:
        band(x, y, -0.008, 0.079, 0.095, 0.024, "0d0e10", knee)
        pad(x + s * 0.068, y + 0.011, 0.043, 0.013, 0.014, 0.026, "838485", knee)
        pad(x + s * 0.072, y + 0.011, 0.043, 0.013, 0.009, 0.021, trim, knee)
    for i in range(4):
        pad(
            x,
            0.098 + i * 0.011,
            0.139 - i * 0.017,
            0.037,
            0.004,
            0.009,
            "4d4d52",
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
    if s < 0:
        sweep(
            [
                (x, y, 0, w, w * 1.13)
                for y, w in [
                    (1.203, 0.082),
                    (1.26, 0.085),
                    (1.328, 0.091),
                    (1.389, 0.093),
                    (1.429, 0.09),
                    (1.474, 0.076),
                    (1.495, 0.046),
                    (1.505, 0.018),
                ]
            ],
            rust,
            sh,
            24,
            0.045,
        )
        band(x, 1.201, 0, 0.084, 0.097, 0.015, trim, sh)
        # Shoulder caps, staggered steel studs and a single oxblood bar.
        for k in range(5):
            for row in range(2):
                yy = 1.421 + 0.022 * row
                xx = x + (k - 2) * 0.027
                zz = -0.097 + 0.004 * (k - 2) ** 2
                oval(xx, yy, zz, 0.007, 0.008, 0.008, "a1a6a6", sh, 7, 4)
        # Interrupted stripes continue round the arm.
        for y, h in [(1.29, 0.011), (1.315, 0.019)]:
            start = len(vertices[group])
            band(x, y, 0, 0.097, 0.109, h, "743627" if y > 1.3 else "38393d", sh)
            tilt(start, x, y, 0.295)
        pad(x, 1.397, -0.104, 0.031, 0.019, 0.006, "32363a", sh)
        for i in range(3):
            pad(x + 0.014 * (i - 1), 1.397, -0.111, 0.004, 0.01, 0.002, tape, sh)
    else:
        pad(x + s * 0.072, 1.318, 0, 0.023, 0.078, 0.071, "343e43", sh)
        pad(x + s * 0.084, 1.37, 0, 0.018, 0.025, 0.077, trim, sh)
        band(x, 1.224, 0, 0.083, 0.095, 0.018, "292c31", sh)
        band(x, 1.202, 0, 0.084, 0.096, 0.009, trim, sh)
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
    pad(x, 1.055, -0.062, 0.046, 0.07, 0.013, "242629", el)
    band(x, 0.915, 0, 0.057, 0.063, 0.026, "111b1d", el)
    if s > 0:
        pad(x, 0.932, -0.065, 0.028, 0.037, 0.011, trim, el)
        pad(x, 0.932, -0.077, 0.021, 0.025, 0.003, "5a6264", el)
    else:
        pad(x, 0.936, -0.065, 0.015, 0.038, 0.004, rust, el)
    for j in range(6):
        oval(
            x + s * 0.049,
            1.008 + j * 0.018,
            -0.054,
            0.006,
            0.006,
            0.006,
            "737779",
            el,
            7,
            4,
        )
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
# Dark wraparound lenses, temple arms and interrupted silver frame.
for s in [-1, 1]:
    pad(0.041 * s, 1.679, 0.129, 0.043, 0.021, 0.012, "0b1013", "Skull")
    pad(0.039 * s, 1.697, 0.139, 0.037, 0.0025, 0.002, "51595d", "Skull")
    pad(0.086 * s, 1.685, 0.074, 0.006, 0.006, 0.063, trim, "Skull")
    pad(0.086 * s, 1.683, 0.125, 0.007, 0.009, 0.012, "636267", "Skull")
    oval(0.097 * s, 1.633, 0.006, 0.005, 0.008, 0.005, "a8a8a2", "Skull", 8, 5)
pad(0, 1.685, 0.142, 0.014, 0.005, 0.005, trim, "Skull")
# High split storm collar with leather binding.
sweep(
    [
        (0, y, z, w, d)
        for y, z, w, d in [
            (1.357, -0.113, 0.08, 0.046),
            (1.38, -0.142, 0.123, 0.066),
            (1.423, -0.151, 0.158, 0.079),
            (1.467, -0.128, 0.177, 0.093),
            (1.481, -0.081, 0.187, 0.146),
            (1.51, -0.05, 0.18, 0.191),
            (1.55, -0.039, 0.17, 0.19),
            (1.604, -0.033, 0.161, 0.165),
            (1.612, -0.032, 0.149, 0.154),
            (1.556, -0.021, 0.128, 0.147),
            (1.519, -0.012, 0.115, 0.112),
        ]
    ],
    "17191f",
    "Spine",
    36,
    0.047,
)
sweep(
    [
        (0, y, z, w, d)
        for y, z, w, d in [
            (1.526, -0.036, 0.176, 0.193),
            (1.543, -0.039, 0.175, 0.19),
            (1.56, -0.033, 0.169, 0.185),
            (1.588, -0.038, 0.165, 0.182),
            (1.606, -0.036, 0.163, 0.174),
            (1.619, -0.032, 0.155, 0.162),
            (1.612, -0.034, 0.14, 0.142),
            (1.557, -0.022, 0.118, 0.137),
        ]
    ],
    "24252b",
    "Spine",
    36,
    0.041,
)
band(0, 1.587, -0.033, 0.167, 0.19, 0.009, "47494b")
# Rear reflective slashes in the hood seam.
for i in range(3):
    start = len(vertices[group])
    xx = -0.05 + i * 0.037
    pad(xx, 1.47, -0.226, 0.009, 0.035, 0.008, tape)
    tilt(start, xx, 1.47, -0.48)
for s in [-1, 1]:
    pad(0.12 * s, 1.482, 0.114, 0.009, 0.078, 0.009, trim)
    pad(0.12 * s, 1.415, 0.115, 0.01, 0.014, 0.009, tape)
# Worn chain from the storm flap to the quick-release clasp.
for i in range(24):
    u = i / 23
    xx = 0.07 + 0.117 * u
    yy = 1.354 - 0.25 * u - 0.07 * sin(pi * u)
    zz = -0.222 - 0.05 * sin(pi * u)
    oval(
        xx,
        yy,
        zz,
        0.005 if i % 2 else 0.008,
        0.008,
        0.005,
        "93908a" if i % 2 else "626269",
        "Spine",
        7,
        4,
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
