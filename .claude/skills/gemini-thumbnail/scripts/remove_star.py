#!/usr/bin/env python3
"""Remove the Gemini sparkle from the bottom-right corner of an image.
usage: remove_star.py IN OUT [--size WxH] [--at X Y R] [--check PNG]"""
import argparse, os, sys
import cv2, numpy as np

def shape(r, n=None):
    n = n or r
    Y, X = np.mgrid[-n:n+1, -n:n+1]
    return ((np.abs(X)/r)**.68 + (np.abs(Y)/r)**.68 <= 1).astype('f4')

def find(img):
    """Return (score, x, y, r) of the best sparkle in the bottom-right corner."""
    h, w = img.shape[:2]
    k = min(h, w, 320)
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype('f4')[h-k:, w-k:]
    best = (-1, 0, 0, 0)
    for r in range(16, 57, 2):
        t = shape(r, int(r*1.5))
        if t.shape[0] >= k: break
        res = cv2.matchTemplate(g, t, cv2.TM_CCOEFF_NORMED)
        res = np.nan_to_num(res, nan=-1, posinf=-1, neginf=-1)
        _, s, _, (x, y) = cv2.minMaxLoc(res)
        half = t.shape[0]//2
        if s > best[0]: best = (s, w-k+x+half, h-k+y+half, r)
    return best

ALPHA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'star_alpha.png')

def patch(img, cx, cy, r):
    """The sparkle is white at a known see-through strength, so subtract it."""
    base = cv2.imread(ALPHA, cv2.IMREAD_UNCHANGED).astype('f8') / 65535
    k = r / 26.0
    if abs(k - 1) > .06:
        m = int(round(base.shape[0]*k)) | 1  # odd size keeps the star centred
        base = cv2.resize(base, (m, m), interpolation=cv2.INTER_CUBIC)
    else: k = 1.0
    n = base.shape[0] // 2
    base = base[:2*n+1, :2*n+1]
    h, w = img.shape[:2]
    if cx-n-3 < 0 or cy-n-3 < 0 or cx+n+4 >= w or cy+n+4 >= h: sys.exit('star too close to the edge')

    def undo(dx, dy, s):
        al = cv2.warpAffine(base, np.float32([[1, 0, dx], [0, 1, dy]]), base.shape[::-1], flags=cv2.INTER_CUBIC)
        al = np.clip(al*s, 0, .95)[..., None]
        P = img[cy-n:cy+n+1, cx-n:cx+n+1].astype('f8')
        return (P - 255*al) / (1 - al), al[..., 0]

    def cost(v):  # the right fit leaves the fewest edges inside the star's outline
        z, al = undo(*v)
        near = cv2.dilate((al > .02).astype('u1'), np.ones((3, 3), 'u1'))[..., None]
        return (np.sqrt(np.abs(np.diff(z, axis=0)))*near[1:]).sum() + (np.sqrt(np.abs(np.diff(z, axis=1)))*near[:, 1:]).sum() + 2*np.clip(-z, 0, None).sum()

    v = [0.0, 0.0, 1.0]
    c = cost(v)
    step = [1.0, 1.0, 0.0]
    for _ in range(7):
        for i in range(3):
            for sign in (1, -1):
                u = list(v); u[i] += sign*step[i]
                cu = cost(u)
                if cu < c: v, c = u, cu
        step = [s*.65 for s in step]
    z, al = undo(*v)
    z = np.clip(z, 0, 255).astype('u1')
    edge = cv2.dilate(((al > .01) & (al < .8*np.median(al[al > .2]))).astype('u1'), np.ones((3, 3), 'u1'))*255  # soften the outline only
    z = cv2.inpaint(z, edge, 2, cv2.INPAINT_TELEA)
    img[cy-n:cy+n+1, cx-n:cx+n+1] = z
    return v

def main():
    p = argparse.ArgumentParser()
    p.add_argument('inp'); p.add_argument('out')
    p.add_argument('--size', help='resize the result, e.g. 1080x1920 or 1920x1080')
    p.add_argument('--at', nargs=3, type=int, metavar=('X', 'Y', 'R'), help='star centre and half-size, if detection misses')
    p.add_argument('--check', help='save a brightened before/after crop to look at')
    a = p.parse_args()
    img = cv2.imread(a.inp)
    if img is None: sys.exit('cannot read ' + a.inp)
    if a.at: score, (cx, cy, r) = 1.0, a.at
    else: score, cx, cy, r = find(img)
    if score < .6: sys.exit(f'no star found (best score {score:.2f} at {cx},{cy}); look at the corner and use --at')
    before = img.copy()
    dx, dy, strength = patch(img, cx, cy, r)
    if a.check:
        n = int(r*2.5)
        crop = lambda im: cv2.resize(np.clip(im[max(cy-n,0):cy+n, max(cx-n,0):cx+n]*2.0, 0, 255).astype('u1'), (400, 400), interpolation=cv2.INTER_NEAREST)
        cv2.imwrite(a.check, np.hstack([crop(before), crop(img)]))
    if a.size:
        img = cv2.resize(img, tuple(map(int, a.size.lower().split('x'))), interpolation=cv2.INTER_LANCZOS4)
    cv2.imwrite(a.out, img, [cv2.IMWRITE_JPEG_QUALITY, 93])
    print(f'star at {cx},{cy} size {r} score {score:.2f} strength {strength:.2f} -> {a.out}')

main()
