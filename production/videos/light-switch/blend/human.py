"""MakeHuman base body (CC0) as arrays, metres, y up, feet at y=0, facing +z."""
import numpy as np,os,re
A=os.path.dirname(os.path.abspath(__file__))+'/../assets/'
def load():
    V=[];F={};g=None
    for l in open(A+'mh_base.obj'):
        if l[:2]=='v ':V.append([float(q) for q in l.split()[1:4]])
        elif l[:2]=='g ':g=l.split()[1]
        elif l[:2]=='f ':F.setdefault(g,[]).append([int(q.split('/')[0])-1 for q in l.split()[1:]])
    V=np.array(V)
    for f in os.listdir(A):
        if f.endswith('.target'):
            for l in open(A+f):
                if l[0]!='#' and l.strip(): q=l.split(); V[int(q[0])]+=[float(x) for x in q[1:4]]
    J={k[6:]:V[sorted({i for f in F[k] for i in f})].mean(0) for k in F if k.startswith('joint-')}
    V*=.1; J={k:v*.1 for k,v in J.items()}; b=sorted({i for f in F['body'] for i in f}); y0=V[b][:,1].min(); V[:,1]-=y0; [v.__isub__([0,y0,0]) for v in J.values()]
    return V,F,J
def sub(V,F,g):
    fs=[f for k in g for f in F[k]]; ix=sorted({i for f in fs for i in f}); m={i:n for n,i in enumerate(ix)}; return V[ix].copy(),[[m[i] for i in f] for f in fs]
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rot(V,c,a,b,w):
    """turn points about c by the turn that takes direction a to b, weight w per point"""
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); ax=np.cross(a,b); n=np.linalg.norm(ax)
    if n<1e-6: return V
    ax/=n; th=np.arctan2(n,a@b)*w; P=V-c; C=np.cos(th)[:,None]; S=np.sin(th)[:,None]
    return c+P*C+np.cross(ax,P)*S+ax*(P@ax)[:,None]*(1-C)
def pose(V,J):
    """arms straight down at the sides, feet relaxed forward"""
    V=V.copy()
    for s,k in((1,'l'),(-1,'r')):
        sh,el,wr,ha=[J[f'{k}-{n}'].copy() for n in('shoulder','elbow','hand','finger-3-1')]
        P0=V.copy(); d=(el-sh)/np.linalg.norm(el-sh); t=(P0-sh)@d; L=np.linalg.norm(el-sh); near=(P0[:,0]*s>sh[0]*s-.09)&(P0[:,1]>.6)&(P0[:,0]*s>.13)
        f=(wr-el)/np.linalg.norm(wr-el); tf=(P0-el)@f; h=(ha-wr)/np.linalg.norm(ha-wr); th=(P0-wr)@h
        w1=sm(t,-.06,.08)*near; w2=sm(tf,-.045,.045)*near*(t>L*.6); w3=sm(th,-.03,.03)*near*(tf>.12)
        V=rot(V,wr,h,f,w3); V=rot(V,el,f,d,w2); V=rot(V,sh,d,np.array([s*.10,-1.,-.03]),w1)
        an=J[f'{k}-ankle']; w=sm(-(P0[:,1]-an[1])+.4*(P0[:,2]-an[2]),-.03,.05)*(P0[:,0]*s>0)*(P0[:,1]<an[1]+.08); V=rot(V,an,np.array([0,0,1.]),np.array([s*.35,-1.0,.75]),w)
    return V
