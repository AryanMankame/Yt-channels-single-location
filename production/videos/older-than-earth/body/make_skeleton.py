# Sculpts a skeleton as distance fields that fit the mannequin, then turns them into meshes. Our own work, no outside data.
import sys; sys.path.insert(0, sys.argv[1]); sys.path.insert(0, '.')
import numpy as np, json
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification as fs
from norm import load
Y, F, H, T = load('.'); B = Y[:13380]; A = np.array
class Field:
    def __init__(s, lo, hi, v): s.lo, s.v = A(lo, float), v; n = np.ceil((A(hi) - s.lo) / v).astype(int) + 1; s.n = n; s.d = np.full(n, .05, 'f4'); s.ax = [s.lo[i] + v * np.arange(n[i]) for i in range(3)]
    def box(s, lo, hi, m=.03): i = np.clip(np.floor((A(lo) - m - s.lo) / s.v).astype(int), 0, s.n - 1); j = np.clip(np.ceil((A(hi) + m - s.lo) / s.v).astype(int) + 1, 1, s.n); sl = tuple(slice(a, b) for a, b in zip(i, j)); return sl, np.stack(np.meshgrid(*[s.ax[q][sl[q]] for q in range(3)], indexing='ij'), -1).astype('f4')
    def add(s, sl, e, k): d = s.d[sl]; h = np.clip(.5 + .5 * (d - e) / k, 0, 1) if k else (e < d) * 1.; s.d[sl] = d * (1 - h) + e * h - k * h * (1 - h)
    def cut(s, sl, e, k): d = s.d[sl]; e = -e; h = np.clip(.5 - .5 * (d - e) / k, 0, 1); s.d[sl] = d * (1 - h) + e * h + k * h * (1 - h)
    def cap(s, a, b, r0, r1=None, k=.004, sub=False):
        a, b = A(a, float), A(b, float); r1 = r0 if r1 is None else r1; R = max(r0, r1); sl, P = s.box(np.minimum(a, b) - R, np.maximum(a, b) + R); d = b - a; u = np.clip(((P - a) @ d) / max(1e-9, d @ d), 0, 1); e = np.linalg.norm(P - a - u[..., None] * d, axis=-1) - (r0 + (r1 - r0) * u); (s.cut if sub else s.add)(sl, e, k)
    def ell(s, c, r, k=.006, sub=False, rx=0):
        c, r = A(c, float), A(r, float); sl, P = s.box(c - r.max(), c + r.max()); q = P - c
        if rx: q = np.stack([q[..., 0], q[..., 1] * np.cos(rx) + q[..., 2] * np.sin(rx), -q[..., 1] * np.sin(rx) + q[..., 2] * np.cos(rx)], -1)
        a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / r ** 2, axis=-1); e = a * (a - 1) / np.maximum(b, 1e-6); (s.cut if sub else s.add)(sl, e, k)
    def path(s, pts, r, k=.002):
        pts = A(pts, float); r = np.broadcast_to(A(r, float), len(pts)).copy(); sl, P = s.box(pts.min(0) - r.max(), pts.max(0) + r.max()); e = np.full(P.shape[:3], 9., 'f4')
        for i in range(len(pts) - 1): a, d = pts[i], pts[i + 1] - pts[i]; u = np.clip(((P - a) @ d) / max(1e-9, d @ d), 0, 1); e = np.minimum(e, np.linalg.norm(P - a - u[..., None] * d, axis=-1) - (r[i] + (r[i + 1] - r[i]) * u))
        s.add(sl, e, max(k, .003))
    def cloud(s, pts, r, k=.004):
        pts = A(pts, float); r = np.broadcast_to(r, len(pts)); sl, P = s.box(pts.min(0) - r.max(), pts.max(0) + r.max()); d, i = cKDTree(pts).query(P.reshape(-1, 3), k=6, workers=-1); s.add(sl, (d - r[i]).min(1).reshape(P.shape[:3]), k)
    def mesh(s, tris):
        v, f, _, _ = marching_cubes(s.d, 0, spacing=(s.v,) * 3); v = (v + s.lo).astype('f4'); f = f[:, ::-1].astype('i4')
        for _ in range(2):   # light smoothing takes the voxel steps off
            for lam in (.5, -.52): n = np.zeros_like(v); c = np.zeros(len(v)); [np.add.at(n, f[:, i], v[f[:, (i + 1) % 3]]) for i in range(3)]; np.add.at(c, f.ravel(), 1); v += lam * (n / c[:, None] - v)
        if len(f) > tris: v, f = fs.simplify(v, f, target_reduction=1 - tris / len(f), agg=4)
        return v, f
def spl(pts, n):       # Catmull-Rom through the points
    p = A(pts, float); q = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]; o = []
    for t in np.linspace(0, len(p) - 1 - 1e-9, n): i = int(t); u = t - i; a, b, c, d = q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return A(o)
out = {}
# ---- skull
f = Field((-.085, 1.515, -.065), (.085, 1.755, .160), .0016); arc = lambda y, R, zc, zr, n=17, lim=1.42: [(R * np.sin(q), y, zc + zr * np.cos(q)) for q in np.linspace(-lim, lim, n)]
f.ell((0, 1.674, .036), (.0685, .0705, .089), 0); f.ell((0, 1.670, .078), (.0590, .056, .053), .02); f.ell((0, 1.628, .030), (.048, .030, .058), .014); f.path([(-.050, 1.652, .104), (-.030, 1.656, .117), (0, 1.652, .1225), (.030, 1.656, .117), (.050, 1.652, .104)], [.0085, .0085, .0095, .0085, .0085], .010)
f.ell((0, 1.612, .098), (.030, .030, .030), .014); f.ell((0, 1.598, .100), (.0315, .017, .0330), .010); f.path(arc(1.5870, .0300, .094, .0385), .0062, .007); f.path([(0, 1.646, .126), (0, 1.634, .1325), (0, 1.625, .1375)], [.0060, .0052, .0036], .006)
for s in (1, -1):
    f.ell((s * .0440, 1.6165, .1000), (.0165, .0115, .0140), .012); f.path([(s * .046, 1.617, .098), (s * .060, 1.621, .076), (s * .0665, 1.626, .050), (s * .0665, 1.630, .034)], [.0072, .0046, .0036, .0040], .008); f.path([(s * .050, 1.652, .106), (s * .0535, 1.638, .1015), (s * .0510, 1.622, .1000)], [.0068, .0050, .0062], .006); f.path([(s * .0510, 1.622, .018), (s * .0520, 1.606, .020), (s * .0510, 1.594, .023)], [.0130, .0095, .0060], .010)
    f.ell((s * .0830, 1.646, .078), (.0215, .025, .025), .012, True); f.ell((s * .0285, 1.6365, .1230), (.0185, .0158, .034), .0045, True); f.ell((s * .0055, 1.6060, .137), (.0072, .0120, .024), .003, True)
f.ell((0, 1.6150, .139), (.0052, .0120, .022), .003, True); f.ell((0, 1.5700, .070), (.0215, .0200, .0420), .006, True); out['skull'] = f.mesh(13000)
# ---- jaw
f = Field((-.075, 1.510, .010), (.075, 1.640, .160), .0016); lo = spl([(-.0535, 1.556, .046), (-.0490, 1.547, .064), (-.0400, 1.541, .090), (-.0220, 1.5365, .1160), (0, 1.5350, .1250), (.0220, 1.5365, .1160), (.0400, 1.541, .090), (.0490, 1.547, .064), (.0535, 1.556, .046)], 44); hi = spl([(-.0520, 1.570, .058), (-.0440, 1.5620, .074), (-.0345, 1.5580, .094), (-.0190, 1.5560, .1150), (0, 1.5550, .1225), (.0190, 1.5560, .1150), (.0345, 1.5580, .094), (.0440, 1.5620, .074), (.0520, 1.570, .058)], 44)
f.cloud(np.concatenate([lo * (1 - v) + hi * v for v in np.linspace(0, 1, 7)]), np.concatenate([np.full(44, .0056 - .0008 * v) for v in np.linspace(0, 1, 7)]), .004); f.ell((0, 1.5330, .1265), (.0150, .0065, .0070), .006)
for s in (1, -1):
    P = [A([s * .0530, 1.556, .044]) * (1 - v) * (1 - u) + A([s * .0500, 1.560, .068]) * (1 - v) * u + A([s * .0560, 1.596, .036]) * v * (1 - u) + A([s * .0545, 1.594, .061]) * v * u for u in np.linspace(0, 1, 12) for v in np.linspace(0, 1, 16)]; f.cloud(P, .0042, .005); f.path([(s * .0560, 1.592, .038), (s * .0565, 1.606, .0365), (s * .0560, 1.6165, .0360)], [.0052, .0044, .0066], .005); f.path([(s * .0545, 1.590, .058), (s * .0550, 1.6040, .0600), (s * .0550, 1.6120, .0600)], [.0050, .0036, .0024], .005)
out['jaw'] = f.mesh(5600)
# ---- teeth
f = Field((-.045, 1.545, .065), (.045, 1.600, .150), .0010)
for up, y, h in ((1, 1.5775, .0076), (0, 1.5635, .0070)):
    for i in range(14):
        a = (i - 6.5) / 6.5; x = .0315 * np.sin(a * 1.42) if up else .0295 * np.sin(a * 1.42); z = (.094 if up else .093) + (.0405 if up else .0375) * np.cos(a * 1.42); w = (.0041 if up else .0036) + .0012 * abs(a) ** 1.5; f.ell((x, y, z), (w, h * (1.08 - .16 * abs(a)), .0036 + .0016 * abs(a)), .0006)
out['teeth'] = f.mesh(4500)
# ---- spine and sacrum
C = spl([(0, 1.600, .030), (0, 1.560, .020), (0, 1.520, .002), (0, 1.480, -.016), (0, 1.41, -.038), (0, 1.33, -.050), (0, 1.25, -.046), (0, 1.17, -.032), (0, 1.09, -.026), (0, 1.025, -.034), (0, .985, -.046)], 600); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; ats = []; y0 = 0
gaps = [.0160] * 7 + list(np.linspace(.0195, .0275, 12)) + list(np.linspace(.0300, .0345, 5)); tot = sum(gaps); k = L[-1] / tot; pos = np.cumsum([g * k for g in gaps]) - A(gaps) * k / 2; f = Field((-.050, .84, -.105), (.050, 1.62, .055), .0021); VT = []
for i, (p, g) in enumerate(zip(pos, gaps)):
    g *= k; c = A([np.interp(p, L, C[:, q]) for q in range(3)]); t = A([np.interp(p + .004, L, C[:, q]) - np.interp(p - .004, L, C[:, q]) for q in range(3)]); t /= np.linalg.norm(t); n = np.cross(t, [1, 0, 0]); n *= np.sign(-n[2]) ; VT.append((c, t, n)); r = np.interp(i, [0, 6, 18, 23], [.0105, .0125, .0165, .0215]); sl, P = f.box(c - .03, c + .03); q = P - c; h = q @ t; rr = np.sqrt((q[..., 0] / 1.18) ** 2 + (q @ n) ** 2) - (r * .92 + 9 * h * h); e = np.maximum(rr, np.abs(h) - g * .37); f.add(sl, e, .0012)
    sp = np.interp(i, [0, 6, 12, 18, 23], [.024, .034, .034, .034, .040]); dr = np.interp(i, [0, 6, 12, 18, 23], [.004, .010, .022, .014, .004]); f.path([c + n * r * .8, c + n * (sp * .62) + t * dr * .35, c + n * sp + t * dr], [.0050, .0036, .0044 if i < 18 else .0060], .003); w = np.interp(i, [0, 6, 12, 18, 23], [.021, .026, .029, .024, .036]); [f.path([c + n * r * .75, c + n * (r * .75 + .006) + A([s * w, 0, 0])], [.0050, .0036], .003) for s in (1, -1)]
sc = spl([(0, .980, -.050), (0, .945, -.062), (0, .905, -.073), (0, .872, -.071), (0, .852, -.060)], 24)
for i, c in enumerate(sc): u = i / 23; w = .040 * (1 - u) ** .8 + .005; f.ell(c, (w, .0095, .0125 * (1 - .55 * u)), .006)
for i in range(4):
    for s in (1, -1): f.ell((s * (.0165 - .0028 * i), .958 - .020 * i, -.050 - .006 * i), (.0040, .0036, .012), .002, True)
out['spine'] = f.mesh(15000)
# ---- ribs and breastbone, set just under this body's own skin
Tq = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); f = Field((-.150, 1.085, -.090), (.150, 1.500, .130), .0021); fr = lambda y: float(np.interp(y, [1.10, 1.16, 1.22, 1.28, 1.34, 1.40, 1.46], [.123, .127, .127, .122, .108, .091, .066]))
half = [.056, .080, .097, .108, .116, .121, .124, .125, .123, .118, .110, .096]; RIB = []
for i in range(12):
    c = VT[7 + i][0]; yb = c[1] + .004; zb = c[2] - .017; att = [1.402, 1.386, 1.362, 1.336, 1.312, 1.290, 1.274][i] if i < 7 else None; end = 176 if i < 7 else [150, 143, 135, 104, 80][i - 7]; low = [.028, .044, .060, .074, .086, .097, .106, .106, .098, .088, .062, .040][i]; pts = []
    for ph in np.linspace(9, end, 46):
        a = np.radians(ph); u = ph / 180; y = yb - low * (1 - np.cos(min(1, u / .80) * np.pi)) / 2
        if i < 7 and ph > 128: q = (ph - 128) / 48; q = q * q * (3 - 2 * q); y = y * (1 - q) + att * q
        zf = min(fr(min(y, 1.46)) - .019, .105); zc = (zb + zf) / 2 - .002; b = (zf - zb) / 2; ex = .86; x = half[i] * np.abs(np.sin(a)) ** ex; z = zc - b * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .92
        if i < 7: x = max(x, .013)
        x = max(x, .017) if ph < 40 else x; pts.append((x, y, z))
    pts = A(pts); RIB.append(pts); th = np.interp(np.linspace(0, 1, 46), [0, .06, .5, .78, 1], [.0052, .0044, .0047, .0050, .0044]); th = th * (.9 if i in (0, 10, 11) else 1)
    for s in (1, -1): f.path(pts * [s, 1, 1], th, .0015)
for i in (7, 8, 9):     # lower ribs hang from the one above by cartilage
    e = RIB[i][-1]; q = RIB[i - 1]; j = min(43, [40, 45, 45][i - 7]); m = q[j] if i == 7 else q[-1]
    for s in (1, -1): f.path(spl([e * [s, 1, 1], ((e + m) / 2 + [0, -.002, .003]) * [s, 1, 1], m * [s, 1, 1]], 8), .0044, .002)
zs = lambda y: fr(y) - .017
for y in np.linspace(1.408, 1.374, 8): f.ell((0, y, zs(y)), (.0245 - .010 * (1.408 - y) / .034, .0055, .0056), .003)
for y in np.linspace(1.368, 1.268, 16): f.ell((0, y, zs(y)), (.0130 + .0045 * np.sin((1.368 - y) / .1 * np.pi * .8), .0055, .0052), .003)
f.path([(0, 1.264, zs(1.264)), (0, 1.243, zs(1.243) - .003)], [.0062, .0034], .004); out['ribs'] = f.mesh(23000)
# ---- shoulders and arms (left side, then mirrored)
def tri(f, a, b, c, r, bow, n=46):
    a, b, c = A(a), A(b), A(c); u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); m = u + v <= 1; u, v = u[m], v[m]; w = 1 - u - v; P = a * w[:, None] + b * u[:, None] + c * v[:, None]; P[:, 2] += -bow * 27 * u * v * w; f.cloud(P, r)
f = Field((.010, 1.095, -.100), (.275, 1.480, .095), .0021); f.path(spl([(.021, 1.412, .066), (.055, 1.424, .068), (.095, 1.437, .054), (.135, 1.448, .026), (.166, 1.448, .004)], 16), np.interp(np.linspace(0, 1, 16), [0, .15, .5, 1], [.0085, .0062, .0056, .0070]), .003)
tri(f, (.070, 1.432, -.058), (.084, 1.292, -.074), (.150, 1.392, -.020), .0030, .006); f.path([(.070, 1.430, -.058), (.069, 1.360, -.070), (.084, 1.292, -.074)], .0044, .003); f.path([(.084, 1.292, -.074), (.120, 1.345, -.050), (.150, 1.388, -.020)], .0050, .003); f.path(spl([(.070, 1.405, -.070), (.110, 1.424, -.066), (.150, 1.446, -.042), (.176, 1.446, -.008)], 14), np.linspace(.0042, .0075, 14), .003); f.ell((.158, 1.394, -.012), (.009, .019, .015), .006); f.path([(.142, 1.418, -.012), (.146, 1.428, .010), (.158, 1.420, .024)], [.006, .006, .005], .004); out['shoulderL'] = f.mesh(6500)
f = Field((.150, 1.090, -.045), (.285, 1.435, .050), .0021); e, w = H['lowerarm01.L'], H['wrist.L']; f.ell((.180, 1.396, .004), (.0215, .0215, .0215), .004); f.ell((.197, 1.390, .010), (.012, .020, .014), .008); f.path(spl([(.194, 1.384, .004), (.204, 1.320, .003), (.220, 1.225, -.002), (.233, 1.150, -.006)], 14), np.interp(np.linspace(0, 1, 14), [0, .25, .6, .9, 1], [.0155, .0105, .0095, .0100, .0120]), .006); f.cap((.214, 1.140, -.003), (.253, 1.137, -.003), .0098, .0100, .008); out['armL'] = f.mesh(4200)
f = Field((.190, .870, -.040), (.270, 1.165, .115), .0019); f.path(spl([(.226, 1.143, -.018), (.227, 1.118, -.006), (.221, 1.010, .033), (.212, .905, .073)], 14), np.interp(np.linspace(0, 1, 14), [0, .12, .4, 1], [.0085, .0088, .0060, .0052]), .003); f.path(spl([(.244, 1.120, .006), (.243, 1.100, .014), (.243, 1.000, .052), (.231, .902, .088)], 14), np.interp(np.linspace(0, 1, 14), [0, .1, .4, .9, 1], [.0088, .0062, .0062, .0072, .0092]), .003); out['foreL'] = f.mesh(4200)
f = Field((.120, .715, .050), (.255, .905, .200), .0015)
for i, (dx, dy, dz) in enumerate([(-.007, 0, -.011), (.001, .001, -.002), (.004, -.001, .009), (-.006, -.013, -.011), (.000, -.013, -.003), (.002, -.013, .006), (.000, -.011, .015)]): f.ell(w + [dx, dy - .004, dz], (.0068, .0070, .0062), .0012)
for q in '12345':
    if q != '1': m = f'metacarpal{int(q) - 1}.L'; a, b = H[m] + (T[m] - H[m]) * .16, H[f'finger{q}-1.L']; f.path([a, a * .5 + b * .5, b], [.0056, .0038, .0058], .002)
    for j in '123':
        a, b = H[f'finger{q}-{j}.L'], T[f'finger{q}-{j}.L']; d = (b - a) * .08; s = 1.15 if q == '1' else 1.; f.path([a + d, (a + b) / 2, b - d], [.0050 * s, .0034 * s, .0040 * s] if j != '3' else [.0040 * s, .0029 * s, .0030 * s], .001)
out['handL'] = f.mesh(7500)
# ---- pelvis (whole)
f = Field((-.155, .835, -.090), (.155, 1.065, .090), .0022); cr = spl([(.034, .990, -.066), (.058, 1.022, -.058), (.092, 1.044, -.034), (.120, 1.044, .002), (.128, 1.018, .036), (.120, .992, .056)], 40); bt = spl([(.036, .952, -.056), (.055, .942, -.042), (.074, .938, -.022), (.086, .940, -.004), (.094, .946, .014), (.102, .958, .034)], 40)
for s in (1, -1):
    P, r = [], []
    for v in np.linspace(0, 1, 34): q = cr * (1 - v) + bt * v; q = q + A([.006, 0, -.004]) * np.sin(v * np.pi); P.append(q); r.append(np.full(40, .0040 + .0030 * (1 - min(1, v * 5)) + .0060 * max(0, v - .7) / .3))
    f.cloud(np.concatenate(P) * [s, 1, 1], np.concatenate(r)); f.ell((s * .098, .930, -.008), (.0315, .033, .0315), .008); f.path([(s * .092, .935, .012), (s * .058, .925, .044), (s * .018, .905, .060)], [.0125, .0085, .0095], .006); f.path([(s * .009, .905, .060), (s * .009, .884, .054)], [.0088, .0080], .006); f.path([(s * .012, .880, .053), (s * .040, .858, .020), (s * .062, .848, -.012)], [.0070, .0062, .0085], .006); f.path([(s * .092, .915, -.020), (s * .078, .872, -.028), (s * .064, .848, -.018)], [.0170, .0140, .0135], .008); f.ell((s * .108, .930, -.008), (.0265, .0262, .0262), .003, True)
out['pelvis'] = f.mesh(9000)
# ---- legs (left side, then mirrored)
f = Field((.065, .495, -.045), (.180, .960, .070), .0026); f.ell((.103, .930, -.008), (.0228, .0228, .0228), .003); f.cap((.108, .926, -.008), (.140, .900, -.010), .0125, .0140, .006); f.ell((.150, .912, -.014), (.0125, .020, .0165), .008); f.path(spl([(.144, .890, -.008), (.140, .780, .008), (.128, .650, .020), (.119, .548, .014)], 20), np.interp(np.linspace(0, 1, 20), [0, .15, .6, .9, 1], [.0175, .0138, .0125, .0155, .0200]), .006); [f.ell((x, .526, .010), (.0175, .0205, .0265), .008) for x in (.100, .138)]; f.cap((.119, .518, -.020), (.119, .508, .040), .006, .006, .004, True); out['thighL'] = f.mesh(5200)
f = Field((.085, .030, -.050), (.180, .560, .075), .0026); f.ell((.119, .531, .049), (.0185, .0195, .0085), .003); f.ell((.106, .486, .008), (.0205, .0120, .0225), .006); f.ell((.133, .486, .008), (.0205, .0120, .0225), .006); f.path(spl([(.120, .478, .012), (.121, .430, .018), (.126, .260, .013), (.133, .095, .006)], 20), np.interp(np.linspace(0, 1, 20), [0, .15, .6, .9, 1], [.0200, .0135, .0110, .0115, .0165]), .006); f.ell((.117, .070, .008), (.0072, .014, .0100), .005); f.path(spl([(.150, .470, -.006), (.154, .300, -.006), (.156, .070, -.002)], 14), np.interp(np.linspace(0, 1, 14), [0, .1, .85, 1], [.0085, .0055, .0055, .0085]), .003); out['shinL'] = f.mesh(5200)
f = Field((.075, .000, -.065), (.205, .092, .200), .0021); f.ell((.138, .060, .012), (.0180, .0125, .0250), .003); f.ell((.140, .032, -.026), (.0155, .0185, .0290), .004); f.ell((.128, .050, .044), (.0140, .0110, .0120), .002); f.ell((.152, .046, .040), (.0120, .0105, .0140), .002)
for i in range(5):
    q = str(i + 1); b = H[f'toe{q}-1.L']; a = A([.116 + .0115 * i, .046 - .002 * i, .062 - .004 * i]); f.path([a, (a + b) / 2 + [0, .004, 0], b], [.0072 if i == 0 else .0055, .0058 if i == 0 else .0038, .0076 if i == 0 else .0052], .002)
    for j in ('1', '2') if i == 0 else ('1', '2', '3'): a, b = H[f'toe{q}-{j}.L'], T[f'toe{q}-{j}.L']; d = (b - a) * .10; f.path([a + d, b - d], [.0060, .0048] if i == 0 else [.0042, .0034], .001)
out['footL'] = f.mesh(5200)
# ---- heart, tilted to the left side, with its great vessels
f = Field((-.055, 1.225, -.025), (.085, 1.415, .105), .0019); f.ell((.028, 1.292, .046), (.031, .047, .031), 0, rx=.25); f.ell((.044, 1.268, .052), (.021, .032, .022), .014); f.ell((.004, 1.296, .058), (.026, .036, .024), .012); f.ell((-.014, 1.326, .044), (.021, .024, .022), .010); f.ell((.036, 1.330, .024), (.024, .020, .021), .010); f.path([(.030, 1.322, .064), (.034, 1.334, .058), (.040, 1.338, .046)], .0085, .008)
f.path(spl([(.008, 1.322, .046), (.000, 1.360, .046), (.004, 1.388, .028), (.014, 1.386, .000), (.013, 1.350, -.018)], 22), .0098, .006); f.path(spl([(.016, 1.318, .062), (.020, 1.350, .050), (.030, 1.366, .026), (.052, 1.364, .012)], 14), .0085, .005); f.path(spl([(-.018, 1.336, .040), (-.021, 1.370, .034), (-.020, 1.405, .026)], 10), .0072, .005); f.path([(-.018, 1.312, .034), (-.016, 1.262, .022)], .0078, .006)
out['heart'] = f.mesh(9000)
for n in list(out):
    if n.endswith('L'): v, t = out[n]; out[n[:-1] + 'R'] = (v * [-1, 1, 1], t[:, ::-1])
V, I, info, o = [], [], {}, 0
for n, (v, t) in out.items(): V.append(v); I.append(t + o); info[n] = [sum(len(x) for x in I[:-1]) * 3, len(t) * 3]; o += len(v)
np.savez('skeleton.npz', V=np.concatenate(V).astype('f4'), I=np.concatenate(I).astype('i4'), info=json.dumps(info), VT=A([[*a, *b, *c] for a, b, c in VT])); print({n: len(t) for n, (v, t) in out.items()}, 'verts', o, 'tris', sum(len(x) for x in I))
