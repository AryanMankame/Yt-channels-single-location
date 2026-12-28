# removes the see-through Gemini star by calculating the picture under it: python3 unstar.py in out.png W H [cx cy r [strength]]  (star centre and radius in input pixels)
import sys, cv2, numpy as np, itertools
im = cv2.imread(sys.argv[1]).astype('f8'); W, H = map(int, sys.argv[3:5]); cx, cy, r0 = map(float, sys.argv[5:8]) if len(sys.argv) > 5 else (1224, 636, 24)
x0, y0, n = int(cx) - 40, int(cy) - 40, 80; P = im[y0:y0 + n, x0:x0 + n]; q = (np.arange(n * 4) + .5) / 4 - .5
def star(dx, dy, r, p): X = np.abs(q - (cx + dx - x0)) / r; Y = np.abs(q - (cy + dy - y0)) / r; return (X[None] ** p + Y[:, None] ** p <= 1).astype('f8').reshape(n, 4, n, 4).mean((1, 3))
def undo(m, a): k = (a * m)[..., None]; return (P - 255 * k) / (1 - k)
def cost(v): z = undo(star(*v[:4]), v[4]); return np.sqrt(np.abs(np.diff(z, axis=0))).sum() + np.sqrt(np.abs(np.diff(z, axis=1))).sum() + 5 * np.clip(-z, 0, None).sum()
v = list(min(((0, 0, r, p, a) for r in (r0 - 1, r0, r0 + 1) for p in (.5, .58, .66, .75) for a in (.2, .3, .4, .5, .6)), key=cost)); c = cost(v); st = [.5, .5, .5, .04, .05]
for _ in range(7):
    for i, s in itertools.product(range(5), (1, -1)):
        w = list(v); w[i] += s * st[i]
        if cost(w) < c: v, c = w, cost(w)
    st = [s * .7 for s in st]
if len(sys.argv) > 8: v[4] = float(sys.argv[8]); v[2] += .8  # fixed strength, when the star is still faintly visible (try .25 to .32)
print('dx dy r p alpha', np.round(v, 3)); m = star(*v[:4]); z = np.clip(undo(m, v[4]), 0, 255).astype('u1')
edge = cv2.dilate(((m > .02) & (m < .98)).astype('u1'), np.ones((2, 2), 'u1')); z = cv2.inpaint(z, edge, 2, cv2.INPAINT_TELEA); im[y0:y0 + n, x0:x0 + n] = z
cv2.imwrite(sys.argv[2], cv2.resize(np.clip(im, 0, 255).astype('u1'), (W, H), interpolation=cv2.INTER_LANCZOS4))
