# Packs the mannequin, skeleton, vessels and points into src/human.js (int16 in base64)
import sys; sys.path.insert(0, sys.argv[1]); sys.path.insert(0, '.')
import numpy as np, json, base64
import fast_simplification as fs
from norm import load
Y, F, H, T = load('.'); V = Y[:13380].copy(); A = np.array
c = V[F].mean(1); inside = (np.abs(c[:, 0]) < .033) & (c[:, 1] > 1.530) & (c[:, 1] < 1.6165) & (c[:, 2] > .034) & (c[:, 2] < .1275)   # (hidden by the depth pass, so nothing is removed)
def catmull(V, F):
    n = len(V); fp = V[F].mean(1); e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1); u, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); m = len(F); fs_ = np.tile(np.arange(m), 4); es = np.zeros((len(u), 3)); np.add.at(es, inv, fp[fs_]); mid = V[u].mean(1); ep = np.where((cnt == 2)[:, None], (V[u].sum(1) + es) / 4, mid)
    q = np.zeros((n, 3)); qn = np.zeros(n); np.add.at(q, F.ravel(), np.repeat(fp, 4, 0)); np.add.at(qn, F.ravel(), 1); r = np.zeros((n, 3)); rn = np.zeros(n); np.add.at(r, u.ravel(), np.repeat(mid, 2, 0)); np.add.at(rn, u.ravel(), 1); ok = qn > 0; N = V.copy(); k = rn[ok][:, None]; N[ok] = (q[ok] / qn[ok][:, None] + 2 * r[ok] / k + (k - 3) * V[ok]) / k
    b = u[cnt == 1]; bv = np.unique(b); s = np.zeros((n, 3)); sn = np.zeros(n); np.add.at(s, b.ravel(), V[b[:, ::-1].ravel()]); np.add.at(sn, b.ravel(), 1); N[bv] = V[bv] * .75 + s[bv] / sn[bv][:, None] * .25
    E = inv.reshape(4, m).T + n; Fi = np.arange(m) + n + len(u); Q = np.concatenate([np.c_[F[:, i], E[:, i], Fi, E[:, i - 1]] for i in range(4)]); return np.concatenate([N, ep, fp]), Q
V2, Q = catmull(V, F); t = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); use = np.unique(t); mp = np.full(len(V2), -1); mp[use] = np.arange(len(use)); V2, t = V2[use], mp[t]
v, f = fs.simplify(V2.astype('f4'), t.astype('i4'), target_reduction=1 - 62000 / len(t), agg=2); print('body', len(V2), len(t), '->', len(v), len(f))
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def quant(v): lo, hi = v.min(0), v.max(0); s = float((hi - lo).max() / 65535); return dict(lo=[round(float(x), 6) for x in lo], s=s, v=b64(np.round((v - lo) / s).astype('<u2')))
def mesh(v, f): assert len(v) < 65536; return {**quant(v), 'i': b64(f.astype('<u2'))}
k = np.load('skeleton.npz'); info = json.loads(str(k['info'])); bones = {}
for n, (s, c_) in info.items():
    if n.endswith('R'): continue
    g = k['I'][s // 3:(s + c_) // 3]; u = np.unique(g); mp = np.zeros(g.max() + 1, 'i4'); mp[u] = np.arange(len(u)); bones[n] = mesh(k['V'][u], mp[g])
w = np.load('vessels.npz'); p = np.load('points.npz'); ves = {**quant(w['P']), 'p': b64(np.maximum(w['PA'], 0).astype('<u2')), 'r': b64(np.round(w['r'] * 1e6).astype('<u2')), 'd': b64(np.round(w['D'] * 3e4).astype('<u2')), 'nt': int(w['NT'])}
pts = {'in': quant(p['inside']), 'skin': quant(p['surf'])}; J = {n: [round(float(x), 4) for x in H[n]] for n in ['head', 'neck01', 'spine01', 'upperarm01.L', 'lowerarm01.L', 'wrist.L', 'upperleg01.L', 'lowerleg01.L', 'foot.L']}
s = '// Made by body/pack.py. Mannequin shape: MakeHuman / MPFB2 base mesh (CC0). Skeleton, vessels and points: our own.\nconst HUMAN_DATA = ' + json.dumps({'body': mesh(v, f), 'bones': bones, 'vessels': ves, 'pts': pts, 'joints': J}, separators=(',', ':')) + ';\n'; open(sys.argv[2], 'w').write(s); print(round(len(s) / 1e6, 2), 'MB')
