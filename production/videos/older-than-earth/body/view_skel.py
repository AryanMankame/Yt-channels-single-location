import numpy as np, cv2, sys
sys.path.insert(0, '.'); from norm import load; from view import view
Y, F, H, T = load('.'); B = Y[:13380]; k = np.load('skeleton.npz'); V, I = k['V'], k['I']
def ov(ax, sg, box, H=1000):
    a = view(B, F, ax, sg, H, box); b = view(V, I, ax, sg, H, box); m = (b.max(2) > 0)[..., None]; return np.where(m, b, (a * .28).astype('u1'))
full = ((-.50, -.02), (.50, 1.78)); side = ((-.30, -.02), (.40, 1.78)); head = ((-.16, 1.38), (.16, 1.77)); hs = ((-.12, 1.38), (.20, 1.77)); ch = ((-.28, .80), (.28, 1.50))
row1 = np.hstack([ov((0,1,2), (1,1,1), full), ov((2,1,0), (1,1,1), side), ov((0,1,2), (1,1,1), head)[:, :820], ov((2,1,0), (1,1,1), hs)[:, :820]])
cv2.imwrite('skel.jpg', row1); cv2.imwrite('skel2.jpg', np.hstack([ov((0,1,2), (1,1,1), ch), ov((2,1,0), (1,1,1), ((-.20, .80), (.24, 1.50))), ov((0,1,2), (-1,1,-1), ch)]))
