"""A folded three-section wing in its gliding pose. The runtime bends the joints."""
from math import cos, sin, tau
import json

from atelier import UP, Vector

NAME = "Coastal flight study"
IVORY = "#fff9eb"
PEARL = "#bdcbd3"
SLATE = "#8498a7"
TIP = "#252c37"
BILL = "#f9bc46"
PALETTE = [IVORY, PEARL, SLATE, TIP, BILL]


def flight_study(w):
    bird = w.batch(NAME, rough=0.77)
    # A breast, tapered mantle, head and slightly hooked bill. Forward is -Z.
    for sections, shade in [
        ([(-0.204, 0.046, 0.025, 0.031), (-0.119, 0.021, 0.056, 0.061),
          (-0.04, 0.0, 0.074, 0.063), (0.064, -0.003, 0.057, 0.055),
          (0.21, 0.017, 0.022, 0.02)], IVORY),
        ([(-0.258, 0.066, 0.019, 0.023), (-0.221, 0.07, 0.045, 0.047),
          (-0.183, 0.073, 0.041, 0.043), (-0.125, 0.049, 0.034, 0.019)], IVORY),
        ([(-0.316, 0.046, 0.003, 0.004), (-0.303, 0.061, 0.009, 0.009),
          (-0.245, 0.064, 0.016, 0.014)], BILL),
    ]:
        bird.loft([[(rx*cos(tau*i/8), y + ry*sin(tau*i/8), z) for i in range(8)]
                   for z, y, rx, ry in sections], shade)

    for side in (-1, 1):
        bird.lathe((0.041 * side, 0.078, -0.228), [(0.008, -0.003), (0.006, 0.004)], TIP, 6, (side, 0, 0))
        wing = [(0.033, 0.026, -0.092, 0.106), (0.19, 0.054, -0.052, 0.152),
                (0.357, 0.094, -0.121, 0.064), (0.507, 0.063, -0.063, 0.072),
                (0.604, 0.016, 0.024, 0.106), (0.691, -0.039, 0.135, 0.14)]
        def section(i):
            x, y, a, b = wing[i]
            d = 0.105 * (b - a)
            return [(x * side, y, a), (x * side, y + d, (a + b) / 2),
                    (x * side, y - d * 0.57, b), (x * side, y - d * 0.36, (a + b) / 2)]
        for i, shade in enumerate([PEARL, PEARL, SLATE, TIP, TIP]):
            bird.loft([section(i), section(i + 1)], shade)
        for i in range(5):
            x = (0.439 + i * 0.035) * side
            y = 0.065 - i * 0.014
            bird.prism([(x, y, 0.025), (x + 0.047 * side, y - 0.021, 0.04),
                        (x + 0.091 * side, y - 0.045, 0.107 + 0.009 * i)], (0, 0.005, 0), TIP if i > 1 else SLATE)
        bird.prism([(0, 0.016, 0.105), (side * 0.036, 0.014, 0.132), (side * 0.089, 0.026, 0.294),
                    (0, 0.025, 0.279)], (0, 0.008, 0), PEARL)


def export_flight_study(obj, path):
    """Pack the actual mesh in millimetres. Keep this movable prop out of room GLBs."""
    from atelier import linear
    mesh = obj.data
    mesh.calc_loop_triangles()
    layer = mesh.color_attributes["Color"]
    palette = [Vector(linear(shade)) for shade in PALETTE]
    points = []
    for v in mesh.vertices:
        color = Vector(layer.data[v.index].color)
        shade = min(range(len(palette)), key=lambda i: (palette[i] - color).length)
        points.extend([*(round(c * 1000) for c in v.co), shade])
    indices = [i for tri in mesh.loop_triangles for i in tri.vertices]
    data = {"palette": PALETTE, "points": points, "indices": indices}
    path.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
