import sys; sys.path.insert(0,'blend'); from common import *
OFF=0
what=sys.argv[1]; lo='lo' in sys.argv; A='../older-than-earth/assets/'; k=.25 if lo else 1
S=start(int(1080*k),int(1920*k),20 if lo else 72); S.render.film_transparent=True; S.world.node_tree.nodes['Background'].inputs[1].default_value=0 if what!='house' else .9; S.render.image_settings.color_mode='RGBA'
def tex(N,p,cs='sRGB'): t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(bpy.path.abspath(__import__('os').path.abspath(p))); t.image.colorspace_settings.name=cs; return t
def sphere(r,m,rot=(0,0,0),loc=(0,0,0)): bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=256,ring_count=128,location=loc,rotation=rot); o=bpy.context.object; bpy.ops.object.shade_smooth(); return add(o,m)
if what=='earth':
    m,t,b=mat('e',rough=.6); N,L=t.nodes,t.links; d=tex(N,A+'day.jpg'); c=tex(N,A+'city.jpg'); L.new(d.outputs[0],b.inputs['Base Color']); g=N.new('ShaderNodeMixRGB'); g.blend_type='MULTIPLY'; g.inputs[0].default_value=1; g.inputs[2].default_value=(1,.68,.34,1); pw=N.new('ShaderNodeGamma'); pw.inputs[1].default_value=1.45; L.new(c.outputs[0],pw.inputs[0]); L.new(pw.outputs[0],g.inputs[1]); L.new(g.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=34
    from mathutils import Matrix
    off=float(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2]!='lo' else OFF
    la,ln=math.radians(24),math.radians(78+off); p=Vector((math.cos(la)*math.cos(ln),math.cos(la)*math.sin(ln),math.sin(la))); tgt=Vector((0,-.42,.91)).normalized()
    up=Vector((0,0,1)); e1=(up-p*up.dot(p)).normalized(); e2=p.cross(e1); f1=(Vector((0,1,0))-tgt*tgt.y).normalized(); f2=tgt.cross(f1); Ra=Matrix((e1,e2,p)).transposed(); Rb=Matrix((f1,f2,tgt)).transposed(); R4=(Rb@Ra.transposed()).to_4x4()
    o=sphere(1,m); o.matrix_world=R4
    cm,ct,cb=mat('c',(1,1,1),1.); cl=tex(ct.nodes,A+'clouds.jpg','Non-Color'); q=ct.nodes.new('ShaderNodeMath'); q.operation='MULTIPLY'; q.inputs[1].default_value=.22; ct.links.new(cl.outputs[0],q.inputs[0]); ct.links.new(q.outputs[0],cb.inputs['Alpha']); c2=sphere(1.004,cm); c2.matrix_world=R4
    sun=light('SUN',(0,0,0),(0,0,-1),.05,(.5,.7,1)); sun.data.energy=.05; s2=light('SUN',(-.2,1.6,-.12),(0,0,0),3.0,(.75,.87,1)); 
    cam((0,-1.75,1.30),(0,.0,1.13),40)
if what=='neptune':
    m,t,b=mat('n',rough=.8); N,L=t.nodes,t.links; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.55,.55,5.5); L.new(tc.outputs['Object'],mp.inputs[0]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.7; n.inputs['Detail'].default_value=8; n.inputs['Distortion'].default_value=.5; L.new(mp.outputs[0],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.30; e[0].color=(.035,.13,.42,1); e[1].position=.75; e[1].color=(.30,.55,.88,1); x=e.new(.52); x.color=(.10,.30,.72,1); L.new(n.outputs[0],r.inputs[0])
    mp2=N.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value=(1.2,1.2,14); L.new(tc.outputs['Object'],mp2.inputs[0]); w=N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=2.4; w.inputs['Detail'].default_value=10; L.new(mp2.outputs[0],w.inputs['Vector']); wr=N.new('ShaderNodeValToRGB'); wr.color_ramp.elements[0].position=.64; wr.color_ramp.elements[1].position=.80; L.new(w.outputs[0],wr.inputs[0]); mx=N.new('ShaderNodeMixRGB'); L.new(wr.outputs[0],mx.inputs[0]); mx.inputs[2].default_value=(.75,.88,1,1); L.new(r.outputs[0],mx.inputs[1]); L.new(mx.outputs[0],b.inputs['Base Color'])
    sphere(1,m,(math.radians(18),math.radians(24),0)); light('SUN',(-3,-2.2,1.4),(0,0,0),3.6,(1,.97,.92)); light('SUN',(3,1,-1),(0,0,0),.10,(.3,.5,1)); cam((0,-7.2,0),(0,0,.12),66)
if what=='house':
    S.world.node_tree.nodes['Background'].inputs[0].default_value=(.035,.055,.13,1); M=lambda n,c,r=.8,**q:mat(n,c,r,**q)[0]
    def box(x,y,z,sx,sy,sz,m,b=.0): bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(scale=True); add(o,m); return o
    wl,wt,wb=mat('wall',(.42,.38,.33),.9); N,L=wt.nodes,wt.links; bt=N.new('ShaderNodeTexBrick'); tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0); L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],bt.inputs['Vector']); bt.inputs['Scale'].default_value=1; bt.inputs['Brick Width'].default_value=.24; bt.inputs['Row Height'].default_value=.08; bt.inputs['Mortar Size'].default_value=.007; bt.inputs['Color1'].default_value=(.36,.20,.14,1); bt.inputs['Color2'].default_value=(.24,.13,.10,1); bt.inputs['Mortar'].default_value=(.30,.28,.26,1); L.new(bt.outputs[0],wb.inputs['Base Color'])
    rf,rt,rb=mat('roof',(.06,.065,.08),.8); N,L=rt.nodes,rt.links; bt=N.new('ShaderNodeTexBrick'); tc=N.new('ShaderNodeTexCoord'); L.new(tc.outputs['UV'],bt.inputs['Vector']); bt.inputs['Scale'].default_value=1; bt.inputs['Brick Width'].default_value=.035; bt.inputs['Row Height'].default_value=.045; bt.inputs['Mortar Size'].default_value=.0022; bt.inputs['Color1'].default_value=(.085,.09,.11,1); bt.inputs['Color2'].default_value=(.045,.05,.065,1); bt.inputs['Mortar'].default_value=(.01,.01,.014,1); L.new(bt.outputs[0],rb.inputs['Base Color'])
    wo=M('wood',(.62,.60,.56),.5)
    # front wall with a window hole (y=0 is the front), gable
    wx,wz,ww,wh=0,3.05,1.25,1.25; HW=2.4; e0=3.9
    box(-(HW+ww/2)/2,0,e0/2,HW-ww/2,.2,e0,wl); box((HW+ww/2)/2,0,e0/2,HW-ww/2,.2,e0,wl); box(0,0,(wz-wh/2)/2,ww,.2,wz-wh/2,wl); box(0,0,(wz+wh/2+e0)/2,ww,.2,e0-wz-wh/2,wl)
    ap=5.9; mesh('g',[(-HW,-.1,e0),(HW,-.1,e0),(0,-.1,ap),(-HW,.1,e0),(HW,.1,e0),(0,.1,ap)],[[0,1,2],[3,5,4],[0,2,5,3],[1,4,5,2]],wl,False)
    for s in(-1,1):
        o=mesh('r',[(s*(HW+.42),-.55,e0-.35),(s*(HW+.42),5,e0-.35),(0,5,ap+.12),(0,-.55,ap+.12)],[[0,1,2,3] if s>0 else [3,2,1,0]],rf,False); uv=o.data.uv_layers.new(); 
        for lp,c in zip(o.data.loops,[(0,0),(1,0),(1,1),(0,1)] if s>0 else [(0,1),(1,1),(1,0),(0,0)]): uv.data[lp.index].uv=c
        q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.12
        box(s*HW,2.4,e0/2,.2,4.8,e0,wl)
    box(1.35,1.2,5.6,.5,.5,1.5,wl)
    for x in(-ww/2,0,ww/2): box(x,-.06,wz,.07,.12,wh+.07,wo)
    for z in(wz-wh/2,wz,wz+wh/2): box(0,-.06,z,ww+.07,.12,.07,wo)
    box(0,-.18,wz-wh/2-.06,ww+.3,.34,.07,wo)
    # warm room behind
    rm=M('room',(.80,.62,.42),.9); box(0,2.2,wz,3.4,.1,2.4,rm); box(-1.7,1.1,wz,.1,2.2,2.4,rm); box(1.7,1.1,wz,.1,2.2,2.4,rm); box(0,1.1,wz+1.2,3.4,2.2,.1,rm); box(0,1.1,wz-1.05,3.4,2.2,.1,rm)
    lm=bpy.data.materials.new('l'); lm.use_nodes=True; nt=lm.node_tree; nt.nodes.clear(); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(1,.72,.38,1); em.inputs[1].default_value=26; ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0],ou.inputs[0]); bpy.ops.mesh.primitive_uv_sphere_add(radius=.13,location=(.05,1.0,wz+.28)); add(bpy.context.object,lm); box(.05,1.0,wz+.8,.02,.02,.8,M('cord',(.05,.05,.05)))
    # cot silhouette by the window
    dk=M('dk',(.30,.17,.09),.6); box(-.05,.75,wz-.62,.95,.05,.05,dk); box(-.05,.75,wz-.32,.95,.05,.05,dk)
    for i in range(8): box(-.50+i*.13,.75,wz-.47,.022,.03,.30,dk)
    light('POINT',(.05,.9,wz+.05),(0,0,0),170,(1,.72,.40)); light('SUN',(4,-7,6),(0,0,0),.55,(.42,.58,1))
    gm,gt,gb=mat('snow',(.55,.62,.75),.85); N,L=gt.nodes,gt.links; n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.4; n.inputs['Detail'].default_value=8; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.12; L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],gb.inputs['Normal']); bpy.ops.mesh.primitive_plane_add(size=60); add(bpy.context.object,gm)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1); tr=M('tree',(.03,.055,.045),.95); bpy.data.objects.remove(bpy.context.object); rg=np.random.default_rng(4)
    for x,y,h in((-4.6,2.5,6.2),(-6.4,6,7.5),(4.9,3.4,6.8),(6.8,7,7.2),(-3.7,5.5,5)):
        for i in range(9): z=h*(.12+.1*i); r=h*.24*(1-i/9.5); bpy.ops.mesh.primitive_cone_add(vertices=22,radius1=r,radius2=r*.15,depth=h*.2,location=(x+rg.uniform(-.05,.05),y,z),rotation=(0,0,rg.random()*3)); o=bpy.context.object; [setattr(v,'co',v.co*(1+rg.uniform(-.10,.10))) for v in o.data.vertices]; add(o,tr)
    o=cam((-1.7,-9.6,1.75),(.05,0,4.25),36)
    from bpy_extras.object_utils import world_to_camera_view as wc; bpy.context.view_layer.update(); q=wc(S,o,Vector((0,0,wz))); print('WINDOW',round(q.x*1080),round(1920-q.y*1920))
shot('build/'+('lo_' if lo else 'sp_')+what+'.png')
