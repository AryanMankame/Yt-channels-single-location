import numpy as np
A = np.array
def spl(pts, n):       # Catmull-Rom through the points
    p = A(pts, float); q = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]; o = []
    for t in np.linspace(0, len(p) - 1 - 1e-9, n): i = int(t); u = t - i; a, b, c, d = q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return A(o)
