# Bakes the planet maps: NASA day map, city lights, relief (land height + sea-floor depth), clouds, and our own lava crust.
import sys; sys.path.insert(0, sys.argv[1])
import numpy as np, cv2
from scipy.spatial import cKDTree
E, OUT = sys.argv[2], sys.argv[3]; R = np.random.default_rng(3); wr = lambda n, im, q=84: cv2.imwrite(f'{OUT}/{n}.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, q])
day = cv2.imread(E + '/img/earth-blue-marble.jpg'); wr('day', day, 84)
n = cv2.imread(E + '/img/earth-night.jpg').astype('f4'); b, g, r = cv2.split(n); base = cv2.GaussianBlur(r, (0, 0), 14); li = np.clip(r - np.minimum(base, .42 * b + 6) - 4, 0, 255); li = np.clip(li * (r > .55 * b) * 1.9, 0, 255); wr('city', li.astype('u1'), 86)
W, H = 2048, 1024; sm = lambda im: cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
land = sm(cv2.imread(E + '/img/earth-topology.png', 0)).astype('f4') / 255; water = sm(cv2.imread(E + '/img/earth-water.png', 0)).astype('f4') / 255; d = sm(day).astype('f4') / 255; lum = d[..., 0] * .5 + d[..., 1] * .4 + d[..., 2] * .1
sea = cv2.GaussianBlur(water, (0, 0), .8) > .5; k = np.where(sea, lum, np.nan); lo, hi = np.nanpercentile(k, [2, 97]); dep = np.clip(1 - (lum - lo) / (hi - lo), 0, 1); dep = cv2.GaussianBlur(np.where(sea, dep, 0), (0, 0), 1.6); dist = cv2.distanceTransform(sea.astype('u1'), cv2.DIST_L2, 5); dep = np.clip(dep * .72 + .28 * np.clip(dist / 90, 0, 1), .02, 1) * np.clip(dist / 5, .25, 1)
rel = np.where(sea, .49 - .47 * dep, .51 + .49 * np.clip(land, 0, 1) ** .8); wr('relief', np.clip(rel * 255, 0, 255).astype('u1'), 92)
c = cv2.imread(E + '/clouds/clouds.png', cv2.IMREAD_UNCHANGED); a = c[..., 3] if c.ndim == 3 and c.shape[2] == 4 else cv2.cvtColor(c, cv2.COLOR_BGR2GRAY); wr('clouds', sm(a), 80)
# lava crust: plates of three sizes with hot cracks between them, on the sphere so there is no seam
W, H = 3072, 1536; v, u = np.meshgrid((np.arange(H) + .5) / H, (np.arange(W) + .5) / W, indexing='ij'); th, ph = v * np.pi, u * 2 * np.pi; X = np.stack([-np.cos(ph) * np.sin(th), np.cos(th), np.sin(ph) * np.sin(th)], -1).reshape(-1, 3).astype('f4'); tab = R.random((64, 64, 64)).astype('f4')
def noise(p):
    i = np.floor(p).astype('i4'); f = p - i; f = f * f * (3 - 2 * f); i &= 63; j = (i + 1) & 63; g = lambda a, b, c_: tab[a, b, c_]; x0, y0, z0 = i.T; x1, y1, z1 = j.T; fx, fy, fz = f.T
    return ((g(x0, y0, z0) * (1 - fx) + g(x1, y0, z0) * fx) * (1 - fy) + (g(x0, y1, z0) * (1 - fx) + g(x1, y1, z0) * fx) * fy) * (1 - fz) + ((g(x0, y0, z1) * (1 - fx) + g(x1, y0, z1) * fx) * (1 - fy) + (g(x0, y1, z1) * (1 - fx) + g(x1, y1, z1) * fx) * fy) * fz
def fbm(p, o): s, a, t = 0, .5, 0; q = p + 20; r_ = []; [r_.append((a * .5 ** i, noise(q * 2.03 ** i))) for i in range(o)]; return sum(w * x for w, x in r_) / sum(w for w, _ in r_)
wp = np.stack([fbm(X * 3.1 + s, 4) - .5 for s in (0, 7, 13)], -1); w2 = np.stack([fbm(X * 14 + s, 3) - .5 for s in (3, 9, 17)], -1); hot = fbm(X * 1.5 + 5, 4); hot = np.clip((hot - .34) / .34, 0, 1); heat = np.zeros(len(X), 'f4')
for cells, width, amp, wk in ((90, .050, 1.0, .34), (700, .020, .80, .13), (5200, .0072, .58, .045)):
    q = R.normal(size=(cells, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; p = X + wp * wk + w2 * wk * .28; p /= np.linalg.norm(p, axis=1)[:, None]; dd, _ = cKDTree(q).query(p, k=2, workers=-1); e = dd[:, 1] - dd[:, 0]; wd = width * (.45 + 1.5 * hot); heat = np.maximum(heat, amp * (np.exp(-(e / wd)) * .85 + .15 * np.exp(-e / (wd * 5))))
pool = np.clip((fbm(X * 2.6 + 31, 5) - .535) / .10, 0, 1) * (.72 + .5 * fbm(X * 22, 3)); f2 = fbm(X * 9, 5); heat = np.clip(np.maximum(heat * (.62 + .55 * hot), pool * .95) * (.80 + .42 * f2) + .10 * f2, 0, 1); wr('heat', (heat.reshape(H, W) * 255).astype('u1'), 86)
z = lambda n: cv2.resize(cv2.cvtColor(cv2.imread(f'{OUT}/{n}.jpg', 0), cv2.COLOR_GRAY2BGR), (960, 480)); cv2.imwrite('maps.jpg', np.vstack([np.hstack([z('city'), z('relief')]), np.hstack([z('clouds'), z('heat')])]))
