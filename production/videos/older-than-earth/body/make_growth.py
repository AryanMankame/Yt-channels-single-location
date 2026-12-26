# The same mannequin at three ages (same points, same order), so it can grow on screen. usage: make_growth.py LIB <mpfb2 folder> <lid angle for the baby>
import sys; LIB, R = sys.argv[1], sys.argv[2]; sys.path.insert(0, LIB)
import numpy as np, gzip, json, itertools
V, F = [], []; grp = None
for l in open(R + '/3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): grp = l.split()[1]
    elif l.startswith('f ') and grp == 'body': F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
V = np.array(V); F = np.array(F); N = 13380; deg = np.pi / 180
def tgt(p):
    D = np.zeros_like(V)
    for l in gzip.open(f'{R}/targets/macrodetails/{p}.target.gz', 'rt'):
        if l.strip() and l[0] != '#': a = l.split(); D[int(a[0])] += [float(x) for x in a[1:4]]
    return D
rig = json.load(open(R + '/rigs/standard/rig.default.json')); vg = json.load(open(R + '/mesh_metadata/basemesh_vertex_groups.json')); wt = json.load(open(R + '/rigs/standard/weights.default.json')); wt = wt.get('weights', wt)
idx = lambda n: np.concatenate([np.arange(a, b + 1) for a, b in vg[n]])
order, seen = [], set()
def walk(b):
    if b in seen: return
    p = rig[b].get('parent')
    if p: walk(p)
    seen.add(b); order.append(b)
for b in rig: walk(b)
def rot(axis, a):
    axis = np.array(axis, float); axis /= np.linalg.norm(axis); x, y, z = axis; c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])
E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); E = np.unique(np.sort(E, 1), axis=0); dg = np.bincount(E.ravel(), minlength=N).astype(float)
def lap(Z): A = np.zeros_like(Z); np.add.at(A, E[:, 0], Z[E[:, 1]]); np.add.at(A, E[:, 1], Z[E[:, 0]]); return A / dg[:, None] - Z
ss = lambda a, b, v: (lambda u: u * u * (3 - 2 * u))(np.clip((v - a) / (b - a), 0, 1))
def make(age, lid):
    X = V.copy(); MU = {'averagemuscle': 1.0}; WE = {'averageweight': 1.0}
    for g in ('male', 'female'):
        for r in ('african', 'asian', 'caucasian'): X += .5 / 3 * tgt(f'{r}-{g}-{age}')
        X += .5 * tgt(f'universal-{g}-{age}-averagemuscle-averageweight')
    def pt(d):
        if d['strategy'] == 'CUBE': return X[idx(d['cube_name'])].mean(0)
        if d['strategy'] == 'MEAN': return X[d['vertex_indices']].mean(0)
        return X[d['vertex_index']] if 'vertex_index' in d else np.array(d['default_position'])[[0, 2, 1]] * [1, 1, -1]
    head = {b: pt(d['head']) for b, d in rig.items()}; tail = {b: pt(d['tail']) for b, d in rig.items()}; P = {}
    for s in 'LR':
        sg = np.sign(head[f'upperarm01.{s}'][0]); P[f'shoulder01.{s}'] = rot([0, 0, 1], -sg * 2 * deg); P[f'upperarm01.{s}'] = rot([1, 0, 0], 3 * deg) @ rot([0, 0, 1], -sg * 31 * deg); P[f'lowerarm01.{s}'] = rot([1, 0, 0], 27 * deg) @ rot([0, 0, 1], -sg * 4 * deg)
        P[f'upperleg01.{s}'] = rot([0, 0, 1], -sg * 4.2 * deg); P[f'lowerleg01.{s}'] = rot([0, 0, 1], sg * 1.2 * deg); P[f'foot.{s}'] = rot([0, 0, 1], sg * 3.0 * deg)
        for f in '2345':
            for k2, q in (('1', 9), ('2', 14), ('3', 10)): P[f'finger{f}-{k2}.{s}'] = rot([0, 0, 1], -sg * q * deg)
        P[f'orbicularis03.{s}'] = rot([1, 0, 0], lid * deg); P[f'orbicularis04.{s}'] = rot([1, 0, 0], -9 * deg)
    M = {}
    for b in order:
        L = np.eye(4); L[:3, :3] = P.get(b, np.eye(3)); h = head[b]; A = np.eye(4); A[:3, 3] = h; B = np.eye(4); B[:3, 3] = -h; loc = A @ L @ B; p = rig[b].get('parent'); M[b] = M[p] @ loc if p else loc
    W = np.zeros(len(X)); Y = np.zeros_like(X)
    for b, l in wt.items():
        if b not in M or not l: continue
        i = np.array([int(q[0]) for q in l]); w = np.array([q[1] for q in l]); Y[i] += w[:, None] * (np.c_[X[i], np.ones(len(i))] @ M[b].T)[:, :3]; W[i] += w
    ok = W > 1e-6; Y[ok] /= W[ok, None]; Y[~ok] = X[~ok]; B = Y[:N].copy(); y = B[:, 1]; at = lambda b: (M[b] @ np.r_[head[b], 1])[:3]; neck, hip, knee = at('neck02')[1], at('upperleg01.L')[1], at('lowerleg01.L')[1]; r = np.ptp(y) / 17.
    mask = ss(knee, knee + 1.5 * r, y) * (1 - ss(neck - .5 * r, neck + .3 * r, y)); hand = np.isin(np.arange(N), [int(q[0]) for b in wt if b.startswith(('wrist', 'finger', 'metacarpal')) and '.' in b for q in wt[b]]); mask *= 1 - hand
    for it in range(70): B += (.62 * mask)[:, None] * lap(B); B -= (.63 * mask)[:, None] * lap(B)
    for it in range(40): ch = np.exp(-((y - (neck - 2.55 * r)) / (.95 * r)) ** 2) * (B[:, 2] > 0) + np.exp(-((y - (hip - .55 * r)) / (.75 * r)) ** 2) * (np.abs(B[:, 0]) < 1.1 * r); B += (np.clip(.85 * ch, 0, .85) * mask)[:, None] * lap(B)
    for it in range(3): B += .18 * (1 - ss(neck - .3 * r, neck + .4 * r, y))[:, None] * lap(B)
    print(age, 'height', round(float(np.ptp(y)), 2), 'neck', round(float(neck), 2)); return B, {b: at(b) for b in ('neck01', 'neck02', 'head', 'spine01', 'upperleg01.L')}
O = {}
for age, lid in (('child', 30), ('baby', float(sys.argv[3]))):
    B, J = make(age, lid); O[age] = B; O[age + '_J'] = np.array([J[k] for k in ('neck01', 'neck02', 'head', 'spine01', 'upperleg01.L')])
np.savez('ages.npz', F=F, **O)
