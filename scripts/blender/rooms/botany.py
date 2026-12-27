"""Small planting studies for the loggia. Points are in room metres, Y up.

Use broad open faces for the thin blades and petals. The paired lip and keel
give them depth from an oblique view. Vertex paint runs from the shaded base
to the sunlit edge, so the same geometry works without a shadow map on phones.
"""

from math import cos, pi, sin, tau
from random import Random

from atelier import FRONT, RIGHT, UP, Vector, linear


def tint(color, light):
    r, g, b, _ = linear(color) if isinstance(color, str) else color
    return (min(1, r * light), min(1, g * light), min(1, b * light), 1.0)


def radial(a):
    return RIGHT * cos(a) + FRONT * sin(a)


def leaf(batch, start, step, side, width, color, curl=0.1):
    """A bowed leaf with a raised midrib. It grows across rather than through the stem."""
    d = step.normalized()
    face = d.cross(side).normalized()
    if face.y < 0:
        face = -face
    mid = start + step * .43
    ridge = mid + face * (width * .44)
    shoulder = start + step * .79 + face * (step.length * curl * .6)
    batch.add(
        [start, mid - side * width, ridge, mid + side * width,
         shoulder - side * width * .55, shoulder + side * width * .55, start + step + face * (step.length * curl)],
        [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 5, 3), (4, 6, 2), (2, 6, 5)],
        [tint(color, v) for v in (.47, .91, 1.31, .77, 1.12, .94, 1.25)],
    )


def pot(clay, origin, rng):
    # The light band is slip under a rolled lip, with a pair of cobalt fillets.
    # Use one continuous turned cross-section including the inner wall.
    profile = [
        (.181, .000, "#66402d"), (.203, .000, "#733d2c"), (.219, .015, "#b96442"),
        (.221, .037, "#df8b5b"), (.215, .046, "#a95938"), (.213, .064, "#994a30"),
        (.234, .084, "#bf6542"), (.262, .115, "#c8744e"), (.288, .165, "#cd7650"),
        (.302, .215, "#de8a5f"), (.309, .273, "#de8b5c"),
        (.308, .302, "#df8857"), (.306, .306, "#9b5233"), (.310, .31, "#d77f50"),
        (.312, .314, "#f39e69"), (.31, .318, "#da7e4d"), (.307, .322, "#b9623b"),
        (.295, .374, "#d5784e"), (.291, .389, "#a85639"),
        (.292, .398, "#84462c"), (.302, .402, "#c67550"), (.312, .406, "#ebad78"),
        (.316, .413, "#e0a06d"), (.316, .419, "#f8e4b8"), (.316, .423, "#f6d598"),
        (.316, .424, "#354856"), (.316, .430, "#1e6571"), (.316, .431, "#fbebb6"),
        (.316, .455, "#eed096"), (.316, .456, "#4a8180"), (.316, .462, "#1e454b"),
        (.316, .463, "#fbdfad"), (.316, .471, "#f4d6a6"), (.316, .474, "#b25e44"),
        (.315, .478, "#804126"), (.327, .481, "#b65d3a"), (.338, .487, "#da7951"),
        (.342, .499, "#ee9e65"), (.339, .511, "#f0a36b"), (.327, .518, "#ec975f"),
        (.305, .518, "#dc885b"), (.292, .512, "#bb6740"), (.286, .500, "#8a422e"),
        (.282, .482, "#6c3824"), (.27, .419, "#683723"), (.248, .292, "#421f16"),
    ]
    steps = 48
    spokes = [radial(tau * i / steps) for i in range(steps)]
    clay.loft([[origin + UP * y + v * r for v in spokes] for r, y, _ in profile],
              [tint(c, rng.uniform(.93, 1.04)) for _, _, c in profile for v in spokes])
    clay.lathe(origin, [(.274, .442), (.274, .456), (.152, .47)], "#3a291d", 32)
    # Inlaid laurel pairs on the slip. Part of the vessel rather than the flowers.
    for j in range(34):
        a = tau * j / 34
        across = radial(a + pi/2)
        center = origin + radial(a) * .318 + UP * .443
        for s in (-1, 1):
            clay.add([center, center + across * s * .012 + UP * .006,
                      center + across * s * .024 - UP * .008, center + across * s * .012 - UP * .004],
                     [(0, 1, 2, 3)], "#28636a")


def lavender_spike(stems, tips, start, axis, scale, rng):
    """Separate the flower whorls with short stretches of visible stalk."""
    side = axis.cross(FRONT).normalized()
    front = axis.cross(side)
    base = rng.choice(["#744aae", "#865fc8", "#996ae2", "#674399"])
    lip = rng.choice(["#c9acfb", "#b594ed", "#a87eee", "#d5bcfb"])
    phase = rng.uniform(0, tau)
    tiers = rng.choice((6, 7, 8))
    for j in range(tiers):
        t = j / (tiers - 1)
        mount = start + axis * (.146 * scale * (1 - (1 - t)**1.32))
        radius = (.021 - .011 * t**2) * scale
        height = (.023 - .006 * t) * scale
        # Four cupped, outward-facing calyces per node, in alternating pairs.
        for k in range(4):
            a = phase + pi * .5 * k + j * 2.41 + rng.uniform(-.22, .22)
            out = side * cos(a) + front * sin(a)
            cross = axis.cross(out)
            p = mount + out * radius * rng.uniform(.68, 1.16) + axis * height * .55
            rim = p + axis * height * rng.uniform(.32, .78)
            width = radius * .59
            v = cross * width
            points = [mount, p - v, p + out * width * .55, p + v,
                      rim - v * .74, rim + out * width * .63, rim + v * .82]
            stems.add(points,
                      [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3), (4, 6, 5)],
                      [tint(base, .43), tint(base, .94), tint(base, 1.47), tint(base, .79),
                       tint(lip, .78), tint(lip, 1.15), tint(lip, .88)])
            if j < tiers - 1 and (k + j) % 3 != 1:
                # Open lower florets, with a smaller upright upper lip.
                foot = rim + out * .002
                tip = foot + out * .009 + axis * .008
                tips.add([p, foot - v, tip - v * .86, tip - axis * .002, tip + v * .86, foot + v,
                          foot + axis * .011],
                         [(0, 1, 3, 5), (1, 2, 3), (3, 4, 5), (1, 6, 5)],
                         [tint(lip, f) for f in (.52, .93, 1.23, 1.12, 1.39, .82, 1.17)])


def lavender(w):
    rng = Random(1474)
    clay = w.batch("Impruneta clay", .006, .756, smooth=True)
    plants = w.batch("Terrace lavender", .012, .83, smooth=True)
    tips = w.batch("Lavender florets", .01, .78, detail=True, smooth=True)
    for side in (-1, 1):
        origin = Vector((side * 4.453, 1.133, -10.89))
        pot(clay, origin, rng)
        for j in range(46):
            a = j * tau * .382 + rng.uniform(-.12, .12)
            out, cross = radial(a), radial(a + pi/2)
            # Shorter peripheral stems give the mound a loose hemispherical habit.
            t = (j/46)**.59
            stem = rng.choice(["#7f945a", "#779260", "#738255", "#9da473"])
            start = origin + out * (.18 * t) + UP * .443
            mid = start + out * t * .109 + UP * .164
            rise = .596 - .294 * t**2 + rng.uniform(-.078, .076)
            top = start + out * (.216 * t) + cross * rng.uniform(-.072, .072) + UP * rise
            axis = (top - mid).normalized()
            length = rng.uniform(.71, 1.17)
            plants.tube([start, mid, top, top + axis * (.15 * length)], .00365, stem, FRONT, 4)
            lavender_spike(plants, tips, top, axis, length, rng)
            # The narrow opposing leaves have a pale upper keel.
            for k in range(5):
                foot = start.lerp(mid, .58 + k * .163)
                for s in (-1, 1):
                    yaw = a + k * 2.4 + s * .91
                    tilt = rng.uniform(.41, .98)
                    blade = radial(yaw) * (1 - tilt * .62) + UP * tilt
                    leaf(plants, foot, blade * rng.uniform(.122, .245), radial(yaw + pi/2),
                         rng.uniform(.007, .016), rng.choice(["#768d65", "#70895c", "#91a379", "#94a78f"]), -.22)
        # Small leaves around the lip soften the transition to the pot.
        for k in range(54):
            angle = k * 2.4
            foot = origin + UP * .554 + radial(angle) * .177
            leaf(plants, foot, radial(angle) * rng.uniform(.102,.195) + UP * rng.uniform(.056, .143),
                 radial(angle + pi/2), rng.uniform(.012, .021), "#93aa83", -.25)


def rose(batch, center, axis, tone, radius, rng):
    """Three overlapping spirals of petals, curled back on the outside."""
    u = axis.cross(FRONT if abs(axis.z) < .88 else RIGHT).normalized()
    v = axis.cross(u)
    phase = rng.random() * tau
    for j in range(14):
        a = j * 2.4 + phase
        side = u * cos(a) + v * sin(a)
        across = u * -sin(a) + v * cos(a)
        t = j / 13
        w = radius * (.57 - .41 * t)
        stem = center - axis * radius * .52 + side * radius * (.33 - .31 * t)
        base = center + side * radius * (.85 - .79 * t)
        edge = base + side * radius * (.14 - .21 * t) + axis * radius * (.36 + .48 * t)
        curl = axis * (.18 * radius)
        batch.add(
            [stem, base - across * w, base + side * .12 * w, base + across * w,
             edge - across * .89 * w - curl * .3, edge + curl * rng.uniform(.36, 1.2),
             edge + across * .89 * w + curl * .25],
            [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3)],
            [tint(tone, f * (1.19 - .48 * t)) for f in (.23, .71, .85, .61, 1.52, 1.87, 1.35)],
        )
    batch.lathe(center + axis * (.69 * radius), [(.16*radius, -.36*radius), (.052*radius, .1*radius)],
                "#edaf47", 6, axis)


def roses(batch, sign, rng):
    # A sheltered rose bush grows in each earthenware urn.
    origin = Vector((4.1*sign, .49, -15))
    batch.lathe(origin, [(.174,-.019),(.214,.122)], "#453524", 20)
    for j in range(24):
        a = j * 2.4
        d = radial(a)
        cross = d.cross(UP)
        green = rng.choice(["#3c703b", "#427238", "#799d4d", "#34592a"])
        dist = rng.uniform(.173, .51)
        end = origin + UP * (1.06 - .81 * dist + rng.uniform(-.147, .21)) + d * dist
        elbow = origin.lerp(end, .56) + UP * .103
        batch.tube([origin, elbow, end], .008, green, cross, 5)
        for k in range(9):
            f = k * .089 + .217
            p = origin.lerp(elbow, f/.56) if f <= .56 else elbow.lerp(end, (f-.56)/.44)
            s = (-1)**k
            step = (d + cross * s + UP * rng.uniform(-.45,.84)).normalized()
            leaf(batch, p, step * rng.uniform(.134, .237), (d - cross * s).normalized(),
                 rng.uniform(.058,.089), green, -.13)
        bud = rng.choice(["#bc2647", "#ed817a", "#b21a35", "#ef6e69", "#ffc49f", "#cf3851"])
        rose(batch, end, (d + UP * rng.uniform(.32, 1.62)).normalized(), bud, rng.uniform(.054, .099), rng)


def grape_leaf(batch, p, direction, side, size, color):
    """Palmate lobes and a raised vein, with gaps catching the sky."""
    d, w = direction * size, side * size
    face = direction.cross(side).normalized() * size
    if face.y < 0:
        face = -face
    mid = p + d * .43 + face * .135
    around = [p]
    for along, across, high in ((-.079, .24, .018), (.245, .47, -.14), (.39, .299, .016),
                                (.517, .555, -.089), (.74, .339, -.04), (.646, .179, .04)):
        around.append(p + d * along + w * across + face * high)
    around.append(p + d - face*.15)
    around += [point - 2 * ((point - p).dot(side)) * side for point in reversed(around[1:7])]
    batch.add(
        [mid] + around, [(0, i+1, 1+(i+1) % 14) for i in range(14)],
        [tint(color, f) for f in (1.45, .51, .82, .92, .75, 1.27, 1.11, 1.04, 1.43, .92, .95, 1.07, .66, .78, .74)],
    )


def grape_cluster(batch, tip, rng):
    for j in range(21):
        h = j / 20
        v = radial(j * 2.4)
        center = tip + v * (.068 * (1 - h**2)) - UP * (.241 * h)
        r = rng.uniform(.026,.039)
        batch.lathe(center, [(.31*r,-r), (r,-.24*r), (.87*r,.62*r), (.41*r,r)],
                    rng.choice(["#78537c", "#574768", "#443458", "#906477"]), 7)


def planting_pits(w):
    # The first two cypresses grow through the paving. A sandstone curb
    # retains a bed of low herbs against each root flare.
    rim = w.batch("Sandstone tree wells", rough=.86, smooth=True)
    herbs = w.batch("Garden sage", rough=.815, smooth=True)
    rng = Random(2801)
    for x, z in [(-5.8, -16.6), (6.1, -17.8)]:
        base = Vector((x, -.18, z))
        rim.lathe(base, [(.55, -.016), (.562, .028), (.54, .046), (.534, .127),
                         (.547, .151), (.554, .162), (.548, .181), (.46, .181), (.448, .164), (.447, .024)],
                  "#c9b88d", 32, closed=True)
        rim.lathe(base, [(.452, -.016), (.452, .129), (.132, .16)], "#503c20", 32)
        for k in range(29):
            angle = tau * k / 29
            root = base + radial(angle) * rng.uniform(.167, .421) + UP * .128
            for j in range(13):
                a = j * 2.4 + angle
                blade = radial(a) * rng.uniform(.065, .167) + UP * rng.uniform(.125, .284)
                leaf(herbs, root, blade, radial(a + pi/2), rng.uniform(.025,.051),
                     rng.choice(["#71853a", "#63863f", "#94a951", "#889d67", "#557839"]), -.24)
            if k % 3:
                p = root + UP * rng.uniform(.19,.34) + radial(angle) * .083
                herbs.beam(root, p, .006, .006, "#6c843c")
                for j in range(6):
                    a = j * tau/6
                    leaf(herbs, p, radial(a) * .044 + UP * .013, radial(a + pi/2), .017, "#ffdc83")
                herbs.lathe(p, [(.017, 0), (.013,.019)], "#e29328", 6)
