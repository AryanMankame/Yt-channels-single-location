import bpy,math,sys,numpy as np; sys.path.insert(0,'blend')
from mathutils import Vector
def start(w=1600,h=900,spp=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.threads_mode='FIXED'; s.render.threads=2; s.view_settings.view_transform='AgX'; s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.012,.016,.03,1); return s
def mat(n,col=(.8,.8,.8),rough=.5,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m,m.node_tree,b
def add(o,m): o.data.materials.append(m); return o
def mesh(n,V,F,m=None,smooth=True):
    d=bpy.data.meshes.new(n); d.from_pydata([tuple(map(float,v)) for v in V],[],F); d.update(); o=bpy.data.objects.new(n,d); bpy.context.scene.collection.objects.link(o)
    if smooth: d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
    return add(o,m) if m else o
def light(kind,loc,to,e,col=(1,1,1),size=1.):
    l=bpy.data.lights.new('l',kind); l.energy=e; l.color=col
    if kind=='AREA': l.size=size
    o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def cam(loc,to,lens,focus=None,f=2.8):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s=bpy.context.scene; s.collection.objects.link(o); s.camera=o
    if focus: c.dof.use_dof=True; c.dof.focus_distance=(Vector(focus)-Vector(loc)).length; c.dof.aperture_fstop=f
    return o
def wood(n,a,b,scale=1.,plank=0,rough=.42):
    m,t,p=mat(n,rough=rough); N,L=t.nodes,t.links; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.4*scale,16*scale,5*scale); L.new(tc.outputs['Object'],mp.inputs[0])
    z=N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=2.2; z.inputs['Detail'].default_value=9; z.inputs['Distortion'].default_value=1.1; L.new(mp.outputs[0],z.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.68; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].color=(*b,1); L.new(z.outputs[0],r.inputs[0]); out=r.outputs[0]
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.18; bp.inputs['Distance'].default_value=.002; L.new(z.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal'])
    if plank:
        k=N.new('ShaderNodeTexBrick'); k.inputs['Scale'].default_value=1; k.inputs['Brick Width'].default_value=1.3; k.inputs['Row Height'].default_value=plank; k.inputs['Mortar Size'].default_value=.0022; k.inputs['Color1'].default_value=(1,1,1,1); k.inputs['Color2'].default_value=(.62,.58,.55,1); k.inputs['Mortar'].default_value=(.08,.05,.03,1); L.new(tc.outputs['Object'],k.inputs['Vector']); mx=N.new('ShaderNodeMixRGB'); mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; L.new(out,mx.inputs[1]); L.new(k.outputs[0],mx.inputs[2]); out=mx.outputs[0]
    L.new(out,p.inputs['Base Color']); return m
def shot(p,exr=False):
    s=bpy.context.scene; s.render.image_settings.file_format='PNG'; s.render.filepath=p; bpy.ops.render.render(write_still=True)
