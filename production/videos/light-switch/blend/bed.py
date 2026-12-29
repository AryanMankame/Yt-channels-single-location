import bpy,sys,numpy as np; sys.path.insert(0,'blend'); import human as hu
from mathutils.bvhtree import BVHTree
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
R2B=lambda P:np.stack([P[:,0],-P[:,2],P[:,1]],1); B2R=lambda P:np.stack([P[:,0],P[:,2],-P[:,1]],1)   # room <-> blender
def obj(n,V,F,sub=0):
    m=bpy.data.meshes.new(n); m.from_pydata([tuple(map(float,v)) for v in V],[],F); m.update(); o=bpy.data.objects.new(n,m); sc.collection.objects.link(o)
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def ev(o):
    d=bpy.context.evaluated_depsgraph_get(); d.update(); m=o.evaluated_get(d).to_mesh(); m.calc_loop_triangles(); return np.array([v.co for v in m.vertices]),np.array([t.vertices for t in m.loop_triangles]),np.array([v.normal for v in m.vertices])
V,F,J=hu.load(); print('height',V[sorted({i for f in F['body'] for i in f})][:,1].max(),{k:J[k].round(2).tolist() for k in('head','l-shoulder','l-elbow','l-knee','neck') if k in J})
V=hu.pose(V,J)
# lie down: feet towards +z, face up. body y -> -z, body z -> +y
H=1.62; top=.60
def lie(P): return np.stack([P[:,0]*.97+2.86,P[:,2]*.97+top+.135,(H-P[:,1])*.97+.72],1)
body,bf=hu.sub(V,F,['body']); eye,ef=hu.sub(V,F,['helper-l-eye','helper-r-eye']); raw=body.copy()
def tilt(L,P): # head a little up on the pillow
    w=hu.sm(P[:,1],1.33,1.56); L=L.copy(); L[:,1]+=.055*w; return L
Lb=tilt(lie(body),body); Le=tilt(lie(eye),eye); k=Lb[:,1].min(); print('lowest',k)
flat=lambda L:np.stack([L[:,0],np.maximum(L[:,1],top+.004),L[:,2]],1); Lb=flat(Lb)
o=obj('human',R2B(Lb),bf,1); e=obj('eyes',R2B(Le),ef,1)
# pillows: soft squashed box with a dent under the head
def pillow(cx,cz,dent):
    n=60; u=np.linspace(-1,1,n); P=[];f=[]
    for s in(1,-1):
        for a in u:
            for b in u:
                ed=(1-a**4)*(1-b**4); y=s*.088*ed**.55; x=a*.40*(1-.07*(1-b*b)*0-.05*b*b); z=b*.265*(1-.05*a*a)
                y+=.006*np.sin(a*7+b*3)*ed+.004*np.sin(b*11-a*5)*ed
                if s>0 and dent: y-=.075*np.exp(-((x/.12)**2+((z-.02)/.14)**2))
                P.append([cx+x,top+.085+y+ (0 if s>0 else .0),cz+z])
    for s in(0,1):
        for i in range(n-1):
            for j in range(n-1): q=[s*n*n+i*n+j,s*n*n+i*n+j+1,s*n*n+(i+1)*n+j+1,s*n*n+(i+1)*n+j]; f.append(q if s else q[::-1])
    return np.array(P),f
P1=pillow(2.86,.66,1); P2=pillow(3.74,.66,0); p1=obj('p1',R2B(P1[0]),P1[1]); p2=obj('p2',R2B(P2[0]),P2[1])
def box(n,x0,y0,z0,x1,y1,z1):
    v=np.array([[x,y,z] for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]); return obj(n,R2B(v),[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
mt=box('mat',2.40,.30,.40,4.20,top,2.70); fr=box('frame',2.34,.0,.35,4.26,.34,2.76)
px=obj('proxy',R2B(Lb),bf); dm=px.modifiers.new('d','DECIMATE'); dm.ratio=.22; pv,pt,_=ev(px); bpy.data.objects.remove(px); px=obj('proxy2',pv,[list(map(int,t)) for t in pt]); print('proxy',len(pt),flush=True)
for q in(px,mt,fr): c=q.modifiers.new('c','COLLISION'); q.collision.thickness_outer=.012; q.collision.cloth_friction=70
# blanket
nx,nz=100,84; X=np.linspace(2.02,4.58,nx); Z=np.linspace(.99,3.00,nz); G=np.array([[x,.93+.004*np.sin(x*9+z*4),z] for z in Z for x in X])
b=obj('blanket',R2B(G),[[i*nx+j,i*nx+j+1,(i+1)*nx+j+1,(i+1)*nx+j] for i in range(nz-1) for j in range(nx-1)])
c=b.modifiers.new('cl','CLOTH'); s=c.settings; s.quality=5; s.mass=.45; s.tension_stiffness=s.compression_stiffness=20; s.shear_stiffness=8; s.bending_stiffness=1.4; s.air_damping=3; c.collision_settings.friction=40; c.collision_settings.collision_quality=2; c.collision_settings.distance_min=.012; c.collision_settings.use_self_collision=False; c.collision_settings.self_distance_min=.008
c.point_cache.frame_end=48
vg=b.vertex_groups.new(name='pin')   # the top edge is laid by hand: each point starts just above the body and stays near it
pb=BVHTree.FromPolygons([Vector(v) for v in pv],[tuple(map(int,t)) for t in pt])
import mathutils
for i in range(nz):
    for j in range(nx):
        x,z=X[j],Z[i]; h=pb.ray_cast(Vector((x,-z,2.)),Vector((0,0,-1)))[0]; y=max(h[2] if h else 0,top if 2.40<x<4.20 else .30)
        co=b.data.vertices[i*nx+j].co; co.z=max(y,top if abs(x-3.3)<.92 else .45)+.05+.004*np.sin(x*9+z*4)
        if i<2 and 2.42<x<4.18: vg.add([i*nx+j],1. if i==0 else .6,'REPLACE')
import scipy.ndimage as nd
g=np.array([v.co[2] for v in b.data.vertices]).reshape(nz,nx); g=np.maximum(nd.gaussian_filter(nd.maximum_filter(g,5),2.2),g)
for v,q in zip(b.data.vertices,g.ravel()): v.co.z=q
top_row=g[0].copy(); g0=nd.gaussian_filter(top_row,1.5)-.028
for j in range(nx): b.data.vertices[j].co.z=g0[j]
for j in range(nx): b.data.vertices[nx+j].co.z=(g0[j]+b.data.vertices[2*nx+j].co.z)/2
s.vertex_group_mass='pin'; s.pin_stiffness=1.
import time;t0=time.time()
for f in range(1,49):
    sc.frame_set(f)
    if f%12==0: print(f,round(time.time()-t0),flush=True)
cv,_,_=ev(b); hv0,ht0,_=ev(o); hb0=BVHTree.FromPolygons([Vector(v) for v in hv0],[tuple(map(int,t)) for t in ht0])
hh=np.array([(lambda h:h[2] if h else -9)(hb0.ray_cast(Vector((v[0],v[1],3.)),Vector((0,0,-1)))[0]) for v in cv]).reshape(nz,nx); z0=cv[:,2].reshape(nz,nx)
import scipy.ndimage as nd
over=(hh>-5)
up=np.where(over,np.maximum(hh+.030-z0,0),0); m=nd.maximum_filter(up,3); up=np.maximum(nd.gaussian_filter(m,1.3),up); zz=z0+up
for _ in range(3): zz=np.maximum(nd.gaussian_filter(zz,.8)*.6+zz*.4,np.where(over,hh+.026,-9))
cv=cv.copy(); cv[:,2]=np.where((up>0).ravel(),zz.ravel(),cv[:,2]); fs=[tuple(p.vertices) for p in b.data.polygons]; bpy.data.objects.remove(b); b=obj('blanket2',cv,fs); print('lifted',int((up>0).sum()))
q=b.modifiers.new('so','SOLIDIFY'); q.thickness=.022; q.offset=1; q=b.modifiers.new('su','SUBSURF'); q.levels=2
# ---- colours, temperatures, export
hv,ht,hn=ev(o); hb=BVHTree.FromPolygons([Vector(v) for v in hv],[tuple(map(int,t)) for t in ht])
out=[]
def put(vv,tt,nn,col,temp): # per triangle: 3 points, 3 normals, colour, 3 temperatures
    P=B2R(vv);N=B2R(nn); col=np.broadcast_to(col,(len(vv),3)); temp=np.broadcast_to(temp,(len(vv),)); out.append(np.concatenate([P[tt].reshape(-1,9),N[tt].reshape(-1,9),col[tt].mean(1),temp[tt]],1).astype('f4'))
Rm=B2R(hv); y=H-(Rm[:,2]-.72)/.97; x=(Rm[:,0]-2.86)/.97; h=Rm[:,1]   # y: height on the standing body
wt=hu.sm(y,1.33,1.56); zf=(h-.055*wt-top-.135)/.97                      # zf: front of body
ch=J['head'] if 'head' in J else None; top_y=y.max(); print('top',top_y,'front',zf[y>top_y-.2].max(),'back',zf[y>top_y-.2].min())
hl=top_y-.062+.0*x; back=zf[y>top_y-.2].min(); fr_=zf[y>top_y-.2].max(); mid=(back+fr_)/2
scalp=hu.sm((y-(top_y-.055))+np.clip(mid+.015-zf,-1,.09)*1.75-np.clip(np.abs(x)-.055,0,1)*.0,-.004,.006)*(y>top_y-.21)
shirt=((y<1.415+.02*np.cos(x*9))&(y>.8))
rg=np.random.default_rng(2); nz1=lambda f,a:a*(np.sin(Rm[:,0]*f)*np.sin(Rm[:,1]*f*1.3+1)*np.sin(Rm[:,2]*f*.9+2))
hv2=hv+hn*(scalp*(.011+nz1(170,.005)))[:,None]+hn*(shirt*(.007+nz1(38,.004)))[:,None]
skin=np.array([.60,.40,.30]); col=np.where(scalp[:,None]>.5,[.045,.032,.026],np.where(shirt[:,None],[.66,.64,.60],skin))
face=(y>top_y-.2)&(scalp<.5); lips=face&(np.abs(x)<.027)&(np.abs(y-(top_y-.183))<.0085)&(zf>fr_-.035); col[lips]=[.52,.25,.21]; brow=face&(np.abs(np.abs(x)-.033)<.021)&(np.abs(y-(top_y-.089+.10*np.abs(np.abs(x)-.036)*0))<.0042)&(zf>mid+.03); col[brow]=[.10,.07,.05]
nose=np.exp(-((x/.018)**2+((zf-fr_)/.018)**2))*face; ear=hu.sm(np.abs(x),.068,.08)*face
T=np.where(scalp>.5,27.5,np.where(shirt,30.6,34.2))-3.2*nose-2.0*ear+nz1(24,.7)
hv=hv2; put(hv,ht,hn,col,T)
vv,tt,nn=ev(e); r=B2R(vv)
for s in(1,-1):
    pass
cx=np.where(r[:,0]>2.86,r[r[:,0]>2.86].mean(0)[0],r[r[:,0]<2.86].mean(0)[0]); cz=r[:,2].mean(); d=np.hypot(r[:,0]-cx,r[:,2]-cz); up=r[:,1]>r[:,1].mean(); ec=np.where((d<.0024)[:,None]&up[:,None],[.02,.02,.02],np.where((d<.0060)[:,None]&up[:,None],[.17,.10,.05],[.80,.78,.76])); put(vv,tt,nn,ec,33.8)
def near(vv,a,k): return np.array([a*np.exp(-(hb.find_nearest(Vector(v))[3] or 0)/k) for v in vv])
for p in(p1,p2): vv,tt,nn=ev(p); put(vv,tt,nn,[.80,.78,.76],20.8+near(vv,6.5,.035))
vv,tt,nn=ev(b); put(vv,tt,nn,[.16,.30,.47],21.0+near(vv,7.5,.045))
a=np.concatenate(out); a.tofile('build/bed.tri'); print('triangles',len(a),'blanket y',B2R(vv)[:,1].min(),B2R(vv)[:,1].max())
