# shared: metres, feet at 0, spine near z = 0
import numpy as np, json
def load(S):
    d = np.load(S + '/posed.npz'); b = json.load(open(S + '/posed_bones.json')); Y = d['all'].copy(); Y[:13380] = d['Y']; k = 1.75 / np.ptp(d['Y'][:, 1]); o = np.array([0, d['Y'][:, 1].min(), .10])
    f = lambda p: (np.asarray(p) - o) * k
    return f(Y), d['F'], {a: f(v) for a, v in b['head'].items()}, {a: f(v) for a, v in b['tail'].items()}
