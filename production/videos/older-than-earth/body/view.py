import numpy as np, cv2, sys
def view(Y, F, ax=(0,1,2), sg=(1,1,1), H=900, box=None, up=3):
    T = np.concatenate([F[:, [0,1,2]], F[:, [0,2,3]]]) if F.shape[1] == 4 else F
    P = Y[:, ax] * np.array(sg); lo = P.min(0) if box is None else np.array(box[0]); hi = P.max(0) if box is None else np.array(box[1]); s = (H - 40) / (hi[1] - lo[1]); W = int((hi[0] - lo[0]) * s) + 40
    q = np.c_[(P[:, 0] - lo[0]) * s + 20, H - 20 - (P[:, 1] - lo[1]) * s, P[:, 2]]
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; n = np.cross(b - a, c - a); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    L = np.array([.4, .5, .77]); sh = np.clip(np.abs(n @ L), 0, 1) * 200 + 40; z = q[T, 2].mean(1); im = np.zeros((H, W, 3), 'u1')
    for i in np.argsort(z): cv2.fillConvexPoly(im, (q[T[i], :2] * 16).round().astype('i4'), (int(sh[i]),) * 3, cv2.LINE_AA, 4)
    return im
if __name__ == '__main__':
    S = sys.argv[1]; d = np.load(S + '/posed.npz'); r = np.load(S + '/rest.npz'); Y, F = d['Y'], d['F']
    ims = [view(Y, F), view(Y, F, (2,1,0), (1,1,1)), view(Y, F, (0,1,2), (-1,1,-1)), view(Y, F, (0,1,2), (1,1,1), box=((-2.6, 1.6), (2.6, 8.7)))]
    cv2.imwrite(S + '/view.jpg', np.hstack(ims))
