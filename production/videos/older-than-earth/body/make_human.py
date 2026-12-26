# Neutral mannequin from the CC0 MakeHuman/MPFB2 base mesh: blends the young adult shapes, lowers the arms, smooths, writes npz
import numpy as np, gzip, json, sys, itertools
R = sys.argv[1]; OUT = sys.argv[2]
V, F = [], []; grp = None
for l in open(R + '/3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): grp = l.split()[1]
    elif l.startswith('f ') and grp == 'body': F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
V = np.array(V); print('verts', V.shape, 'body faces', len(F), {len(f) for f in F})
def tgt(p):
    D = np.zeros_like(V)
    for l in gzip.open(f'{R}/targets/macrodetails/{p}.target.gz', 'rt'):
        if l.strip() and l[0] != '#': a = l.split(); D[int(a[0])] += [float(x) for x in a[1:4]]
    return D
G = {'male': .72, 'female': .28}; MU = {'averagemuscle': .75, 'maxmuscle': .25}; WE = {'averageweight': .85, 'minweight': .15}
X = V.copy()
for g, wg in G.items():
    for r in ('african', 'asian', 'caucasian'): X += wg / 3 * tgt(f'{r}-{g}-young')
    for (m, wm), (w, ww) in itertools.product(MU.items(), WE.items()):
        X += wg * wm * ww * tgt(f'universal-{g}-young-{m}-{w}')
        try: X += .7 * wg * wm * ww * tgt(f'proportions/{g}-young-{m}-{w}-idealproportions')
        except FileNotFoundError as e: print('no', e)
# bones: heads and tails from the joint cubes / mean vertices
rig = json.load(open(R + '/rigs/standard/rig.default.json')); vg = json.load(open(R + '/mesh_metadata/basemesh_vertex_groups.json')); wt = json.load(open(R + '/rigs/standard/weights.default.json')); wt = wt.get('weights', wt)
idx = lambda n: np.concatenate([np.arange(a, b + 1) for a, b in vg[n]])
def pt(d):
    if d['strategy'] == 'CUBE': return X[idx(d['cube_name'])].mean(0)
    if d['strategy'] == 'MEAN': return X[d['vertex_indices']].mean(0)
    return X[d['vertex_index']] if 'vertex_index' in d else np.array(d['default_position'])[[0, 2, 1]] * [1, 1, -1]
head = {b: pt(d['head']) for b, d in rig.items()}; tail = {b: pt(d['tail']) for b, d in rig.items()}
order, seen = [], set()
def walk(b):
    if b in seen: return
    p = rig[b].get('parent');
    if p: walk(p)
    seen.add(b); order.append(b)
for b in rig: walk(b)
def rot(axis, a):
    axis = np.array(axis, float); axis /= np.linalg.norm(axis); x, y, z = axis; c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])
def pose(P):
    M = {}
    for b in order:
        L = np.eye(4); L[:3, :3] = P.get(b, np.eye(3)); h = head[b]; A = np.eye(4); A[:3, 3] = h; B = np.eye(4); B[:3, 3] = -h; loc = A @ L @ B
        p = rig[b].get('parent'); M[b] = M[p] @ loc if p else loc
    W = np.zeros(len(X)); Y = np.zeros_like(X)
    for b, l in wt.items():
        if b not in M or not l: continue
        i = np.array([int(q[0]) for q in l]); w = np.array([q[1] for q in l]); h = np.c_[X[i], np.ones(len(i))]; Y[i] += w[:, None] * (h @ M[b].T)[:, :3]; W[i] += w
    ok = W > 1e-6; Y[ok] /= W[ok, None]; Y[~ok] = X[~ok]; return Y, M
d = tail['upperarm02.L'] - head['upperarm01.L']; print('arm dir', d / np.linalg.norm(d), 'height', np.ptp(X[:13380], axis=0))
deg = np.pi / 180
def armpose(down, fwd=-3, elbow=-27, sh=2):
    P = {}
    for s, k in (('L', 1), ('R', -1)):
        sg = np.sign(head[f'upperarm01.{s}'][0])
        P[f'shoulder01.{s}'] = rot([0, 0, 1], -sg * sh * deg); P[f'upperarm01.{s}'] = rot([1, 0, 0], -fwd * deg) @ rot([0, 0, 1], -sg * down * deg); P[f'lowerarm01.{s}'] = rot([1, 0, 0], -elbow * deg) @ rot([0, 0, 1], -sg * 4 * deg)
        P[f'upperleg01.{s}'] = rot([0, 0, 1], -sg * 4.2 * deg)
        P[f'lowerleg01.{s}'] = rot([0, 0, 1], sg * 1.2 * deg); P[f'foot.{s}'] = rot([0, 0, 1], sg * 3.0 * deg)
        for f in '2345':
            for k2, q in (('1', 9), ('2', 14), ('3', 10)): P[f'finger{f}-{k2}.{s}'] = rot(np.array(tail[f'finger{f}-1.{s}']) * 0 + [0, 0, 1], -sg * q * deg)
    for s in 'LR': P[f'orbicularis03.{s}'] = rot([1, 0, 0], LID * deg); P[f'orbicularis04.{s}'] = rot([1, 0, 0], -9 * deg)
    return P
LID = float(sys.argv[4]) if len(sys.argv) > 4 else 30
np.savez(OUT + '/rest.npz', X=X, F=np.array(F)); json.dump({'head': {k: v.tolist() for k, v in head.items()}, 'tail': {k: v.tolist() for k, v in tail.items()}}, open(OUT + '/bones.json', 'w'))
Y, M = pose(armpose(float(sys.argv[3]) if len(sys.argv) > 3 else 34))
J = {b: (M[b] @ np.r_[head[b], 1])[:3].tolist() for b in order}; JT = {b: (M[b] @ np.r_[tail[b], 1])[:3].tolist() for b in order}
N = 13380; Fq = np.array(F); E = np.concatenate([Fq[:, [0, 1]], Fq[:, [1, 2]], Fq[:, [2, 3]], Fq[:, [3, 0]]]); E = np.unique(np.sort(E, 1), axis=0); dg = np.bincount(E.ravel(), minlength=N).astype(float)
def lap(Z): A = np.zeros_like(Z); np.add.at(A, E[:, 0], Z[E[:, 1]]); np.add.at(A, E[:, 1], Z[E[:, 0]]); return A / dg[:, None] - Z
B = Y[:N].copy(); y = B[:, 1]; ss = lambda a, b, v: (lambda u: u * u * (3 - 2 * u))(np.clip((v - a) / (b - a), 0, 1)); neck = J_neck = (M['neck02'] @ np.r_[head['neck02'], 1])[1]; hip = (M['upperleg01.L'] @ np.r_[head['upperleg01.L'], 1])[1]; knee = (M['lowerleg01.L'] @ np.r_[head['lowerleg01.L'], 1])[1]
mask = ss(knee, knee + 1.5, y) * (1 - ss(neck - .5, neck + .3, y)); lo = sum((np.isin(np.arange(N), [int(q[0]) for b in wt if b.startswith(('wrist', 'finger', 'metacarpal')) and ('.' in b) for q in wt[b]])).astype(float) for _ in [0]); mask *= 1 - lo
for it in range(60): B += (.62 * mask)[:, None] * lap(B); B -= (.63 * mask)[:, None] * lap(B)
for it in range(26):   # front of the chest and the groin: plain surfaces
    ch = np.exp(-((y - (neck - 2.55)) / .95) ** 2) * (B[:, 2] > .1) + np.exp(-((y - (hip - .55)) / .75) ** 2) * (np.abs(B[:, 0]) < 1.1); B += (np.clip(.85 * ch, 0, .85) * mask)[:, None] * lap(B)
def area(Z): A = np.zeros(N); T = np.concatenate([Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]]); a = np.linalg.norm(np.cross(Z[T[:, 1]] - Z[T[:, 0]], Z[T[:, 2]] - Z[T[:, 0]]), axis=1); np.add.at(A, T.ravel(), np.repeat(a / 6, 3)); return A
for rep in range(2):
  for sg in (1, -1):     # swap the chest detail for a plain curved patch fitted to the skin around it
    ar = area(B); front = (B[:, 2] > .15) & (B[:, 0] * sg > .1) & (np.abs(B[:, 0]) < 2.3) & (B[:, 1] > 1.8) & (B[:, 1] < neck - .7) & (mask > .5)
    if rep == 0:
        cand = np.where(front & (B[:, 1] > 3.0) & (B[:, 1] < 5.2))[0]; c = B[cand[np.argmax(B[cand, 2])], :2].copy(); cs = globals().setdefault('cs', {}); cs[sg] = c
    c = cs[sg]; r = np.hypot(B[:, 0] - c[0], (B[:, 1] - c[1])); ring = front & (r > .85) & (r < 1.75); q = lambda P: np.c_[np.ones(len(P)), P[:, 0] - c[0], P[:, 1] - c[1], (P[:, 0] - c[0]) ** 2, (P[:, 0] - c[0]) * (P[:, 1] - c[1]), (P[:, 1] - c[1]) ** 2]
    w = np.sqrt(ar[ring]); co = np.linalg.lstsq(q(B[ring]) * w[:, None], B[ring, 2] * w, rcond=None)[0]; k = (1 - ss(.75, 1.45, r)) * front; B[:, 2] = B[:, 2] * (1 - k) + (q(B) @ co) * k; print('chest', sg, c.round(2), 'fit', co.round(2))
for it in range(40): B += (.6 * mask)[:, None] * lap(B); B -= (.61 * mask)[:, None] * lap(B)
for it in range(3): B += .18 * (1 - ss(neck - .3, neck + .4, y))[:, None] * lap(B)
Y[:N] = B; print('neck', neck, 'hip', hip, 'knee', knee)
np.savez(OUT + '/posed.npz', Y=Y[:13380], F=np.array(F), all=Y); json.dump({'head': J, 'tail': JT}, open(OUT + '/posed_bones.json', 'w'))
print('posed size', np.ptp(Y[:13380], axis=0), Y[:13380].min(0), Y[:13380].max(0))
