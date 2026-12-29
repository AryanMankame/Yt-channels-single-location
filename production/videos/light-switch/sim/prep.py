# turns one simulation file into ready pictures: prep.py in.f32 name  -> build/NAME.u8 (slices, 1280x720 RGB) + build/NAME.json
import numpy as np,cv2,sys,json
import os; W,H,B=(720,1280,290) if os.environ.get("TALL") else (1280,720,290)
a=np.fromfile(sys.argv[1],'f4').reshape(H,W,B+2,3)
sky=cv2.GaussianBlur(cv2.medianBlur(a[:,:,B+1].copy(),5),(0,0),1.)
bulb=a[:,:,0].copy()
for k in range(B-1,-1,-1): a[:,:,k]+=a[:,:,k+1]     # a[k] = light arriving in bin k or later
L=float(np.log(400))
def den(x):
    y=(np.log1p(x*20)/L).astype('f4'); y=cv2.bilateralFilter(y,0,.045,2.4); return (np.exp(y*L)-1)/20
def tone(x):
    x=x*1.02; y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return (np.clip(y,0,1)**(1/2.2)*255+.5).astype('u1')
o=np.memmap(f'build/{sys.argv[2]}.u8','u1','w+',shape=(B+2,H,W,3))
tot=[]
for k in range(B+1):
    x=a[:,:,k].copy(); tot.append(float(x.mean() if k else (x-bulb).mean())); o[k]=tone(den(x)+sky)
o[B+1]=tone(sky); o.flush(); json.dump(tot,open(f'build/{sys.argv[2]}.json','w'))
print(sys.argv[2],[round(t/tot[1],3) for t in tot[::29]])
