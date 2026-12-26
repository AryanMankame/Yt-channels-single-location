# Heart + a branching artery tree grown inside the body (space colonisation), as radius/age-tagged segments. Our own work.
import sys; sys.path.insert(0, sys.argv[1]); sys.path.insert(0, '.')
import numpy as np, json
from scipy.spatial import cKDTree
from norm import load
from make_skeleton_lib import spl
Y, F, H, T = load('.'); B = Y[:13380]; A = np.array; R = np.random.default_rng(7)
Tq = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); a, b, c = B[Tq[:, 0]], B[Tq[:, 1]], B[Tq[:, 2]]; fn = np.cross(b - a, c - a); ar = np.linalg.norm(fn, axis=1); fn /= ar[:, None] + 1e-12
def surf(n): i = R.choice(len(Tq), n, p=ar / ar.sum()); u, v = R.random((2, n)); m = u + v > 1; u[m], v[m] = 1 - u[m], 1 - v[m]; return a[i] + (b - a)[i] * u[:, None] + (c - a)[i] * v[:, None], fn[i]
SP, SN = surf(260000); KD = cKDTree(SP); cen = B.mean(0)
if ((SP[SP[:, 1] > 1.0] - A([0, 1.2, .02])) * SN[SP[:, 1] > 1.0]).sum(1).mean() < 0: SN = -SN
def depth(P): d, i = KD.query(P, k=4, workers=-1); s = np.einsum('ijk,ijk->ij', P[:, None] - SP[i], SN[i]).mean(1); return np.where(s < 0, d[:, 0], -d[:, 0])   # + inside
lo, hi = B.min(0), B.max(0); cand = R.uniform(lo, hi, (900000, 3)); dp = depth(cand); IN = cand[dp > .004]; DI = dp[dp > .004]; print('inside share', len(IN) / len(cand), 'litres', len(IN) / len(cand) * np.prod(hi - lo) * 1000)
L = lambda p: [p, [[-x, y, z] for x, y, z in p]]; hp = A([.016, 1.306, .046]); w, e = H['wrist.L'], H['lowerarm01.L']
trunk = [([(.006, 1.335, .040), (.000, 1.366, .044), (.004, 1.388, .026), (.012, 1.386, -.002), (.012, 1.350, -.022), (.008, 1.26, -.022), (.005, 1.16, -.008), (.002, 1.07, -.002), (0, 1.000, -.012)], 60)]
for s in (1, -1):
    m = lambda p: [(s * x if i else x, y, z) for i, (x, y, z) in enumerate(p)]
    trunk += [(m([(.002, 1.386, .030), (.018, 1.412, .024), (.027, 1.455, .022), (.031, 1.500, .030), (.036, 1.545, .044), (.040, 1.590, .052), (.046, 1.640, .062), (.050, 1.690, .070)]), 44), (m([(.004, 1.388, .024), (.040, 1.416, .022), (.090, 1.420, .012), (.150, 1.404, .006), (.186, 1.350, .008), (.205, 1.250, .010), (.226, 1.150, .012), (.232, 1.060, .040), (.224, .960, .072), (.216, .895, .098), (.206, .835, .128)]), 80), (m([(0, 1.000, -.012), (.030, .965, -.006), (.060, .930, .022), (.088, .880, .036), (.100, .760, .034), (.104, .640, .022), (.112, .520, -.004), (.124, .420, -.002), (.130, .250, .000), (.128, .110, .010), (.128, .055, .040), (.128, .040, .110)]), 110)]
N, PA, idx = [hp], [-1], {}
def near(p): d = np.linalg.norm(A(N) - p, axis=1); return int(d.argmin())
for s in (1, -1):   # more real branches: chest wall, belly wall, kidneys, face, shoulder blade, calf
    m = lambda p: [(s * x if i else x, y, z) for i, (x, y, z) in enumerate(p)]
    trunk += [([(s * .060, 1.418, .018), (s * .030, 1.390, .070), (s * .034, 1.320, .098), (s * .038, 1.240, .108), (s * .042, 1.150, .106), (s * .048, 1.060, .104)], 44), ([(s * .160, 1.396, .008), (s * .148, 1.340, .030), (s * .138, 1.270, .040), (s * .124, 1.190, .044), (s * .118, 1.110, .044)], 36), ([(s * .003, 1.150, -.008), (s * .030, 1.138, -.020), (s * .062, 1.140, -.034)], 10), ([(s * .034, 1.530, .040), (s * .046, 1.548, .070), (s * .044, 1.590, .108), (s * .026, 1.628, .124)], 18), ([(s * .110, 1.418, .010), (s * .100, 1.400, -.040), (s * .088, 1.340, -.066), (s * .080, 1.260, -.066)], 24), ([(s * .108, .560, .006), (s * .118, .440, -.034), (s * .126, .300, -.034), (s * .130, .150, -.022)], 46), ([(s * .094, .840, .036), (s * .130, .760, .050), (s * .140, .660, .052)], 24)]
for i, (p, n) in enumerate(trunk):
    q = spl(p, n); par = near(q[0]) if i else 0
    for v in q[0 if i == 0 else 1:]: N.append(v); PA.append(par); par = len(N) - 1
NT = len(N); at = IN[R.choice(len(IN), 6400, p=(DI ** -.35) / (DI ** -.35).sum())]; at = at[~((np.abs(at[:, 0]) < .04) & (at[:, 1] < 1.0) & (at[:, 1] > .82) & (at[:, 2] > .05))]; step, kill = .0072, .0105
for it in range(400):
    P = A(N); d, i = cKDTree(P).query(at); at = at[d > kill]
    if len(at) < 60: break
    d, i = cKDTree(P).query(at, distance_upper_bound=.055 if it < 60 else .12); ok = np.isfinite(d); g = np.zeros_like(P); u = at[ok] - P[i[ok]]; np.add.at(g, i[ok], u / np.linalg.norm(u, axis=1)[:, None]); s = np.unique(i[ok]); new = 0; ex = cKDTree(P)
    for j in s:
        v = g[j]; l = np.linalg.norm(v)
        if l < 1e-6: continue
        q = P[j] + v / l * step + R.normal(0, .0016, 3)
        if depth(q[None])[0] < .0025: continue
        if ex.query(q)[0] < step * .55: continue
        N.append(q); PA.append(int(j)); new += 1
    if new == 0: break
P = A(N); PA = A(PA); n = len(P); print('nodes', n, 'trunk', NT, 'left', len(at), 'it', it)
leaf = np.ones(n); ch = np.zeros(n, int); np.add.at(ch, PA[1:], 1); leaf[ch > 0] = 0; fl = leaf.copy()
for j in range(n - 1, 0, -1): fl[PA[j]] += fl[j]
r = .00042 * fl ** .36; r = np.minimum(r, .0085); r[1:NT] = np.maximum(r[1:NT], np.interp(np.arange(1, NT), [1, 60, 61, NT], [.0085, .0062, .0034, .0022]))
D = np.zeros(n)
for j in range(1, n): D[j] = D[PA[j]] + np.linalg.norm(P[j] - P[PA[j]])
Q = P.copy()
for _ in range(2):          # soften the kinks away from the trunk
    M = Q.copy()
    for j in range(NT, n):
        if ch[j]: M[j] = Q[j] * .6 + Q[PA[j]] * .4
    Q = M
print('reach', D.max(), 'thickest', r.max(), 'thinnest', r.min()); np.savez('vessels.npz', P=Q.astype('f4'), PA=PA.astype('i4'), r=r.astype('f4'), D=D.astype('f4'), NT=NT)
k = R.choice(len(IN), 26000, replace=False); s, sn = surf(14000); np.savez('points.npz', inside=IN[k].astype('f4'), depth=DI[k].astype('f4'), surf=s.astype('f4'))
