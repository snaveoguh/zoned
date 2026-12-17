"""Generate a Z5 maintenance worker in bind space. Run from the repo root, Python + numpy."""

import json, struct, random
import numpy as np
from math import pi, cos, sin, exp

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
            val = rgb * (0.925 + 0.15 * rnd() + f * 1.8) * (r[6] if len(r) > 6 else 1)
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


def pad(x, y, z, w, h, d, col, b="Spine", n=8):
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


# Original Zone Five clothing. Every measurement is in bind-space metres.
petrol = "202128"
shell = "252629"
cloth = "252a30"
twill = "a3aaa1"
trim = "151e22"
tape = "b3b5a5"
metal = "858c8b"
rust = "c04b29"
skin = "975f44"
boot = "333139"


def tint(col):
    return np.array([int(col[i : i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2


def tube(points, radius, color, bone, sides=4):
    """Sewn piping, lace or trim with an orthogonal circular section."""
    m = len(vertices[group])
    rgb = tint(color)
    for k, a in enumerate(points):
        d = np.subtract(points[min(len(points) - 1, k + 1)], points[max(0, k - 1)])
        d = d / max(np.linalg.norm(d), 1e-9)
        u = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.9 else [1, 0, 0])
        u /= max(np.linalg.norm(u), 1e-9)
        v = np.cross(d, u)
        for i in range(sides):
            f = 2 * pi * i / sides
            vertices[group].append(
                (a + radius * (cos(f) * u + sin(f) * v), rgb, bones[bone])
            )
            if k:
                j = m + (k - 1) * sides + i
                l = m + (k - 1) * sides + (i + 1) % sides
                indices[group].extend([(j, l, j + sides), (l, l + sides, j + sides)])


def canvas(rows, x, color, bone, seed=0, power=1, amp=0.003, n=36):
    """Long hanging folds superposed with short diagonal compression creases."""
    # Extra ease on the outer seam keeps the legs apart at the inseam.
    if bone.endswith(("Hip", "Knee")):
        wide = []
        for y,z,w,d,shade in rows:
            slack = min(1, max(0, (0.92-y)/0.55))
            # Balloon out at the knee and stack sharply into the boot gaiter.
            stack = 0.008 * exp(-((y-.279)/.118)**2)
            tuck = max(0, min(1, (.221-y)/.072))
            wide.append((y+.018*tuck,z,w+.013+.02*slack+stack-.027*tuck,
                         d+.012+.02*slack+stack-.021*tuck,shade))
        rows = wide
        amp *= 1.35
    if bone.endswith("Shoulder"):
        rows = [(y-0.103*min(1,(1.45-y)/0.21),z,w*1.27,d*1.18,k)
                for y,z,w,d,k in rows]
        x *= 1.101
    a0 = len(vertices[group])
    sweep(
        [(x, y, z, w, d, bone, shade) for y, z, w, d, shade in rows],
        color,
        bone,
        n,
        power=power,
    )
    for k, (p, rgb, _) in enumerate(vertices[group][a0:]):
        a = k % n * 2 * pi / n
        y, z, w, d, t = rows[k // n]
        gather = sin(a * 9 + seed + y * 6 + sin(a * 3 - y * 12))
        crease = sin(y * 91 + seed + sin(a * 2 + y * 3) * 3.4 + sin(a * 6 + 0.6))
        delta = amp * (0.82 * gather + 0.58 * crease + 0.29 * sin(a * 16 - y * 20))
        # Side seams gather against the hip. The shoulder blades tension the
        # yoke above two diagonal folds. Shift the hem down at the back.
        if bone == "Spine":
            waist = exp(-(((y - 1.105) / 0.167) ** 2))
            hip = exp(-(((y - 0.856) / 0.105) ** 2))
            blade = exp(-(((y - 1.326) / 0.092) ** 2))
            side = abs(cos(a))
            pull = sin(46 * y + 9 * side + sin(a * 3) + seed)
            dent = exp(-(((side - 0.67 + 0.12 * sin(11 * y)) / 0.095) ** 2))
            p[0] *= 1 - 0.095 * waist + 0.023 * blade + 0.046 * hip
            p[1] += 0.014 * hip * (sin(a) + 0.5 * sin(4 * a))
            p[2] *= (
                1
                - 0.098 * waist
                + 0.093 * hip
                + blade * (0.091 - 0.14 * abs(sin(a)) ** 12)
            )
            delta += waist * (0.008 * pull - 0.012 * dent) + hip * (
                0.007 * gather - 0.009 * dent
            )
            rgb *= (
                1
                + waist * (0.19 * pull - 0.28 * dent)
                + 0.11 * hip * gather
                - 0.12 * side
            )
        elif bone.endswith(("Hip", "Knee", "Elbow", "Shoulder")):
            # Bias folds diagonally into the elbow, knee and stacked heel.
            hinge = (
                1.137
                if y > 1
                else (0.942 if bone.endswith("Elbow") else 0.495 if y > 0.29 else 0.15)
            )
            pinch = exp(-(((y - hinge) / 0.104) ** 2))
            bend = sin(78 * y + seed + 4 * cos(a * 2 + y * 4) + 0.8 * sin(7 * a))
            p[1] += (0.007 * pinch + 0.003) * sin(2 * a + seed + 4 * y)
            delta += pinch * 0.003 * bend
            rgb *= 1 + pinch * 0.22 * bend
            if bone.endswith("Shoulder"):
                cap = np.clip((y - 1.354) / 0.10, 0, 1)
                p[0] -= np.sign(x) * 0.012 * cap
                p[1] += cap * (0.012 - 0.014 * cos(a) * np.sign(x))
                p[2] *= 1 + 0.10 * cap
            if bone.endswith("Knee"):
                p[0] += np.sign(x) * (0.016 + 0.007 * sin(y * 7))
            if bone.endswith("Hip"):
                p[0] += np.sign(x) * (0.012 + 0.006 * sin(y * 7))
        p[0] += cos(a) * delta
        p[2] += sin(a) * delta
        p[1] += amp * 1.1 * sin(a * 3 + y * 18 + seed)
        rgb *= 1 + 0.09 * gather + 0.1 * crease
    return lambda i, j: vertices[group][a0 + i * n + j % n][0]


def band(x, y, z, w, d, h, col, b):
    sweep([(x, y, z, w, d), (x, y + h, z, w, d)], col, b, 28, 0.007)


# Seat, ribbed grey undershirt, petrol short-sleeve overshirt.
canvas(
    [
        (0.826, 0, 0.161, 0.112, 0.68),
        (0.86, -0.004, 0.18, 0.133, 0.95),
        (0.943, -0.002, 0.153, 0.105, 0.68),
        (1.002, 0, 0.131, 0.09, 0.53),
    ],
    0,
    cloth,
    "Pelvis",
)
canvas(
    [
        (0.837, 0, 0.195, 0.147, 0.76),
        (0.849, 0, 0.202, 0.149, 0.93),
        (0.856, 0.001, 0.201, 0.145, 0.76),
        (0.884, 0, 0.19, 0.136, 0.54),
        (0.985, 0, 0.131, 0.09, 0.54),
    ],
    0,
    twill,
    "Spine",
    0.91,
    0.91,
    0.003,
)
shirt = [
    (0.864, 0.001, 0.210, 0.157, 0.78),
    (0.871, 0, 0.215, 0.159, 1.04),
    (0.879, 0, 0.214, 0.161, 0.74),
    (0.888, -0.002, 0.211, 0.157, 0.9),
    (0.915, -0.003, 0.211, 0.156, 1.08),
    (0.947, -0.006, 0.208, 0.154, 1),
    (0.973, -0.004, 0.209, 0.153, 0.9),
    (0.991, -0.003, 0.205, 0.149, 0.84),
    (1.005, -0.003, 0.209, 0.154, 1.01),
    (1.018, -0.005, 0.207, 0.154, 0.91),
    (1.043, -0.006, 0.201, 0.147, 0.85),
    (1.055, -0.006, 0.198, 0.144, 0.74),
    (1.071, -0.008, 0.202, 0.149, 0.96),
    (1.09, -0.006, 0.201, 0.152, 1.04),
    (1.109, -0.008, 0.191, 0.145, 0.86),
    (1.129, -0.008, 0.194, 0.146, 0.94),
    (1.163, -0.007, 0.193, 0.14, 0.96),
    (1.2, -0.008, 0.199, 0.145, 0.98),
    (1.224, -0.007, 0.201, 0.147, 0.9),
    (1.258, -0.005, 0.206, 0.153, 0.96),
    (1.30, -0.003, 0.211, 0.158, 1.01),
    (1.32, -0.002, 0.214, 0.162, 1.04),
    (1.35, 0.001, 0.218, 0.161, 0.97),
    (1.375, 0.001, 0.220, 0.16, 0.94),
    (1.39, 0.002, 0.221, 0.154, 0.76),
    (1.395, 0.002, 0.222, 0.159, 0.95),
    (1.4, 0.002, 0.223, 0.161, 1.02),
    (1.419, 0.001, 0.23, 0.15, 0.96),
    (1.442, 0.002, 0.228, 0.139, 1.02),
    (1.461, 0.004, 0.213, 0.122, 1.02),
    (1.485, 0.006, 0.166, 0.107, 0.9),
    (1.509, 0.008, 0.109, 0.088, 0.57),
    (1.513, 0.013, 0.079, 0.078, 0.42),
]
shirt = [(y-0.061*max(0,(1.16-y)/0.30), z, w+0.021*min(1,(1.52-y)/0.21),
          d+0.010*min(1,(1.52-y)/0.25), shade) for y,z,w,d,shade in shirt]
body = canvas(shirt, 0, petrol, "Spine", 0.2, 0.95, 0.006, 64)
for i in (1, 25, 26):
    tube([body(i, j) for j in range(65)], 0.0015, "807665", "Spine")
for j in (2, 30, 33, 63):
    tube([body(i, j) for i in range(0, 27)], 0.0023, shell, "Spine")
# A worn, broken-wing insignia. Place stitches along the actual yoke rows.
def ink(path, color, size, front=False):
    points = []
    for row, offset in path:
        j = (16 if front else 48) + offset
        points.append(np.add(body(row, j), [0, 0, 0.002 if front else -0.002]))
    tube(points, size, color, "Spine", 6)

for side in (-1, 1):
    for k, end in enumerate([10, 8, 6]):
        ink([(22-k,side*2),(24-2*k,side*4),(26-2*k,side*end)],
            "c5b694" if k != 1 else "918876",0.0055)
    ink([(25,0),(22,side*2),(18,0)], "e36e37", .006)
    ink([(17,side),(16,side),(14,side)], "bfb197", .003)
ink([(24,0),(20,0)],"e9dbb8",.004)
ink([(23,4),(21,5),(19,4),(21,3),(23,4)],"da6233",.005, True)
ink([(22,4),(20,4)],"d1be94",.003,True)
for k in (1,2):
    ink([(k,j) for j in range(-5,6)],"797567",.0017)
# Double bias tape across the poncho, worn through at the shoulder.
for edge in [-1,1]:
    tube([np.add(body(k,j+edge),[0,0,.004]) for k,j in
          [(29,8),(26,10),(21,12),(18,15),(16,17),(12,20),(9,22)]],
         .005,"514a41","Spine")
# Fine metal curb chain catches the light against the cotton.
tube([(0.098*cos(a),1.49-0.145*max(0,sin(a)),0.009+0.174*sin(a))
      for a in np.linspace(0,pi,37)], .0036, "b8a78a","Spine",8)
pad(0,1.329,.183,.008,.015,.003,"c7b48a")
# Neck facing and turned-down collar.
sweep(
    [
        (0, 1.46, 0.008, 0.098, 0.091),
        (0, 1.512, 0.01, 0.082, 0.078),
        (0, 1.546, 0.009, 0.082, 0.079),
    ],
    trim,
    "Spine",
    32,
)
sweep(
    [
        (0, 1.467, 0.006, 0.119, 0.111),
        (0, 1.477, 0.007, 0.116, 0.109),
        (0, 1.54, 0.011, 0.085, 0.084),
        (0, 1.541, 0.01, 0.076, 0.076),
    ],
    shell,
    "Spine",
    36,
    0.015,
)
band(0, 1.478, 0.008, 0.117, 0.109, 0.004, "567479", "Spine")
for s, l in [(-1, "L"), (1, "R")]:
    hip, knee, ankle = l + "Hip", l + "Knee", l + "Ankle"
    sh, el, wr = l + "Shoulder", l + "Elbow", l + "Wrist"
    x = s * 0.1
    # Washed denim, bent open at the knee, compressed down over the heel.
    thigh = canvas(
        [
            (0.448, 0.012, 0.057, 0.062, 0.58),
            (0.482, 0.009, 0.081, 0.091, 0.85),
            (0.51, 0.007, 0.084, 0.094, 0.89),
            (0.534, 0.005, 0.086, 0.086, 0.58),
            (0.55, 0.006, 0.091, 0.09, 0.88),
            (0.566, 0.006, 0.084, 0.091, 0.7),
            (0.582, 0.001, 0.087, 0.092, 1.14),
            (0.61, 0, 0.086, 0.102, 0.99),
            (0.655, 0, 0.09, 0.111, 1.04),
            (0.703, -0.003, 0.092, 0.116, 1.12),
            (0.753, -0.004, 0.095, 0.12, 1.00),
            (0.794, -0.004, 0.097, 0.13, 0.95),
            (0.833, 0, 0.094, 0.13, 0.88),
            (0.87, 0, 0.087, 0.115, 0.65),
            (0.93, 0.004, 0.067, 0.09, 0.44),
        ],
        x,
        "303137",
        hip,
        s * 2,
        0.99,
        0.0055,
    )
    calf = canvas(
        [
            (0.098, -0.004, 0.061, 0.073, 0.58),
            (0.113, 0.004, 0.071, 0.079, 0.88),
            (0.12, 0.005, 0.076, 0.082, 1.15),
            (0.133, 0, 0.075, 0.08, 0.77),
            (0.145, -0.002, 0.07, 0.077, 0.56),
            (0.156, -0.002, 0.074, 0.081, 1.12),
            (0.165, -0.002, 0.075, 0.084, 1.06),
            (0.183, 0, 0.068, 0.074, 0.71),
            (0.195, 0.001, 0.072, 0.076, 0.93),
            (0.231, 0.003, 0.064, 0.073, 0.73),
            (0.287, -0.012, 0.068, 0.078, 0.82),
            (0.336, -0.011, 0.074, 0.081, 0.92),
            (0.389, -0.01, 0.077, 0.086, 1.04),
            (0.421, -0.002, 0.077, 0.08, 0.85),
            (0.446, 0, 0.082, 0.082, 1.07),
            (0.462, 0.007, 0.081, 0.081, 0.65),
            (0.478, 0.013, 0.086, 0.092, 1.18),
            (0.496, 0.011, 0.081, 0.089, 0.82),
            (0.512, 0.018, 0.079, 0.086, 0.73),
            (0.535, 0.014, 0.055, 0.056, 0.55),
        ],
        x,
        "33373a",
        knee,
        s * 3,
        0.96,
        0.005,
    )
    for stitch in (0, 1):
        j = (0 if s > 0 else 18) + stitch
        tube([thigh(k, j) for k in range(1, 13)], 0.0016, "515150", hip)
        tube([calf(k, j) for k in range(1, 18)], 0.0016, "515150", knee)

    # Back pocket mouths and chevron reinforcement follow the denim.
    def seat_stitch(k, j):
        return np.add(thigh(k, 27 + j), [0, 0, -0.0018])

    tube(
        [seat_stitch(k, -4) for k in (12, 11, 10)]
        + [seat_stitch(9, 0)]
        + [seat_stitch(k, 4) for k in (10, 11, 12)],
        0.002,
        "454748",
        hip,
    )
    tube([seat_stitch(12, j) for j in range(-4, 5)], 0.004, "343639", hip)
    tube(
        [seat_stitch(11, -4), seat_stitch(10, 0), seat_stitch(11, 4)],
        0.0015,
        "796d5b",
        hip,
    )
    # Angled patch pocket stitched into the outside seam, closing under a flap.
    j = 0 if s > 0 else 18

    def seam(k, t):
        return np.add(thigh(k, j + t), [s * 0.002, 0, 0])

    tube(
        [seam(k, -4) for k in range(10, 6, -1)]
        + [seam(7, t) for t in range(-3, 5)]
        + [seam(k, 4) for k in range(8, 11)],
        0.0017,
        "565554",
        hip,
    )
    for k in (9, 10):
        tube([seam(k, t) for t in range(-4, 5)], 0.0036, "29292b", hip)
    oval(*seam(9, 1), 0.005, 0.005, 0.005, metal, hip, 8, 4)
    # Skate boot soles, heel loops, laces and folded tongue.
    sweep(
        [
            (x, y, z, w, d)
            for y, w, d, z in [
                (0.002, 0.067, 0.139, 0.064),
                (0.008, 0.071, 0.146, 0.065),
                (0.022, 0.073, 0.146, 0.065),
                (0.026, 0.071, 0.143, 0.064),
            ]
        ],
        "211f1c",
        ankle,
        28,
        power=0.65,
    )
    sweep(
        [
            (x, y, 0.063, w, d)
            for y, w, d in [
                (0.022, 0.074, 0.147),
                (0.037, 0.075, 0.146),
                (0.049, 0.073, 0.144),
                (0.053, 0.071, 0.14),
            ]
        ],
        "807b70",
        ankle,
        32,
        power=0.63,
    )
    sweep(
        [
            (x, y, z, w, d)
            for y, z, w, d in [
                (0.046, 0.064, 0.071, 0.14),
                (0.067, 0.063, 0.071, 0.139),
                (0.083, 0.058, 0.07, 0.13),
                (0.094, 0.036, 0.063, 0.107),
                (0.112, 0.005, 0.062, 0.082),
                (0.138, -0.003, 0.061, 0.074),
                (0.158, -0.005, 0.052, 0.065),
            ]
        ],
        boot,
        ankle,
        24,
        0.013,
        0.74,
    )
    for i in range(8):
        pad(x, 0.012, -0.063 + i * 0.035, 0.072, 0.008, 0.008, trim, ankle, 8)
    pad(x, 0.088, -0.073, 0.052, 0.035, 0.009, "433e36", ankle)
    pad(x, 0.117, -0.085, 0.011, 0.041, 0.007, rust, ankle)
    for j in range(3):
        pad(x, 0.088 + j * 0.011, -0.092, 0.009, 0.002, 0.002, tape, ankle, 6)
    for j in range(5):
        z = 0.156 - j * 0.019
        y = 0.087 + j * 0.009
        for side in [-1, 1]:
            tube(
                [
                    (x + side * 0.04, y - 0.005, z),
                    (x, y + 0.004, z - 0.01),
                    (x - side * 0.04, y + 0.003, z - 0.019),
                ],
                0.0029,
                "a5967a",
                ankle,
            )
    # Soft sleeve cap and visible thermal knit with a ribbed cuff.
    x = 0.207 * s
    sleeve = canvas(
        [
            (y, 0, w, w * 1.14, v)
            for y, w, v in [
                (1.165, 0.081, 0.48),
                (1.172, 0.091, 0.93),
                (1.182, 0.092, 1.1),
                (1.194, 0.089, 0.94),
                (1.205, 0.089, 0.75),
                (1.22, 0.086, 1),
                (1.238, 0.087, 0.84),
                (1.265, 0.083, 0.95),
                (1.308, 0.087, 1),
                (1.337, 0.088, 0.95),
                (1.363, 0.087, 0.88),
                (1.395, 0.088, 1),
                (1.42, 0.086, 1.1),
                (1.431, 0.077, 0.99),
                (1.442, 0.064, 1.01),
                (1.45, 0.048, 0.91),
                (1.456, 0.025, 0.73),
            ]
        ],
        x,
        petrol,
        sh,
        s,
        0.97,
        0.004,
        32,
    )
    # Only the left sleeve carries the oxblood facing and silver knot.
    for row in range(17):
        for j in range(32):
            if s == -1 and 5 < row < 10:
                rgb = vertices[group][len(vertices[group])-17*32+row*32+j][1]
                rgb[:] = tint("97102a")*(.74+cos(row*1.8+j)*.16)
    if s<0:
        for path in [[(10,16),(8,14),(6,16),(8,18),(10,16)],[(9,16),(8,16),(7,16)]]:
            tube([np.add(sleeve(i,j),[-.003,0,0]) for i,j in path],.004,"d8be97",sh)
        for row,col in [(5,"5c1626"),(10,"ddc49f")]:
            tube([sleeve(row,j) for j in range(33)],.0035,col,sh)
    tube([sleeve(2, j) for j in range(33)], 0.002, "a2957e", sh)
    # Bare forearms, slightly flattened on the ulna side. Carry them with
    # the hand material so the bodycam uses skin shading at the sink.
    group = 2
    sweep([(x,y,z,w,d,el,t) for y,z,w,d,t in [
        (.834,.002,.031,.035,.74),(.864,0,.033,.039,.89),(.906,0,.035,.041,1),
        (.968,.001,.045,.05,.99),(1.035,.004,.055,.058,1.02),
        (1.08,.002,.056,.06,.88),(1.122,0,.051,.057,.72),
        (1.15,0,.053,.058,.53),(1.204,0,.05,.053,.38)]],skin,el,28)
    group = 0
    # Tapered hand wraps. Leave the upper arm and fingers bare.
    sweep([(x,y,0,w,w*1.13) for y,w in [
        (.851,.038),(.879,.04),(.936,.045),(.974,.05),(.99,.05)]],
        "26232a",el,28)
    for i in range(7):
        tube([(x+(.039+i*.002)*cos(a),.865+i*.018+.009*cos(a+s*i*.57),
            (.045+i*.002)*sin(a)) for a in np.linspace(0,2*pi,26)],
            .0026, "9b4729" if i==6 else "48444a",el)
    if s < 0:
        for y,col in [(.864,"bcb397"),(.876,"212325"),(.887,rust)]:
            band(x,y,0,.038,.044,.007,col,el)
        # Rust repair tab below the sleeve hem.
        tube([sleeve(i,16) for i in range(1,6)],.006,rust,sh)
    if s > 0:
        band(x, 0.859, 0, 0.048, 0.05, 0.03, trim, el)
        pad(x, 0.874, -0.048, 0.024, 0.023, 0.008, metal, el)
        pad(x, 0.874, -0.054, 0.02, 0.019, 0.006, "142729", el)
        for j in range(3):
            pad(
                x + j * 0.009 - 0.009,
                0.875,
                -0.061,
                0.002,
                0.006,
                0.001,
                "abb08e",
                el,
                6,
            )


# Four bias-cut drapes, slit along centre front and back. Bind the low
# edges to the thighs with a little drag from the pelvis.
for side in [-1,1]:
    for front in [-1,1]:
        def panel(u,v):
            a = u*1.57
            crease = sin(17*u + 1.1*side + v*3) + .48*sin(29*u - 4*v)
            # Pointed swallowtails. Lift one half across the hip, leave
            # the other long enough to catch the wind behind the rider.
            drop = (.517 if front==-1 else .296) + side*.071
            tip = .143*max(0, 1-abs(u-.27)*2.7)
            turn = .065*max(0,1-u*7)*v*v
            width = .249 + .083*v + (.008+.011*v)*crease
            thick = .189 + .043*v + (.006+.013*v)*crease
            split = .006 + .11*v*v
            return [side*(split+(width-split)*sin(a)),
                    .995 - v*(drop + .026*sin(u*4) + tip + .015*crease),
                    front*(thick*cos(a)+turn)-.046*v]
        for k in range(16):
            start = len(vertices[group])
            for j in range(25):
                v,u = k/15,j/24
                # Oxblood turned facing and a self-coloured raised border.
                colour = "ab1026" if (j<3 or k==15 or (side<0 and j<5)) else "21232b"
                if side==1 and front<0 and k in (10,11) and j<13:
                    colour="9b172e"
                tone=tint(colour)*(.86+.23*cos(19*u+v*3)+.21*v+.07*rnd())
                vertices[group].append((panel(u,v),tone,bones["Spine"]))
                if k and j:
                    b=start+j
                    for tri in [(b-26,b-1,b),(b-26,b,b-25)]:
                        indices[group].append(tri if front==side else tri[::-1])
        for v in [.964]:
            tube([panel(j/24,v) for j in range(25)],.0031,"bd9571","Spine")
        tube([panel(.003,j/15) for j in range(16)],.004,"cd2436","Spine")
        if side==1 and front==-1:
            for k in range(3):
                tube([panel(.29+k*.065,v/15) for v in range(9+k,15)],
                     .006, "e41f3a" if k==0 else "d0c09a","Spine")

# Cinch belt and battered removable pouches.
band(0,.976,0,.244,.184,.072,"161619","Spine")
pad(0,.98,.186,.047,.025,.009,"8c805d")
pad(0,.98,.195,.036,.018,.005,"27242a")
for side in (-1,1):
    for i in range(2):
        x=side*(.108+i*.081)
        z=.165-i*.042
        pad(x,.94,z,.044,.062,.031,"333035")
        pad(x,.969,z+.027,.046,.025,.013,"4b4541")
        pad(x,.958,z+.042,.007,.008,.002,"a59772")
    for j in range(2):
        tube([body(i,48+side*(6+j)) for i in range(9,29)],.007,"363338","Spine")

# Back carrier, weather flap and tie-downs.
pad(0,1.198,-.19,.17,.197,.047,"202328")
pad(0,1.359,-.21,.175,.049,.042,"3b3836")
for side in (-1,1):
    pad(side*.129,1.187,-.238,.016,.197,.012,"4d4741")
    pad(side*.129,1.35,-.25,.021,.016,.008,"908770")
# Collapsed river rod with a spool and line guides.
def pole(t):
    return (-.143-.13*t,1.014+t*.915,-.218-.023*t)
tube([pole(0),pole(.26)],.017,"6f4b34","Spine",9)
tube([pole(.22),pole(.65)],.009,"373539","Spine",9)
tube([pole(.65),pole(1)],.0046,"85877f","Spine",8)
oval(-.194,1.193,-.222,.046,.044,.021,"8f7651","Spine")
oval(-.194,1.193,-.239,.034,.033,.009,"2a2928","Spine")
for k in [.26,.51,.68,.85,.996]:
    tube([pole(k-.015),pole(k)],.009,"b65e34","Spine")
    tube([np.add(pole(k),[-.009+.009*cos(a),.009*sin(a),0])
          for a in np.linspace(0,2*pi,13)],.002,"a49e88","Spine")
# Sealed, striated prop in an angular orange scabbard on the opposite strap.
pad(.173,1.238,-.22,.048,.134,.028,"191a20")
pad(.173,1.215,-.24,.038,.089,.018,"774131")
for j in range(7):
    pad(.173,1.168+.015*j,-.258,.029,.002,.003,"aa6745")
tube([(.168,1.335,-.222),(.201,1.428,-.226),(.245,1.478,-.229)],.027,"292a2b","Spine",8)
tube([(.239,1.47,-.229),(.251,1.482,-.229)],.028,"ac492b","Spine",8)

# CC0 MakeHuman 2020 basemesh and macro targets for a bespoke face and hands.
# Only the cropped topology, weighted and coloured in bind space, enters the GLB.
import hashlib, io, subprocess, os
from pathlib import Path


def source(name, digest):
    local = Path(os.environ.get("MAKEHUMAN_DATA", ".")) / Path(name).name
    url = "https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/"
    body = (
        local.read_bytes()
        if local.is_file()
        else subprocess.check_output(["curl", "-fsSL", url + name])
    )
    if hashlib.sha256(body).hexdigest() != digest:
        raise ValueError("Unexpected source checksum for " + name)
    return body.decode("utf8")


base = source(
    "3dobjs/base.obj",
    "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c",
)
xyz = []
parts = {}
for line in base.splitlines():
    if line.startswith("v "):
        xyz.append(list(map(float, line.split()[1:])))
    if line.startswith("g "):
        faces = parts.setdefault(line.split()[1], [])
    if line.startswith("f "):
        faces.append([int(k.split("/")[0]) - 1 for k in line.split()[1:]])
mesh = np.array(xyz)
for ethnicity, factor, digest in [
    (
        "african",
        0.71,
        "894abc1fbb3d28543a51fef16f89d5d4bdf9aa2e1534413339811a3d47818b7d",
    ),
    (
        "caucasian",
        0.29,
        "70e228ba7164737dae664454394536fc5935fa48d333c1a97d77e2dc6eacc5f5",
    ),
]:
    shift = np.loadtxt(
        io.StringIO(
            source("targets/macrodetails/" + ethnicity + "-male-young.target", digest)
        )
    )
    mesh[shift[:, 0].astype(int)] += factor * shift[:, 1:]


def center(name):
    return mesh[parts["joint-l-" + name]].reshape(-1, 3).mean(0)


def unit(v):
    return v / np.linalg.norm(v)


def surface(mask, positions, color, bone):
    mapping = {}
    for face in parts["body"]:
        if not all(mask[i] for i in face):
            continue
        corners = []
        for idx in face:
            if idx not in mapping:
                mapping[idx] = len(vertices[group])
                vertices[group].append((positions[idx], color(idx), bones[bone]))
            corners.append(mapping[idx])
        for k in range(2, len(corners)):
            indices[group].append((corners[0], corners[k - 1], corners[k]))


# Rotate the spread bind hands about their own wrist basis, with a gentle finger curl.
group = 2
wrist = center("hand")
axis = unit(center("finger-3-2") - wrist)
across = center("finger-2-1") - center("finger-5-1")
front = unit(across - axis * np.dot(across, axis))
outward = np.cross(front, axis)
for s, l in [(-1, "L"), (1, "R")]:
    local = (mesh * [s, 1, 1] - wrist) @ np.array([outward, axis, front]).T
    X, D, Z = local.T
    mask = (D > -0.64) & (abs(X) < 0.93) & (abs(Z) < 0.92) & (mesh[:, 0] * s > 3.8)
    # Progressively curl each digit around the thumb side of the palm.
    # Keeping the swept length constant preserves the finger silhouettes.
    flex = np.clip(D - 1.005 + np.maximum(0, -Z) * 0.16, 0, 1.2)
    angle = flex * (1.45 - 0.38 * Z)
    hand = np.array(
        [
            s * (0.207 + 0.092 * X * np.cos(angle) - 0.061 * (1 - np.cos(angle))),
            0.857
            - (D - flex) * 0.091
            - 0.061 * np.sin(angle)
            - 0.092 * X * np.sin(angle),
            Z * (0.091 - 0.031 * flex),
        ]
    ).T
    surface(
        mask,
        hand,
        lambda i: tint(skin) * (1.04 - 0.17 * X[i] + 0.12 * (rnd() - 0.5)),
        l + "Wrist",
    )

group = 1


# Tone gradients for lower beard, cropped hair, lips, temples and brows.
def human(v):
    return np.array(v) * [0.119, 0.118, 0.112] + [0, 1.817 - 0.118 * 9.766, -0.031]


def headcolor(i):
    x, y, z = mesh[i]
    x = abs(x)
    tone = tint(skin)
    if z > 1.4 and abs(y - 7.955) < 0.101 and x < 0.27:
        tone = tint("854133" if y > 7.957 else "9f5947")
        tone *= 1 - 0.69 * exp(-(((y - 7.963) / 0.019) ** 2))
    if z > 1.43:
        tone *= 1 - 0.86 * exp(
            -(((x - 0.121) / 0.064) ** 2) - ((y - 8.185) / 0.037) ** 2
        )
        tone *= 1 - 0.38 * exp(-(((x - 0.19) / 0.06) ** 2) - ((y - 8.24) / 0.08) ** 2)
        tone *= 1 + 0.23 * exp(-((x / 0.066) ** 2) - ((y - 8.406) / 0.25) ** 2)
    if z > 1.24 and 0.11 < x < 0.48:
        tone *= 1 - 0.83 * exp(-(((y - 8.686) / 0.022) ** 2))
        tone *= 1 - 0.36 * exp(-(((y - 8.561) / 0.039) ** 2))
    if z > 1.15 and 8.42 < y < 8.91 and x < 0.56:
        tone *= 0.69
    if z > 1.25 and x < 0.58 and x > 0.1 and abs(y - 8.808 - 0.05 * sin(x * 6)) < 0.042:
        tone = tint("34251d") * (0.86 + 0.42 * rnd())
    if y < 8.54 and z > 0.67 and x < 0.7:
        beard = np.clip((8.021 + 0.68 * x - y) / 0.19, 0, 1)
        beard *= min(1, (0.7 - x) * 10, (z - 0.67) * 8)
        tone *= 1 - beard * (0.79 - 0.15 * rnd())
        if x < 0.26 and z > 1.42 and y > 8.0:
            tone *= 1 - 0.64 * max(0, 1 - abs(y - 8.10) * 12)
    if z < 0.02 and y < 7.56:
        tone *= 0.64
    line = 8.12 + 0.62 * (z + 0.15) + 0.15 * x
    if z < 1.55 and x < 0.773 and y > 7.94:
        fade = np.clip((y - max(8.02, line) + 0.168) / 0.21, 0, 1)
        tone = (1 - fade) * tone + fade * tint("201b19") * (0.52 + rnd())
    return tone * (0.90 + 0.18 * rnd())


head_mask = (mesh[:, 1] > 6.45) & (abs(mesh[:, 0]) < 1.18)
skull = human(mesh)
# Tuck trapezius right under the collar, including in a turned head pose.
weight = np.clip((7.45 - mesh[:, 1]) / 0.86, 0, 1)
skull[:, 0] *= 1 - weight * 0.61
skull[:, 2] = skull[:, 2] * (1 - weight * 0.61) + 0.029 * weight
skull[:, 1] -= 0.043 * weight
# Keep hidden lips and beard under the wrap, tapering to the cheekbones.
covered = np.clip((1.672-skull[:,1])/.024,0,1)
skull[:,2] -= np.maximum(0,skull[:,2]-.103)*covered
skull[:,0] *= 1-.09*covered
head_mask &= (skull[:, 1] > 1.620) & (skull[:, 1] < 1.767)
surface(head_mask, skull, headcolor, "Skull")
for s in (-1, 1):
    x, y, z = human(center("eye") * [s, 1, 1])
    oval(x, y, z, 0.0184, 0.0175, 0.0184, "b9a48d", "Skull", 22, 12)
    y -= 0.00285
    oval(x, y, z + 0.0172, 0.0074, 0.0072, 0.002, "35241c", "Skull")
    oval(x, y, z + 0.0188, 0.0036, 0.0037, 0.0012, "171515", "Skull")
    oval(
        x - 0.0021,
        y + 0.0017,
        z + 0.0199,
        0.00095,
        0.00094,
        0.00048,
        "d0d4d7",
        "Skull",
        7,
        4,
    )
# Tightly clipped hair. Distribute the texture over the actual scalp triangles.
for face in parts["body"]:
    q = mesh[face].mean(axis=0)
    x, y, z = q
    if y < 8.1 or y < 8.12 + 0.62 * (z + 0.15) + 0.15 * abs(x) or abs(x) > 0.753:
        continue
    patch = skull[face]
    # Use the vertex nearest the hairline so tufts stop at the fade.
    if any(
        v[1] < max(8.09, 8.12 + 0.62 * (v[2] + 0.15) + 0.15 * abs(v[0]))
        for v in mesh[face]
    ):
        continue
    if patch[:, 1].mean() > 1.721 or patch[:, 1].min() < 1.616:
        continue
    direction = unit(np.cross(patch[1] - patch[0], patch[2] - patch[0]))
    area = np.linalg.norm(np.cross(patch[1] - patch[0], patch[2] - patch[0]))
    for k in range(int(area * 26500)):
        u, v = rnd(), rnd()
        pos = (patch[0] * (1 - u) + patch[1] * u) * (1 - v) + (
            patch[-1] * (1 - u) + patch[2] * u
        ) * v
        # A short tapered tuft following the normal instead of bead-shaped locks.
        h = 0.0032 + 0.0012 * rnd()
        color = tint(random.choice(["282221", "211f19", "271f19"]))
        start = len(vertices[group])
        u = unit(patch[1] - patch[0])
        v = np.cross(direction, u)
        for i in range(4):
            r = i * pi / 2 + k
            vertices[group].append(
                (pos + h * (cos(r) * u + sin(r) * v), color, bones["Skull"])
            )
            indices[group].append((start + i, start + (i + 1) % 4, start + 4))
        vertices[group].append(
            (pos + h * (direction + 0.34 * u), color * 1.22, bones["Skull"])
        )


# Cowl, overlapping bias folds and raised half mask. Keep on the head
# surface so the front panel never closes across the body camera.
sweep([(0,y,z,w,d) for y,z,w,d in [
    (1.467,.006,.132,.122),(1.49,.009,.141,.126),
    (1.524,.014,.121,.12),(1.547,.016,.114,.109),
    (1.561,.024,.098,.108),(1.607,.039,.094,.107),
    (1.632,.042,.092,.11),(1.646,.044,.091,.112),
    (1.656,.044,.085,.109)]],"202128","Skull",44,.008)
for i in range(4):
    r=.132-i*.009
    tube([(r*cos(a),1.491+.023*i+.014*sin(2*a+i),.012+(r-.004)*sin(a))
        for a in np.linspace(0,2*pi,45)],.008,"313038","Skull",8)
for i in range(3):
    tube([(.03+.01*i,1.591,.142-i*.005),(.038+.01*i,1.625,.142-i*.006)],
         .0023,"bb5636","Skull")
# Six-panel low crown. Face is hidden together with the cap in first person.
crown = [(1.705,.092,.112),(1.715,.097,.116),(1.737,.107,.136),
         (1.763,.109,.135),(1.793,.100,.121),(1.815,.076,.095),
         (1.826,.047,.062),(1.83,.007,.008)]
def crown_point(row,a):
    y,w,d = row
    if y>1.72: y -= .014*max(0,sin(a))
    return (w*cos(a),y+.009*sin(a),.009+d*sin(a))
start = len(vertices[group])
sweep([(0,y,.009,w,d) for y,w,d in crown],"202129","Skull",48,power=.88)
for i,(pt,_,_) in enumerate(vertices[group][start:]):
    pt[1] += .009*sin(i*2*pi/48)
    pt[1] -= .014*max(0, sin(i*2*pi/48))*(1 if i//48>1 else 0)
for i in range(6):
    angle = i*pi/3+pi/2
    tube([crown_point(row,angle) for row in crown],.0019,"424149","Skull")
    x,y,z = crown_point(crown[4],angle+pi/6)
    oval(x*1.05,y,z*1.05,.004,.004,.004,"726d63","Skull")
oval(0,1.831,.009,.01,.005,.01,"333439","Skull")
# Crown fastening and a small contrasting keeper.
pad(0,1.71,-.105,.04,.008,.003,"514d41","Skull")
pad(-.023,1.71,-.11,.009,.009,.003,"c76833","Skull")
# Visor with a rolled edge and two rows of stitching on a concave brim.
def brim(u,v):
    return (.097*u,1.729-.011*u*u-.015*v,.048+.032*(1-u*u)+v*(.105-.052*u*u))
for k in range(9):
    start = len(vertices[group])
    for j in range(33):
        u = j/16-1
        vertices[group].append((brim(u,k/8),tint("24252b"),bones["Skull"]))
        if k and j:
            a = start+j
            indices[group].extend([(a-34,a-1,a),(a-34,a,a-33)])
for v,r,col in [(1,.004,"373735"),(.91,.001,"89816c"),(.85,.001,"625f54")]:
    tube([brim(j/16-1,v) for j in range(33)],r,col,"Skull")
for sign in (-1,1):
    tube([(0,1.788,.136),(.015*sign,1.766,.146),(0,1.743,.148)],.0038,"d7c8a7","Skull")
tube([(0,1.778,.144),(0,1.754,.148)],.003,"ea7037","Skull")


def weights(positions, bindings):
    """Preserve first-person surface IDs in slot zero and feather the joint seams."""
    primary = np.asarray(bindings)
    joints = np.zeros((len(primary), 4), dtype=np.uint8)
    joints[:, 0] = primary
    influence = np.zeros_like(joints, dtype=float)
    influence[:, 0] = 1
    x, y, z = positions.T

    def smooth(lo, hi):
        t = np.clip((y - lo) / (hi - lo), 0, 1)
        return t * t * (3 - 2 * t)

    def blend(source, target, mix):
        mask = primary == bones[source]
        joints[mask, 1] = bones[target]
        influence[mask, 1] = mix[mask]
        influence[mask, 0] = 1 - mix[mask]

    blend("Spine", "Pelvis", 1 - smooth(0.872, 1.078))
    # Split the front folds between the thighs. The hip creases lift on
    # each pedal stroke while the centre seam remains shared.
    hem = (1 - smooth(0.826, 1.046)) * np.clip((z + 0.044) / 0.131, 0, 1) * 0.68
    hem = np.maximum(hem,(1-smooth(.52,.925))*.84)
    hem *= primary == bones["Spine"]
    influence[:, :2] *= 1 - hem[:, None]
    for slot, side, d in [(2, "L", -1), (3, "R", 1)]:
        mask = hem > 0
        joints[mask, slot] = bones[side + "Hip"]
        influence[mask, slot] = hem[mask] * np.clip(0.5 + d * x[mask] * 7, 0, 1)
    blend("Skull", "Spine", 1 - smooth(1.51, 1.602))
    for side in "LR":
        bend = smooth(0.449, 0.548)
        blend(side + "Hip", side + "Knee", 1 - bend)
        blend(side + "Knee", side + "Hip", bend)
        blend(
            side + "Shoulder",
            "Spine",
            smooth(1.339, 1.481) * np.clip((0.303 - abs(x)) / 0.132, 0, 1),
        )
        blend(side + "Elbow", side + "Shoulder", smooth(1.069, 1.205))
        blend(side + "Wrist", side + "Elbow", smooth(0.832, 0.873))
        mask = primary == bones[side + "Hip"]
        f = smooth(0.803, 0.958)[mask] * 0.60
        joints[mask, 2] = bones["Pelvis"]
        influence[mask, 2] = f
        influence[mask, 0] -= f
    assert np.min(influence) >= 0 and np.allclose(influence.sum(axis=1), 1)
    return joints, influence


# Doubled skate straps, heel reinforcement and oxidised buckles.
group = 0
for sign,side in [(-1,"L"),(1,"R")]:
    ankle = side+"Ankle"
    x=sign*.1
    sweep([(x,y,-.002,w,d) for y,w,d in [
        (.068,.072,.082),(.107,.079,.087),(.165,.083,.096),(.187,.087,.099)]],
        "211e25",ankle,18)
    for y,w,d in [(.09,.079,.094),(.146,.089,.102)]:
        sweep([(x,y,-.003,w,d),(x,y+.029,-.003,w,d)],
            "7b1726" if y>.1 else "544a42",ankle,16)
        pad(x+sign*.072,y+.014,.056,.012,.016,.021,"d6c7ac",ankle,6)
    # Offset bootlace guard.
    tube([(x-.059,.089,.106),(x,.118,.121),(x+.059,.089,.106)],
         .012,"a11929",ankle,6)

# Tailoring pass: slim the torso and hang the sleeves closer without
# changing wrist, ankle or head anchors used by the existing IK solver.
for part in (0,2):
    for pos, _, slot in vertices[part]:
        bone = nodes[slot]["name"]
        if bone in ("Spine","Pelvis"):
            above = np.clip((pos[1]-.52)/.38,0,1)
            pos[0] *= .826-.122*above-.046*exp(-((pos[1]-1.082)/.136)**2)
            pos[2] *= .94-.106*above
        elif bone.endswith(("Shoulder","Elbow")):
            t = np.clip((pos[1]-.86)/.22,0,1)
            pos[0] *= 1-.182*t
            pos[2] *= 1-.179*t
        elif bone.endswith(("Knee","Hip")):
            pos[0] *= .919
            pos[2] *= .936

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
    # The elliptical sweeps converge at both poles. Drop collapsed caps and
    # zero-area pole triangles after computing smooth vertex normals.
    f = f[np.linalg.norm(normals, axis=1) > 1e-13]
    skin_joints, skin_weights = weights(p, b)
    attr = dict(
        POSITION=buf(p, "VEC3", bounds=True),
        NORMAL=buf(norm, "VEC3"),
        COLOR_0=buf(c, "VEC3"),
        JOINTS_0=buf(skin_joints, "VEC4", "u1"),
        WEIGHTS_0=buf(skin_weights, "VEC4"),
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
