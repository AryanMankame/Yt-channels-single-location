# The sleeping newborn's head (only the head: the rest is wrapped in a blanket). usage: make_baby.py LIB ages.npz out.js
import sys; sys.path.insert(0, sys.argv[1]); sys.path.insert(1, '.')
import numpy as np, base64, json
d = np.load(sys.argv[2]); F, B, J = d['F'], d['baby'].copy(), d['baby_J']; N = len(B); neck = J[1]
E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); E = np.unique(np.sort(E, 1), axis=0); dg = np.bincount(E.ravel(), minlength=N).astype(float)
def lap(Z): A = np.zeros_like(Z); np.add.at(A, E[:, 0], Z[E[:, 1]]); np.add.at(A, E[:, 1], Z[E[:, 0]]); return A / dg[:, None] - Z
def catmull(V, F):
    n = len(V); fp = V[F].mean(1); e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1); u, inv, c = np.unique(e, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); m = len(F); G = np.tile(np.arange(m), 4); es = np.zeros((len(u), 3)); np.add.at(es, inv, fp[G]); mid = V[u].mean(1); ep = np.where((c == 2)[:, None], (mid * 2 + es) / 4, mid)
    q = np.zeros((n, 3)); qn = np.zeros(n); np.add.at(q, F.ravel(), np.repeat(fp, 4, 0)); np.add.at(qn, F.ravel(), 1); r = np.zeros((n, 3)); rn = np.zeros(n); np.add.at(r, u.ravel(), np.repeat(mid, 2, 0)); np.add.at(rn, u.ravel(), 1); ok = qn > 0; X = V.copy(); k = rn[ok][:, None]; X[ok] = (q[ok] / qn[ok][:, None] + 2 * r[ok] / k + (k - 3) * V[ok]) / k
    b = u[c != 2]; bv = np.unique(b); s = np.zeros((n, 3)); sn = np.zeros(n); np.add.at(s, b.ravel(), V[b[:, ::-1].ravel()]); np.add.at(sn, b.ravel(), 1); X[bv] = V[bv] * .75 + s[bv] / sn[bv][:, None] * .25
    A = inv.reshape(4, m).T + n; Fi = np.arange(m) + n + len(u); return np.concatenate([X, ep, fp]), np.concatenate([np.c_[F[:, i], A[:, i], Fi, A[:, i - 1]] for i in range(4)])
# rounder, calmer cheeks and jaw; the lids and lips keep their lines
h = B[:, 1].max(); s = h - neck[1]; y = (B[:, 1] - neck[1]) / s; z = B[:, 2]; face = (y < .62) & (y > .0); lid = np.exp(-((y - .50) / .05) ** 2) * (z > np.quantile(z[y > .3], .8)); lip = np.exp(-((y - .235) / .045) ** 2) * (np.abs(B[:, 0]) < .3 * s) * (z > np.quantile(z[y > .1], .8))
m = np.clip(.75 * face * (1 - np.clip(lid * 1.2, 0, 1)) * (1 - np.clip(lip * 1.2, 0, 1)) + .15, 0, .8)[:, None]
for _ in range(10): B += .62 * m * lap(B); B -= .60 * m * lap(B)
c = B[F].mean(1); keep = c[:, 1] > neck[1] - .10 * s; f = F[keep]; u = np.unique(f); mp = np.full(N, -1); mp[u] = np.arange(len(u)); V, Q = catmull(B[u], mp[f])
o = np.array([0, neck[1] + .46 * s, V[:, 2].mean()]); V = (V - o) / s; t = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); print('head', len(V), 'verts', len(t), 'tris', 'size', np.ptp(V, axis=0).round(3), V.min(0).round(3))
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); lo, sc = V.min(0), float(np.ptp(V, axis=0).max() / 65535)
open(sys.argv[3], 'w').write('// Made by body/make_baby.py from the MakeHuman / MPFB2 base mesh (CC0). Head height 1, centre at 0, face towards +z.\nconst BABY_DATA = ' + json.dumps(dict(lo=[round(float(x), 6) for x in lo], s=sc, v=b64(np.round((V - lo) / sc).astype('<u2')), i=b64(t.astype('<u2'))), separators=(',', ':')) + ';\n')
np.savez('babyhead.npz', V=V, F=t)
