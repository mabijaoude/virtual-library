"""A terracotta court, pietra serena arcade and a carved two-tier fountain."""

from math import cos, pi, sin, tau
from random import Random

from atelier import FRONT, RIGHT, UP, Vector

SERENA = "#858987"
LIMESTONE = "#d4c49d"
CREAM = "#f2e6c9"
CIPOLLINO = "#476863"
IVORY = "#fff3d4"
BRONZE = "#af7744"
GILT = "#dfb768"
BLUE = "#265883"
LAPIS = "#214269"
RUST = "#974426"


def furnish(w):
    stone = w.batch("Pietra serena", 0.028, 0.68, bevel=0.009)
    trim = w.batch("Burnished spouts", 0.41, 0.32)
    glaze = w.batch("Glazed maiolica", 0.04, 0.31)
    fine = w.batch("Flower relief", 0.02, 0.51, detail=True)
    stucco = w.batch("Stucco and stucco relief", rough=0.83)
    paving = w.batch("Pietra dura", 0.04, 0.53)
    fountain(stone, trim, glaze, fine)
    floor(paving)
    arcade(stone, trim, glaze, fine, stucco)
    portal(stone, trim, glaze, stucco)
    terrace(w)
    pergolas(w)
    butterflies(w)


def fountain(stone, trim, glaze, fine):
    center = (0, 0, 0)
    # Hollow lower basin and ogee coping. The runtime waterline is 0.601 m.
    stone.lathe(
        center,
        [
            (1.807, 0.123),
            (2.17, 0.123),
            (2.166, 0.184),
            (2.078, 0.222),
            (2.031, 0.332),
            (2.028, 0.472),
            (2.077, 0.519),
            (2.155, 0.564),
            (2.166, 0.659),
            (2.112, 0.714),
            (1.858, 0.716),
            (1.805, 0.66),
        ],
        CREAM,
        80,
        closed=True,
    )
    for y, r, b, h, color in (
        (0.19, 2.15, 0.051, 0.036, SERENA),
        (0.265, 2.059, 0.058, 0.034, BRONZE),
        (0.479, 2.049, 0.051, 0.028, BRONZE),
        (0.602, 2.166, 0.028, 0.038, CIPOLLINO),
        (0.721, 1.976, 0.085, 0.019, CIPOLLINO),
    ):
        glaze.band((0, y, 0), r, b, h, color, 80)
    for j in range(40):
        a = tau * j / 40
        out = Vector((cos(a), 0, sin(a)))
        glaze.lathe(out * 2.027 + UP * 0.373, [(0.084, -0.03), (0.081, 0.026)], BLUE, 16, out)
        trim.band(out * 2.053 + UP * 0.373, 0.08, 0.012, 0.018, GILT, 16, out)
        fine.lathe(out * 2.055 + UP * 0.373, [(0.054, -0.013), (0.011, 0.029)], IVORY, 6, out)
    # Turned stem. The scallops end in eight bronze spillways that feed the pool.
    stone.lathe(
        center,
        [
            (0.531, 0.321),
            (0.531, 0.578),
            (0.469, 0.657),
            (0.363, 0.732),
            (0.286, 0.818),
            (0.229, 0.982),
            (0.288, 1.069),
            (0.356, 1.115),
            (0.401, 1.201),
            (0.579, 1.273),
            (0.715, 1.396),
            (0.717, 1.481),
            (0.599, 1.481),
            (0.575, 1.406),
            (0.362, 1.346),
            (0.141, 1.346),
        ],
        CREAM,
        48,
    )
    for y, r in ((0.677, 0.47), (0.801, 0.311), (1.117, 0.364), (1.414, 0.734)):
        trim.band((0, y, 0), r, 0.065, 0.041, BRONZE, 48)
    for j in range(24):
        a = tau * j / 24
        out = Vector((cos(a), 0, sin(a)))
        cross = Vector((-sin(a), 0, cos(a)))

        def leaf(y, r, b, *, out=out, cross=cross):
            p = out * r + UP * y
            return [p - cross * b, p + out * 0.048, p + cross * b, p - out * 0.045]

        glaze.loft(
            [
                leaf(1.125, 0.356, 0.021),
                leaf(1.237, 0.542, 0.064),
                leaf(1.365, 0.708, 0.088),
                leaf(1.418, 0.728, 0.053),
            ],
            IVORY if j % 2 else SERENA,
        )
        if j % 3 == 0:
            trim.lathe(
                out * 0.686 + UP * 1.412,
                [(0.073, -0.046), (0.068, 0.059), (0.044, 0.102), (0.049, 0.134)],
                GILT,
                16,
                out,
            )
    stone.lathe(center, [(0.211, 1.322), (0.168, 1.544), (0.091, 1.615)], LIMESTONE, 28)
    trim.lathe(center, [(0.129, 1.563), (0.128, 1.627), (0.079, 1.674), (0.064, 1.733)], BRONZE, 24)


def floor(paving):
    for r, width, c in (
        (2.405, 0.188, CIPOLLINO),
        (2.546, 0.061, CREAM),
        (2.862, 0.059, CREAM),
        (2.983, 0.166, CIPOLLINO),
    ):
        paving.band((0, 0.015, 0), r, width, 0.015, c, 96)
    for j in range(48):
        a = j * tau / 48
        paving.box(
            (cos(a) * 2.703, 0.015, sin(a) * 2.703),
            (0.178, 0.019, 0.178),
            LIMESTONE if j % 2 else IVORY,
            (0, pi / 4 - a, 0),
        )
    for side in (-1, 1):
        for r, width, c in ((4.23, 0.11, LIMESTONE), (4.38, 0.127, CIPOLLINO), (4.49, 0.066, LIMESTONE)):
            paving.box((side * r, 0.015, 1.43), (width, 0.018, 15.356), c)
        for z in (-5.6, -2.8, 0, 2.8, 5.6, 8.4):
            paving.box((side * 5.25, 0.017, z), (0.867, 0.022, 0.867), CIPOLLINO, (0, pi / 4, 0))
        for z in (-6.224, 9.054):
            paving.box((side * 2.15, 0.013, z), (4.287, 0.015, 0.087), LIMESTONE)
    # Intermittent inset stones across the central court. Keep the axes open.
    for x in range(-3, 4):
        for iz in range(-4, 7):
            z = iz * 1.4 + 0.653
            if x * x * 1.69 + z * z < 10.4 or (not x and z > 0):
                continue
            paving.box((x * 1.3, 0.009, z), (0.118, 0.012, 0.118), LIMESTONE, (0, pi / 4, 0))


def arcade(stone, trim, glaze, fine, stucco):
    for side in (-1, 1):
        x = side * 5.25
        for z in (-4.2, -1.4, 1.4, 4.2, 7.0):
            # Fill the spandrels above the opening. Separate mouldings wrap
            # both faces and return across the soffit to the impost.
            angles = [i * pi / 32 for i in range(33)]
            outline = [(x - 0.135, 4.43 + sin(a) * 1.39, z + cos(a) * 1.39) for a in angles]
            stucco.prism(
                outline + [(x - 0.135, 5.951, z - 1.39), (x - 0.135, 5.951, z + 1.39)], (0.27, 0, 0), CREAM
            )
            for face in (-1, 1):
                for r, b, d, c in ((1.33, 0.152, 0.12, SERENA), (1.41, 0.047, 0.147, IVORY)):
                    pts = [(x + face * 0.162, 4.43 + sin(a) * r, z + cos(a) * r) for a in angles]
                    stucco.rail(pts, b, d, c, RIGHT)
                for i in range(1, 12):
                    a = i * pi / 12
                    fine.box(
                        (x + face * 0.235, 4.43 + sin(a) * 1.331, z + cos(a) * 1.331),
                        (0.031, 0.018, 0.164),
                        LIMESTONE,
                        (-a, 0, 0),
                    )
            stone.box((x, 5.763, z), (0.551, 0.27, 0.227), IVORY)
        for z in (-5.6, -2.8, 0, 2.8, 5.6, 8.4):
            # The two terminal piers close the end of the arcade.
            end = z in (-5.6, 8.4)
            if end:
                stucco.box((x, 5.217, z + (0.084 if z > 0 else -0.084)), (0.36, 1.47, 0.337), CREAM)
            for y, r, h, color in (
                (0.33, 0.349, 0.09, SERENA),
                (0.423, 0.304, 0.091, CREAM),
                (3.783, 0.289, 0.068, SERENA),
                (3.874, 0.311, 0.078, CREAM),
                (4.041, 0.374, 0.073, LIMESTONE),
                (4.323, 0.433, 0.063, IVORY),
            ):
                stucco.band((x, y, z), r, 0.086, h, color, 28)
            for j in range(12):
                a = j * tau / 12
                c, s = cos(a), sin(a)
                fine.beam(
                    (x + 0.239 * c, 3.875, z + 0.239 * s),
                    (x + 0.405 * c, 4.223, z + 0.405 * s),
                    0.124,
                    0.084,
                    IVORY,
                    Vector((c, 0, s)),
                )
            if end:
                continue
            for face in (-1, 1):
                normal = RIGHT * face
                p = Vector((x + face * 0.239, 5.475, z))
                glaze.lathe(p, [(0.338, -0.112), (0.338, 0.012)], BLUE, 36, normal)
                glaze.band(p, 0.339, 0.049, 0.093, IVORY, 36, normal)
                trim.band(p + normal * 0.023, 0.292, 0.016, 0.024, GILT, 36, normal)
                for j in range(8):
                    a = j * tau / 8
                    glaze.box(
                        p + normal * 0.041 + Vector((0, sin(a) * 0.143, cos(a) * 0.143)),
                        (0.031, 0.052, 0.19),
                        IVORY,
                        (-a, 0, 0),
                    )
                trim.lathe(p, [(0.069, 0.021), (0.052, 0.089)], GILT, 16, normal)
        for y, w, h, c in (
            (5.952, 0.656, 0.068, SERENA),
            (6.202, 0.651, 0.082, LIMESTONE),
            (6.46, 0.76, 0.139, SERENA),
            (6.55, 0.794, 0.053, IVORY),
        ):
            stucco.box((x, y, 1.4), (w, h, 14.53), c)
        # The arcade carries the gallery roof over the side cases.
        stucco.box((side * 8.053, 6.662, 1.4), (5.353, 0.144, 14.45), CREAM)
        for z in (-4.2, -1.4, 1.4, 4.2, 7):
            for i in range(7):
                stucco.box((side * (5.62 + i * 0.756), 6.589, z), (0.046, 0.089, 2.56), BRONZE)


def portal(stone, trim, glaze, stucco):
    # The door in the runtime fascia sits at z=10.88 facing into the room.
    for s in (-1, 1):
        x = s * 2.492
        stone.box((x, 2.46, 10.625), (0.288, 4.84, 0.369), SERENA)
        stone.box((x, 0.26, 10.591), (0.411, 0.482, 0.43), CREAM)
        stone.box((x, 4.776, 10.59), (0.441, 0.258, 0.464), CREAM)
        for dx in (-0.071, 0, 0.071):
            stucco.box((x + dx, 2.568, 10.424), (0.04, 4.084, 0.038), LIMESTONE)
        # A simple tympanum crest above the original door and its frame.
        stone.beam((s * 2.881, 5.337, 10.542), (0, 6.256, 10.542), 0.127, 0.452, CREAM)
        trim.beam((s * 2.792, 5.254, 10.376), (0, 6.16, 10.376), 0.037, 0.165, BRONZE)
        for y, w, h, c in (
            (0.41, 0.118, 0.191, SERENA),
            (1.441, 0.056, 0.046, BRONZE),
            (1.521, 0.069, 0.061, LIMESTONE),
            (5.342, 0.132, 0.142, SERENA),
        ):
            stucco.box((s * 4.529, y, 10.594), (3.84, h, w + 0.303), c)
        # Deeper returns leave the full-width view and the seat accessible.
        for y, h, c in (
            (0.261, 0.53, LIMESTONE),
            (1.012, 0.16, SERENA),
            (5.84, 0.121, LIMESTONE),
            (6.231, 0.286, SERENA),
        ):
            stone.box((s * 5.386, y, -10.472), (0.471, h, 0.385), c)
    stucco.prism([(-2.58, 5.218, 10.493), (2.58, 5.218, 10.493), (0, 6.145, 10.493)], (0, 0, 0.355), SERENA)
    stone.box((0, 5.272, 10.449), (5.65, 0.131, 0.27), CREAM)
    glaze.lathe((0, 5.676, 10.451), [(0.28, -0.064), (0.28, 0.113)], BLUE, 40, FRONT)
    trim.band((0, 5.676, 10.389), 0.274, 0.044, 0.07, GILT, 40, FRONT)
    for j in range(12):
        a = j * tau / 12
        glaze.box((cos(a) * 0.136, 5.676 + sin(a) * 0.136, 10.351), (0.164, 0.04, 0.046), IVORY, (0, 0, a))
    for y, d, h, c in (
        (1.092, 0.493, 0.086, SERENA),
        (6.375, 0.36, 0.128, LIMESTONE),
        (6.49, 0.473, 0.068, SERENA),
    ):
        stucco.box((0, y, -10.587), (10.647, h, d), c)


def terrace(w):
    # Blooming lavender at the far edge of the sill; nothing in the walking lane.
    plants = w.batch("Terrace lavender", 0.012, 0.83)
    detail = w.batch("Lavender florets", 0.01, 0.78, detail=True)
    rng = Random(1474)
    for side in (-1, 1):
        origin = Vector((side * 4.453, 1.119, -10.89))
        plants.lathe(
            origin,
            [
                (0.203, 0),
                (0.212, 0.046),
                (0.24, 0.084),
                (0.31, 0.271),
                (0.277, 0.443),
                (0.338, 0.457),
                (0.338, 0.517),
                (0.287, 0.517),
                (0.26, 0.414),
                (0.193, 0.185),
            ],
            "#bd6546",
            28,
        )
        plants.band(origin + UP * 0.456, 0.322, 0.04, 0.033, LIMESTONE, 28)
        for j in range(34):
            a = j * tau * 0.382
            out = Vector((cos(a), 0, sin(a)))
            cross = Vector((-sin(a), 0, cos(a)))
            p = origin + out * rng.uniform(0.04, 0.222) + UP * 0.366
            q = p + UP * rng.uniform(0.274, 0.641) + out * rng.uniform(0.039, 0.263)
            plants.beam(p, q, 0.014, 0.013, "#547348")
            for s in (-1, 1):
                center = p.lerp(q, 0.24)
                point = p.lerp(q, 0.75) + cross * 0.188 * s
                middle = center.lerp(point, 0.51) + UP * 0.052
                plants.prism(
                    [center, middle - out * 0.041, point, middle + out * 0.041],
                    UP * 0.013,
                    "#7b9357" if j % 3 else "#597451",
                )
            plants.lathe(
                q,
                [(0.017, -0.033), (0.029, 0.046), (0.006, 0.133)],
                "#836aa9" if j % 3 else "#997bc4",
                6,
                q - p,
            )
            detail.lathe(q + out * 0.021, [(0.018, -0.002), (0.009, 0.082)], "#b8a4cc", 6, q - p)


def pergolas(w):
    """Twin grape walks behind the cypresses. Leave the long garden axis open."""
    frame = w.batch("Chestnut pergolas", rough=0.82)
    foliage = w.batch("Grapevine canopy", rough=0.9)
    fruit = w.batch("Late summer fruit", rough=0.64, detail=True)
    roses = w.batch("Damask roses", rough=0.84)
    brass = w.batch("Loggia door rosettes", 0.63, 0.41)
    rng = Random(407)
    timber = ["#795133", "#795334", "#724728", "#895f39"]
    greens = ["#64803b", "#606e29", "#789036", "#556731", "#a3a64a", "#89903b"]
    soil = -0.18
    # A folded blade with a small central keel, in a vertical or oblique plane.
    def blade(batch, p, d, side, size, pigment):
        point = p + d * size
        mid = p.lerp(point, 0.46)
        wing = side * (size * 0.43)
        normal = d.cross(side).normalized() * (size * 0.16)
        batch.add([p, mid + wing, point, mid - wing, mid + normal, mid - normal * 0.16],
                  [(0,1,4), (1,2,4), (2,3,4), (3,0,4), (1,0,5), (2,1,5), (3,2,5), (0,3,5)], pigment)

    for sign in (-1, 1):
        for z in (-19.2, -20.96):
            frame.box((sign * 6.5, 2.448, z), (6.93, 0.2, 0.18), "#634027")
            for x in (3.34, 6.5, 9.66):
                center = Vector((sign * x, soil, z))
                frame.box(center + UP * 1.28, (0.171, 2.56, 0.171), rng.choice(timber))
                frame.lathe(center, [(0.211, 0), (0.211, 0.122), (0.155, 0.205), (0.152, 0.355),
                                     (0.172, 0.38), (0.156, 0.411)], LIMESTONE, 8)
                frame.box(center + UP * 2.475, (0.276, 0.132, 0.276), "#9e6c46")
                for side in (-1,1):
                    if (x < 4 and side == -1) or (x > 9 and side == 1):
                        continue
                    frame.beam(center + UP * 1.94, center + UP * 2.59 + RIGHT * (sign * side * 0.63),
                               0.117, 0.124, "#6f452a")
                # Gnarled vines anchored at the stone foot wrap the upright.
                path = [center + UP * (t * 2.93) + Vector((.177*cos(t*8.9),0,.169*sin(t*8.9))) for t in [k/14 for k in range(15)]]
                frame.tube(path, 0.042, "#503822", FRONT, 6)
                for i in range(4, 14):
                    for k in range(4):
                        a = rng.uniform(0,tau)
                        d = Vector((cos(a),rng.uniform(-.43,.69),sin(a))).normalized()
                        blade(foliage, path[i], d, d.cross(UP).normalized(), rng.uniform(.14,.368), rng.choice(greens))
        for j in range(16):
            x = sign * (3.237 + j * 0.435)
            frame.box((x, 2.588, -20.08), (0.106, 0.157, 2.584), rng.choice(timber))
            for k in range(6):
                z = -21.16 + k * 0.401
                if (j+2*k) % 11 == 4:
                    continue
                p = Vector((x + rng.uniform(-0.07,0.07), 2.689 + rng.uniform(-.034,.054), z))
                for m in range(6):
                    a = tau * m / 6 + rng.uniform(-.35,.35)
                    d = Vector((cos(a),rng.uniform(-.77,.81),sin(a))).normalized()
                    blade(foliage, p, d, d.cross(UP).normalized(), rng.uniform(.275,.541), rng.choice(greens))
                if k >= 4:
                    drop = rng.uniform(.11,.71)
                    q = p + FRONT * .149 - UP * drop
                    foliage.beam(p, q, .018, .021, "#70522f")
                    for m in range(6):
                        a = tau * m / 6
                        d = Vector((cos(a),-.91,sin(a))).normalized()
                        blade(foliage, p.lerp(q,m/6), d, d.cross(UP).normalized(), rng.uniform(.12,.281), rng.choice(greens))
                    if k == 5 and j % 3 == 1:
                        for b in range(15):
                            center = q + Vector((.056*cos(2.4*b), -b*.014, .052*sin(2.4*b))) * (1.0 - b*.018)
                            fruit.lathe(center, [(.009,-.038),(.036,0),(.008,.035)], "#72516a" if b % 2 else "#432f49", 5)
        # Seat in the shade, facing the distant hills.
        for x in [4.91,8.08]:
            frame.box((sign*x,.307,-20.15),(2.11,.1,.54), CREAM)
            for side in (-1,1):
                frame.box((sign*x+side*.81,.046,-20.15),(.19,.46,.44),SERENA)
        for k in range(5):
            frame.box((sign * 6.5, 2.689, -21.011+k*.46), (6.86, .073, .062), "#91643e")

        # Continue the two existing earthenware urns above the rim.
        origin = Vector((4.1*sign,.49,-15))
        roses.lathe(origin, [(.174,-.019),(.214,.122)], "#453524", 16)
        for j in range(28):
            a = j * 2.4
            d = Vector((cos(a),0,sin(a)))
            cross = d.cross(UP)
            leaf = rng.choice(["#466134","#547038","#66894b","#344e2a"])
            end = origin + UP * rng.uniform(.391,1.02) + d * rng.uniform(.192,.583)
            elbow = origin.lerp(end,.56) + UP*.102
            roses.tube([origin, elbow, end], .013, leaf, cross, 5)
            for k in range(5):
                u = k * .127 + .32
                p = origin.lerp(elbow, u/.56) if u <= .56 else elbow.lerp(end, (u-.56)/.44)
                side = (-1)**k
                blade(roses, p, (d + cross * side + UP * .45).normalized(),
                      (d - cross * side).normalized(), rng.uniform(.135,.256), leaf)
            shade = rng.choice(["#bb4157","#e07272","#ac2e41","#ea8f89","#ebc5a3"])
            size = rng.uniform(.79,1.16)
            roses.lathe(end, [(.015,-.07*size),(.073*size,-.024),(.062*size,.027),(.019,.057)], shade, 8, d + UP*.66)
            for k in range(4):
                t = tau * k / 4
                blade(roses, end, (d + cross*cos(t) + UP*sin(t)).normalized(), cross, .104 * size, shade)

        # Bronze bosses, rivets and escutcheons set into the existing doors.
        for y in (.459,1.85,2.31,3.996):
            for x in (.16,1.69):
                brass.lathe((sign*x,y,10.568),[(.056,-.039),(.057,-.011),(.012,.015)],GILT,10,FRONT)
        for y in (1.15,3.15):
            p = Vector((sign*.925,y,10.599))
            brass.band(p,.193,.02,.025,BRONZE,24,FRONT)
            for j in range(10):
                a = j * tau / 10
                brass.box(p + Vector((.108*cos(a),.108*sin(a),-.014)),(.116,.046,.023),GILT,(0,0,a))
            brass.lathe(p,[(.042,-.049),(.067,-.024),(.062,.011)],BRONZE,12,FRONT)


def butterflies(w):
    """Orange tips visiting the sill and small whites on the terrace roses."""
    wings = w.batch("Garden whites", 0.02, 0.88)
    for side in (-1, 1):
        for x, y, z in [(4.24, 2.16, -11.63), (3.89, 1.68, -14.54)]:
            p = Vector((x*side,y,z))
            wings.lathe(p, [(.001,-.016),(.0026,.001),(.002,.012)], "#684335", 6)
            for s in (-1, 1):
                def point(a,b):
                    return p + Vector((s*a, b, a*.22))
                def patch(points, color):
                    wings.prism([point(a*.001, b*.001) for a,b in points], (0,0,.0014), color)
                patch([(0,6),(27,26),(23,3),(11,-4),(2,-2)], "#fff5b7")
                patch([(27,26),(37,29),(41,21),(38,12),(23,3)], "#ee8f21" if z>-13 else "#fffde0")
                patch([(37,29),(41,27),(44,18),(38,12),(41,21)], "#483932")
                patch([(0,-2),(20,0),(31,-10),(26,-19),(12,-21),(1,-11)], "#fff8d6")
                wings.beam(point(.001,.009),point(.009,.021),.001,.001,"#473728")
