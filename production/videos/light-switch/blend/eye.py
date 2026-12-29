import sys; sys.path.insert(0,'blend'); from common import *
lo='lo' in sys.argv; k=.3 if lo else 1; S=start(int(1080*k),int(1920*k),28 if lo else 110); S.world.node_tree.nodes['Background'].inputs[0].default_value=(.03,.04,.07,1); S.cycles.transparent_max_bounces=16
rg=np.random.default_rng(6); sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# eye looks along -Y. radius 1
def grid(fn,nu,nv,m,name): 
    V=[fn(i/(nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)]; F=[[j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i] for j in range(nv-1) for i in range(nu-1)]; return mesh(name,V,F,m)
# white of the eye
sc,st,sb=mat('sclera',(.80,.76,.73),.16,Subsurface_Weight=.15,Subsurface_Scale=.05); N,L=st.nodes,st.links; tc=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=9; n.inputs['Distortion'].default_value=2.2; L.new(tc.outputs['Object'],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.485; e[0].color=(.80,.755,.73,1); e[1].position=.515; e[1].color=(.80,.76,.735,1); x=e.new(.50); x.color=(.66,.36,.32,1); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],sb.inputs['Base Color'])
IR=.52
def ball(u,v):
    a=2*math.pi*u; t=mixv(math.asin(IR*.985),math.pi*.62,v); return (math.sin(t)*math.cos(a),-math.cos(t),math.sin(t)*math.sin(a))
mixv=lambda a,b,k:a+(b-a)*k
grid(ball,160,80,sc,'ball')
# iris: fibres as real relief and colour per point
NA,NR=900,150; V=[];col=[]; y0=-math.sqrt(1-IR**2)
fr=[(rg.integers(20,150),rg.random()*6.28,rg.random()) for _ in range(26)]; cry=[(rg.random()*6.28,rg.uniform(.42,.72),rg.uniform(.05,.12),rg.uniform(.05,.12)) for _ in range(26)]
A=np.linspace(0,2*np.pi,NA,endpoint=False); R_=np.linspace(0,1,NR); PU=.40
AA,RR=np.meshgrid(A,R_); fib=sum(np.sin(AA*k1+p+RR*3.*np.sin(AA*3+p))*(.4+.6*w) for k1,p,w in fr)/6.; fib=np.tanh(fib)
cr=np.zeros_like(AA)
for a,rr,wa,wr in cry: d=np.angle(np.exp(1j*(AA-a))); cr+=np.exp(-(d/wa)**2-((RR-rr)/wr)**2)
coll=np.exp(-((RR-.30-.03*np.sin(AA*17))/.07)**2); rad=PU*IR+(IR-PU*IR)*RR; h=y0+.075-.075*RR+(-.020*fib*np.sin(np.pi*RR)**.6-.030*coll+.035*np.clip(cr,0,1))
br=.62+.38*fib-.5*np.clip(cr,0,1)+.25*coll; br=np.clip(br,.08,1.2)[...,None]
c0,c1,c2=np.array([.40,.17,.045]),np.array([.33,.155,.055]),np.array([.10,.055,.03]); w1=sm(RR,.05,.45)[...,None]; w2=sm(RR,.80,1.)[...,None]; cc=((c0*(1-w1)+c1*w1)*(1-w2)+c2*w2*.5)*br*1.7; cc*=(.12+.88*sm(RR,.0,.05))[...,None]
im,it,ib=mat('iris',(1,1,1),.55); at=it.nodes.new('ShaderNodeVertexColor'); at.layer_name='c'; it.links.new(at.outputs[0],ib.inputs['Base Color'])
V=np.stack([rad*np.cos(AA),h,rad*np.sin(AA)],-1).reshape(-1,3); F=[[j*NA+i,j*NA+(i+1)%NA,(j+1)*NA+(i+1)%NA,(j+1)*NA+i] for j in range(NR-1) for i in range(NA)]; o=mesh('iris',V,F,im); ca=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.concatenate([cc.reshape(-1,3),np.ones((NA*NR,1))],1).astype('f4').ravel())
bk=mat('black',(.0005,.0005,.0006),1.)[0]; bpy.ops.mesh.primitive_cylinder_add(radius=IR*.9,depth=.02,location=(0,y0+.16,0),rotation=(math.pi/2,0,0)); add(bpy.context.object,bk)
# cornea: clear wet shell
gm=bpy.data.materials.new('cornea'); gm.use_nodes=True; nt=gm.node_tree; nt.nodes.clear(); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); gl=nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.015; fr_=nt.nodes.new('ShaderNodeFresnel'); fr_.inputs[0].default_value=1.38; mx=nt.nodes.new('ShaderNodeMixShader'); ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(fr_.outputs[0],mx.inputs[0]); nt.links.new(tr.outputs[0],mx.inputs[1]); nt.links.new(gl.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],ou.inputs[0])
def cor(u,v):
    a=2*math.pi*u; t=v*1.25; bulge=.16*math.exp(-(t/.52)**4); q=1.004+bulge*math.cos(t); return (q*math.sin(t)*math.cos(a),-q*math.cos(t),q*math.sin(t)*math.sin(a))
co=grid(cor,120,70,gm,'cornea'); co.data.flip_normals()
# lids
sk,kt,kb=mat('skin',(.50,.29,.20),.47,Subsurface_Weight=.30,Subsurface_Scale=.10); kb.inputs['Subsurface Radius'].default_value=(1,.35,.2); N,L=kt.nodes,kt.links; tc=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=9; L.new(tc.outputs['Object'],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.70; r.color_ramp.elements[0].color=(.34,.17,.11,1); r.color_ramp.elements[1].color=(.52,.31,.215,1); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],kb.inputs['Base Color'])
vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=30; n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=26; n2.inputs['Detail'].default_value=5; L.new(tc.outputs['Object'],vo.inputs['Vector']); L.new(tc.outputs['Object'],n2.inputs['Vector']); ad=N.new('ShaderNodeMath'); L.new(vo.outputs[0],ad.inputs[0]); L.new(n2.outputs[0],ad.inputs[1]); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.32; bp.inputs['Distance'].default_value=.018; L.new(ad.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],kb.inputs['Normal'])
E0=1.02  # half width of the opening (radians)
up=lambda a:.60*max(0,1-(abs(a+.05)/E0)**2.3)**.62-.03; dn=lambda a:-(.52*max(0,1-(abs(a-.05)/E0)**2.2)**.70)-.03
def lid(sg):
    def fn(u,v):
        a=(u*2-1)*1.75; ed=(up if sg>0 else dn)(max(-E0,min(E0,a))); t=max(0,v-.10)/.90; e=ed+sg*(1.75*t**1.25); q=1.012 if v<.03 else 1.012+.095*sm(v,.0,.10); fold=(-.085*math.exp(-((t-.23)/.028)**2)+.085*math.exp(-((t-.33)/.10)**2)) if sg>0 else (-.035*math.exp(-((t-.20)/.05)**2)+.05*math.exp(-((t-.32)/.12)**2)); q+=fold*max(0,1-(abs(a)/1.35)**4)+.26*t**1.4+.12*max(0,abs(a)-E0)
        x=q*math.sin(a)*math.cos(e); z=q*math.sin(e); y=-q*math.cos(a)*math.cos(e); fl=sm(t,.22,1.)*1.; y=y*(1-fl)+(-1.02-.10*t)*fl if y>-1.02 else y; return (x*(1+.10*t),y,z*(1+.15*t))
    return fn
for sg in(1,-1): o=grid(lid(sg),220,150,sk,'lid'); q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=1
# lashes
hm=mat('lash',(.012,.008,.007),.35)[0]
def hair(P,r):
    cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=2; sp=cu.splines.new('NURBS'); sp.points.add(len(P)-1); sp.use_endpoint_u=True; sp.order_u=3
    for i,(p,b) in enumerate(zip(P,sp.points)): b.co=(*p,1); b.radius=1-.93*i/(len(P)-1)
    o=bpy.data.objects.new('h',cu); S.collection.objects.link(o); add(o,hm)
for sg,cnt,ln in((1,105,.46),(-1,60,.24)):
    for i in range(cnt):
        a=(-.93+1.86*(i+rg.uniform(-.35,.35))/cnt)*E0; e=(up if sg>0 else dn)(a)+sg*.035; b=Vector((1.09*math.sin(a)*math.cos(e),-1.09*math.cos(a)*math.cos(e),1.09*math.sin(e))); l=ln*rg.uniform(.7,1.1)*(1-.35*abs(a)); o1=Vector((math.sin(a)*.75+rg.uniform(-.14,.14),-.85,sg*.12)); o2=Vector((math.sin(a)*1.0+rg.uniform(-.18,.18),-.45,sg*1.05)); hair([b,b+o1*l*.35,b+o1*l*.55+o2*l*.35,b+o1*l*.62+o2*l*.80],.0085 if sg>0 else .0055)
light('AREA',(-2.6,-3.4,2.9),(0,-1,0),190,(1,.86,.72),.9); light('AREA',(3.4,-2.6,-.4),(0,-1,0),70,(.45,.62,1),1.6); light('AREA',(.2,-5.5,-3.2),(0,-1,0),40,(.9,.75,.65),2.)
cam((0,-7.4,.05),(0,0,.02),118,(0,-.92,0),3.2)
shot('build/lo_eye.png' if lo else 'build/sp_eye.png')
