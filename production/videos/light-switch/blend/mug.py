import sys; sys.path.insert(0,'blend'); from common import *
lo=len(sys.argv)>1 and sys.argv[1]=='lo'
TALL='tall' in sys.argv  # 9:16 for Shorts
S=start(1134,2016,80) if TALL else start(960 if lo else 2016,540 if lo else 1134,24 if lo else 110)
def lathe(prof,n=128):
    V=[(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z) for r,z in prof for i in range(n)]; F=[[a*n+i,a*n+(i+1)%n,(a+1)*n+(i+1)%n,(a+1)*n+i] for a in range(len(prof)-1) for i in range(n)]; return V,F
prof=[(.0005,.0035),(.024,.0035),(.027,.0),(.031,.0),(.034,.003),(.0385,.010),(.0408,.022),(.0415,.045),(.0415,.072),(.0418,.090),(.0415,.0925),(.0405,.0935),(.0392,.0925),(.0385,.090),(.0380,.070),(.0378,.030),(.034,.012),(.026,.0075),(.0005,.007)]
cer,ct,cb=mat('ceramic',(.62,.66,.66),.22,Coat_Weight=.6,Coat_Roughness=.06); 
N,L=ct.nodes,ct.links; tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sx.inputs[0]); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=60; nz.inputs['Detail'].default_value=6; L.new(tc.outputs['Object'],nz.inputs['Vector'])
ma=N.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=.012; L.new(nz.outputs[0],ma.inputs[0]); L.new(sx.outputs[2],ma.inputs[2]); rp=N.new('ShaderNodeValToRGB'); e=rp.color_ramp.elements; e[0].position=.026; e[0].color=(.33,.20,.12,1); e[1].position=.031; e[1].color=(.10,.20,.24,1); q=e.new(.075); q.color=(.13,.26,.30,1); q=e.new(.098); q.color=(.45,.40,.30,1); L.new(ma.outputs[0],rp.inputs[0]); L.new(rp.outputs[0],cb.inputs['Base Color'])
bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.0006; L.new(nz.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],cb.inputs['Normal'])
V,F=lathe(prof); mug=mesh('mug',V,F,cer); s=mug.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2
# handle
cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0052; cu.bevel_resolution=8; cu.resolution_u=24; sp=cu.splines.new('BEZIER'); P=[(.0395,.076),(.062,.074),(.0685,.050),(.057,.026),(.039,.021)]; sp.bezier_points.add(len(P)-1)
for b,(x,z) in zip(sp.bezier_points,P): b.co=(x,0,z); b.handle_left_type=b.handle_right_type='AUTO'
h=bpy.data.objects.new('h',cu); S.collection.objects.link(h); add(h,cer); h.scale=(1,1.35,1)
cof,_,_=mat('coffee',(.035,.012,.004),.06); V,F=lathe([(.0002,.0803),(.03,.0803),(.0365,.0804),(.0383,.0812)]); mesh('coffee',V,F,cof)
rot=math.radians(-38)
for o in(mug,h): o.rotation_euler[2]=rot
tb=wood('table',(.075,.032,.014),(.27,.135,.06),2.2); bpy.ops.mesh.primitive_plane_add(size=1); t=bpy.context.object; t.scale=(1.6,.9,1); t.location=(0,.18,0); add(t,tb)
# saucer-side things: spoon-free, a folded book behind, soft background lights
bk,_,_=mat('book',(.20,.045,.03),.6); bpy.ops.mesh.primitive_cube_add(size=1,location=(-.17,.17,.012)); b=bpy.context.object; b.scale=(.19,.13,.024); b.rotation_euler[2]=.35; add(b,bk); b.modifiers.new('b','BEVEL').width=.002
pg,_,_=mat('pg',(.75,.70,.58),.8); bpy.ops.mesh.primitive_cube_add(size=1,location=(-.168,.168,.012)); b=bpy.context.object; b.scale=(.191,.126,.019); b.rotation_euler[2]=.35; add(b,pg)
wl,_,_=mat('wall',(.17,.14,.13),.9); bpy.ops.mesh.primitive_plane_add(size=4,location=(0,1.5,.5),rotation=(math.pi/2,0,0)); add(bpy.context.object,wl)
for x,y,z,c,k in((-.42,1.2,.36,(1,.55,.22),26),(.30,1.35,.42,(1,.62,.30),18),(.62,1.1,.22,(1,.5,.2),14),(-.12,1.4,.5,(.45,.6,1),8)):
    m=bpy.data.materials.new('e'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); em.inputs[1].default_value=k; ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0],ou.inputs[0]); bpy.ops.mesh.primitive_uv_sphere_add(radius=.012,location=(x,y,z)); add(bpy.context.object,m)
light('AREA',(-.45,.10,.42),(0,0,.05),7.5,(1,.76,.50),.22); light('AREA',(.5,.45,.35),(0,0,.06),3.2,(.50,.66,1),.25); light('AREA',(.1,-.6,.5),(0,0,.04),1.0,(1,.9,.8),.5)
cam((.02,-.42,.165),(.006,.02,.0475),52,(0,-.035,.06),4.0)
if TALL: cam((.02,-.47,.215),(.006,.02,.062),40,(0,-.035,.06),4.0)
P='build/tall_' if TALL else 'build/lo_' if lo else 'build/'
if 'heat' not in sys.argv: shot(P+'mug_day.png')
# the same picture as temperatures (red = degrees/100)
def temp(o,build):
    m=bpy.data.materials.new('t'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); em=nt.nodes.new('ShaderNodeEmission'); ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0],ou.inputs[0]); build(nt,em); o.data.materials.clear(); o.data.materials.append(m)
def const(v): return lambda nt,em: em.inputs[0].default_value.__setitem__(slice(0,4),(v,v,v,1))
def ramp(axis,pts,fr):
    def f(nt,em):
        g=nt.nodes.new('ShaderNodeNewGeometry'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'],sx.inputs[0]); src=sx.outputs[2]
        if axis=='r':
            v=nt.nodes.new('ShaderNodeVectorMath'); v.operation='LENGTH'; nt.links.new(g.outputs['Position'],v.inputs[0]); src=v.outputs['Value']
        mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=fr[0]; mr.inputs['From Max'].default_value=fr[1]; nt.links.new(src,mr.inputs[0]); r=nt.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
        for i,(p,q) in enumerate(pts): k=e[i] if i<2 else e.new(p); k.position=p; k.color=(q,q,q,1)
        nt.links.new(mr.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],em.inputs[0])
    return f
for o in list(S.objects):
    if o.type=='LIGHT': o.data.energy=0
    if o.type in('MESH','CURVE'): temp(o,const(.215))
S.world.node_tree.nodes['Background'].inputs[0].default_value=(.21,.21,.21,1)
temp(mug,ramp('z',[(0,.40),(1,.40),(.12,.47),(.80,.545),(.90,.46)],(0,.0935))); temp(bpy.data.objects['coffee'],const(.635)); temp(t,ramp('r',[(0,.38),(1,.215),(.28,.31),(.45,.24)],(.02,.16)))
def hand(nt,em):
    g=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Object'],sx.inputs[0]); mr=nt.nodes.new('ShaderNodeMapRange'); [mr.inputs[k].__setattr__('default_value',v) for k,v in(('From Min',.040),('From Max',.066),('To Min',.47),('To Max',.31))]; nt.links.new(sx.outputs[0],mr.inputs[0]); nt.links.new(mr.outputs[0],em.inputs[0])
temp(h,hand); S.view_settings.view_transform='Raw'; S.cycles.samples=32; S.render.image_settings.color_depth='16'; shot(P+'mug_heat.png')
