import sys; sys.path.insert(0,'blend'); from common import *; import human as hu
from bpy_extras.object_utils import world_to_camera_view as wc
lo=len(sys.argv)>1 and sys.argv[1]=='lo'; TALL='tall' in sys.argv; S=start(1080,1920,70) if TALL else start(960 if lo else 1920,540 if lo else 1080,24 if lo else 110)
V,F,J=hu.load(); Q=lambda P:np.stack([P[:,0],-P[:,2],P[:,1]],1)
b,bf=hu.sub(V,F,['body']); b=b.copy(); 
sk,st,sb=mat('skin',(.50,.30,.21),.48,Subsurface_Weight=.25,Subsurface_Scale=.02); sb.inputs['Subsurface Radius'].default_value=(1,.35,.18); N,L=st.nodes,st.links
nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9; nz.inputs['Detail'].default_value=8; tc=N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'],nz.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.72; r.color_ramp.elements[0].color=(.36,.19,.125,1); r.color_ramp.elements[1].color=(.56,.35,.25,1); L.new(nz.outputs[0],r.inputs[0]); L.new(r.outputs[0],sb.inputs['Base Color'])
vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=420; L.new(tc.outputs['Object'],vo.inputs['Vector']); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.0006; L.new(vo.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],sb.inputs['Normal'])
low=[f for f in bf if max(b[i][1] for i in f)<.40]; ob=mesh('feet',Q(b),low,sk); m=ob.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=2
# pyjama trousers: tubes around each leg with folds
pj,pt,pb=mat('pj',(.12,.17,.27),.92,Sheen_Weight=.12); N,L=pt.nodes,pt.links; tc=N.new('ShaderNodeTexCoord'); wv=N.new('ShaderNodeTexWave'); wv.bands_direction='X'; wv.inputs['Scale'].default_value=14; wv.inputs['Distortion'].default_value=.4; L.new(tc.outputs['UV'],wv.inputs['Vector'])
rg=np.random.default_rng(4)
for s,k in((1,'l'),(-1,'r')):
    n=160; ys=np.linspace(.105,.95,150); P=[]
    hip=J[f'{k}-upper-leg'] if f'{k}-upper-leg' in J else np.array([s*.10,.92,.0]); kn=J[f'{k}-knee']; an=J[f'{k}-ankle']; ph=rg.random(8)*6
    for y in ys:
        t=np.clip((y-an[1])/(kn[1]-an[1]),0,1); c=an+(kn-an)*t if y<kn[1] else kn+(hip-kn)*(y-kn[1])/(hip[1]-kn[1]); rad=np.interp(y,[.10,.18,.30,.42,.52,.7,.95],[.083,.082,.084,.088,.090,.098,.112])
        for i in range(n):
            a=2*np.pi*i/n; stk=np.exp(-((y-.16)/.075)**2); kne=np.exp(-((y-kn[1])/.09)**2)
            f=.0075*stk*np.sin(y*150+2.2*np.sin(a*1+ph[0])+ph[1])*(.6+.4*np.sin(a*2+ph[2]))+.0035*kne*np.sin(y*95+2.5*np.sin(a+ph[3]))+.0045*np.sin(a*3+ph[4]+y*7)+.003*np.sin(a*5+ph[5]-y*13)+.002*np.sin(a*9+ph[6]+y*21)
            P.append([c[0]+(rad+f)*np.cos(a),y-.010*np.sin(a*2+ph[7])*np.exp(-(y-.105)/.04),c[2]+(rad*1.04+f)*np.sin(a)+.006])
    f=[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(len(ys)-1) for i in range(n)]; o=mesh('p'+k,Q(np.array(P)),f,pj); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0035; m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=1
nn=N.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value=900; L.new(tc.outputs['Object'],nn.inputs['Vector']); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.0008; L.new(nn.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],pb.inputs['Normal'])
fl=wood('floor',(.11,.050,.022),(.33,.175,.085),.9,.13,.36); bpy.ops.mesh.primitive_plane_add(size=6); add(bpy.context.object,fl)
wl,_,_=mat('wall',(.52,.46,.38),.95); bpy.ops.mesh.primitive_plane_add(size=7,location=(0,2.3,1.5),rotation=(math.pi/2,0,0)); add(bpy.context.object,wl)
sk2,_,_=mat('skirting',(.75,.72,.66),.5); bpy.ops.mesh.primitive_cube_add(size=1,location=(0,2.28,.05)); o=bpy.context.object; o.scale=(7,.03,.10); add(o,sk2)
rgm,_,_=mat('rug',(.42,.14,.09),1.); bpy.ops.mesh.primitive_cube_add(size=1,location=(.95,1.5,.006)); o=bpy.context.object; o.scale=(1.6,.9,.012); add(o,rgm)
bdm=wood('bedw',(.10,.045,.02),(.30,.15,.07),1.); bpy.ops.mesh.primitive_cube_add(size=1,location=(-1.25,1.55,.22)); o=bpy.context.object; o.scale=(1.3,1.2,.28); add(o,bdm); shm,_,_=mat('blk',(.10,.22,.36),.95); bpy.ops.mesh.primitive_cube_add(size=1,location=(-1.25,1.55,.45)); o=bpy.context.object; o.scale=(1.34,1.24,.22); o.modifiers.new('b','BEVEL').width=.06; add(o,shm)
light('AREA',(1.3,.3,1.9),(0,0,.3),24,(1,.78,.52),.35); light('AREA',(-1.4,-1.2,1.1),(0,0,.3),9,(.55,.68,1),.9); light('AREA',(.2,1.6,2.0),(0,2.3,.8),24,(1,.74,.48),.5)
o=cam((.42,-1.66,.36),(.30,0,.272),46,(.30,-.14,.3),2.4); 
if TALL: o=cam((.50,-1.75,.36),(.30,0,.285),68,(.30,-.14,.3),2.4)
bpy.context.view_layer.update(); pj2=lambda p:(round(wc(S,o,Vector(p)).x*1920,1),round(1080-wc(S,o,Vector(p)).y*1080,1)); ky=J['l-knee'][1]; print('GRAIN top',pj2((.44,-.14,ky)),'floor',pj2((.44,-.14,.0)),'knee',pj2((.15,-.05,ky)),'knee h',ky)
if TALL:
    from bpy_extras.object_utils import world_to_camera_view as wc2
    q2=lambda p:(round(wc2(S,o,Vector(p)).x*1080,1),round(1920-wc2(S,o,Vector(p)).y*1920,1)); print('TALLGRAIN',q2((.44,-.14,ky)),q2((.44,-.14,0)))
shot('build/tall_legs.png' if TALL else 'build/lo_legs.png' if lo else 'build/legs.png')
