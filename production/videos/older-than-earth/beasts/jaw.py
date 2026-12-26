# Closes the T. rex's jaw a little, shortens its arms, marks its teeth so they stay sharp, and finds the eye sockets. usage: jaw.py in.json out.json [degrees]
import json, sys, numpy as np
d = json.load(open(sys.argv[1])); r = np.array(d['rest']); F = np.array(d['F']); G = np.array(d['G']); a = np.deg2rad(float(sys.argv[3]) if len(sys.argv) > 3 else 5.5); n = len(r)
# every tooth is a small patch of the pale material
T = F[(G == 0)]; p = list(range(n))
def f(i):
    while p[i] != i: p[i] = p[p[i]]; i = p[i]
    return i
for x, y, z in T: p[f(x)] = f(y); p[f(y)] = f(z)
tv = np.unique(T); other = np.unique(F[G != 0]); line = lambda z: np.interp(z, [9, 10.4, 10.7, 12, 13.5, 14.5], [12.02, 12.05, 12.2, 11.62, 11.45, 11.6]); low = np.zeros(n); sharp = np.zeros(n, int)
for l in {f(i) for i in tv}:
    q = np.array([i for i in tv if f(i) == l]); base = np.array([i for i in q if i in other]); low[q] = float(r[base, 1].mean() < line(r[base, 2]).mean()); sharp[q] = 1
rest = np.setdiff1d(np.arange(n), tv); low[rest] = (r[rest, 1] < line(r[rest, 2])) & (r[rest, 2] > 9)
w = low * np.clip((r[:, 2] - 9.1) / 1.2, 0, 1); yh, zh = 12.0, 9.5; R = r.copy(); y, z = r[:, 1] - yh, r[:, 2] - zh; R[:, 1] += w * (y * np.cos(a) + z * np.sin(a) - y); R[:, 2] += w * (z * np.cos(a) - y * np.sin(a) - z); mid = r[(r[:, 2] > 10), 0].mean(); base_ = np.zeros(n); base_[np.intersect1d(tv, other)] = 1; tip = np.zeros(n); tip[tv] = 1; tip -= base_; R[:, 1] += (1 - low) * (base_ * -.26 + tip * -.02) + low * (base_ * .20 + tip * -.10); R[:, 0] += w * (r[:, 0] - mid) * -.12 + (1 - low) * tip * np.sign(r[:, 0] - mid) * .03
skull = np.where((r[:, 2] > 10) & (r[:, 1] > 12.6))[0]; mv = np.where(np.abs(R - r).sum(1) > 1e-6)[0]
def rigid(A, B):
    ca, cb = A.mean(0), B.mean(0); U, s, Vt = np.linalg.svd((A - ca).T @ (B - cb)); D = np.diag([1, 1, np.sign(np.linalg.det(Vt.T @ U.T))]); Q = Vt.T @ D @ U.T; return Q, cb - Q @ ca, np.abs((A @ Q.T + cb - Q @ ca) - B).max()
worst = 0; arm = np.array(d['arm'])
def arms(q, k=.66):
    for sg in (1, -1):
        w = np.clip(arm * sg, 0, 1); i = np.where(w > .3)[0]; top = i[np.argsort(-r[i, 1])[:6]]; s = q[top].mean(0); q[:n] += (w[:, None] ** 1.5) * (s - q[:n]) * (1 - k)
    return q
# a dark filling between the jaws, so the sky does not shine through the mouth
nu, nv = 16, 10; tz, ty, tx = 11.25, 11.86, mid; sph = [[0, 1, 0]] + [[np.sin(np.pi * j / nv) * np.cos(2 * np.pi * i / nu), np.cos(np.pi * j / nv), np.sin(np.pi * j / nv) * np.sin(2 * np.pi * i / nu)] for j in range(1, nv) for i in range(nu)] + [[0, -1, 0]]; sph = np.array(sph); Z = sph[:, 2]; M = np.c_[tx + sph[:, 0] * (1.02 - .30 * (Z * .5 + .5)), ty + sph[:, 1] * .58 - .16 * Z, tz + Z * 2.35]; I = lambda j, i: 1 + (j - 1) * nu + i % nu; TF = [[0, I(1, i + 1), I(1, i)] for i in range(nu)] + [q for j in range(1, nv - 1) for i in range(nu) for q in ([I(j, i), I(j, i + 1), I(j + 1, i)], [I(j, i + 1), I(j + 1, i + 1), I(j + 1, i)])] + [[len(M) - 1, I(nv - 1, i), I(nv - 1, i + 1)] for i in range(nu)]
for c in d['clips'].values():
    for k, q in enumerate(c['poses']): q = np.array(q); Q, t, e = rigid(r[skull], q[skull]); worst = max(worst, e); q[mv] += (R[mv] - r[mv]) @ Q.T; c['poses'][k] = np.r_[arms(q), M @ Q.T + t].tolist()
d['rest'] = np.r_[arms(R), M].tolist(); d['sharp'] = sharp.tolist() + [0] * len(M); d['F'] = d['F'] + (np.array(TF) + n).tolist(); d['G'] = d['G'] + [4] * len(TF); s = np.where((r[:, 2] > 10.6) & (r[:, 2] < 12) & (r[:, 1] > 13.1) & (r[:, 1] < 14.0))[0]; print('teeth points', sharp.sum(), 'jaw points', len(mv), 'skull stays rigid within', round(float(worst), 4), 'middle x', round(float(mid), 3)); [print(i, r[i].round(2)) for i in s]
json.dump(d, open(sys.argv[2], 'w'))
