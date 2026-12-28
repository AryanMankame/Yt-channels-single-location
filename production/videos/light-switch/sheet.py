import film as f,sys,time
import cv2,numpy as np
q=[]
for w in sys.argv[2:]:
    a,b=w.split('+'); p,j=a.split('.'); q.append(f.S(int(p),int(j))+float(b))
r=[]
for t in q: r.append(cv2.resize(f.pic(int(t*30)),(640,360),interpolation=cv2.INTER_AREA))
r+=[r[0]*0]*((-len(r))%3); cv2.imwrite(sys.argv[1],np.vstack([np.hstack(r[i:i+3]) for i in range(0,len(r),3)]))
