import numpy as np, cv2, sys
f,W,H,B,out=sys.argv[1],*map(int,sys.argv[2:5]),sys.argv[5]; picks=[float(x) for x in sys.argv[6].split(',')]
a=np.memmap(f,'f4','r',shape=(H,W,B+2,3))
def frame(b,ex=1.0):
    k=int(np.floor(b)); fr=b-k
    x=np.array(a[:,:,max(k,0):B+1]).sum(2)-(fr*np.array(a[:,:,k]) if k>=0 else 0)
    return (x+a[:,:,B+1])*ex
def tone(x):
    x=x*1.5; y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return (np.clip(y,0,1)**(1/2.2)*255).astype('u1')
r=[tone(frame(b)) for b in picks]
c=3; r+= [r[0]*0]*((-len(r))%c)
cv2.imwrite(out,np.vstack([np.hstack(r[i:i+c]) for i in range(0,len(r),c)])[:,:,::-1])
