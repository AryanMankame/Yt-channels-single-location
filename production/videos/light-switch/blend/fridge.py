import sys; sys.path.insert(0,'blend'); from common import *
lo='lo' in sys.argv; S=start(270 if lo else 1080,480 if lo else 1920,24 if lo else 80); S.world.node_tree.nodes['Background'].inputs[0].default_value=(.004,.006,.014,1)
def box(x,y,z,sx,sy,sz,m,b=.004):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(scale=True); add(o,m)
    if b: q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=3
    return o
M=lambda n,c,r=.4,**k:mat(n,c,r,**k)[0]
wh=M('white',(.78,.80,.82),.35); st=M('steel',(.50,.52,.55),.28,Metallic=.9); inn=M('in',(.86,.88,.90),.4); wall=M('wall',(.30,.34,.36),.9); cab=M('cab',(.10,.17,.20),.5); top=M('top',(.42,.40,.37),.3); rub=M('rub',(.2,.2,.2),.7)
fl=wood('floor',(.07,.035,.016),(.22,.115,.055),.9,.13,.3); bpy.ops.mesh.primitive_plane_add(size=9); add(bpy.context.object,fl)
bpy.ops.mesh.primitive_plane_add(size=9,location=(0,.75,2),rotation=(math.pi/2,0,0)); add(bpy.context.object,wall)
# fridge body: open box
W,Dp,H=.64,.62,1.66; t=.045; y0=.40
box(-W/2+t/2,y0,H/2+.04,t,Dp,H,st); box(W/2-t/2,y0,H/2+.04,t,Dp,H,st); box(0,y0,H+.04-t/2,W,Dp,t,st); box(0,y0,.04+t/2,W,Dp,t,st); box(0,y0+Dp/2-t/2,H/2+.04,W,t,H,inn)
for s in(-1,1): box(s*(W/2-t-.002),y0,H/2+.04,.006,Dp-.02,H-2*t,inn,0)
gl=mat('glass',(.85,.95,.95),.05,Alpha=.35)[0]
for z in(.52,.82,1.12,1.40): box(0,y0+.02,z,W-2*t-.01,Dp-.12,.012,gl,.002); box(0,y0-Dp/2+.085,z,W-2*t-.01,.012,.02,wh,.002)
dr=mat('drawer',(.75,.88,.92),.15,Alpha=.55)[0]; box(-.135,y0-.02,.30,.25,.46,.22,dr,.01); box(.135,y0-.02,.30,.25,.46,.22,dr,.01)
# door, hinged right, open
bpy.ops.object.empty_add(location=(W/2,y0-Dp/2,0)); piv=bpy.context.object
dl=[box(W/2-W/2,y0-Dp/2-.035,H/2+.04,W,.06,H,st,.012),box(0,y0-Dp/2-.002,H/2+.04,W-.05,.012,H-.05,inn,.006)]
for z in(.35,.80,1.20): dl+= [box(0,y0-Dp/2+.05,z,W-.12,.10,.012,wh,.003),box(0,y0-Dp/2+.10,z+.05,W-.12,.008,.09,gl,.003)]
def cyl(x,y,z,r,h,m,smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=(x,y,z+h/2),vertices=48); o=bpy.context.object; add(o,m); bpy.ops.object.shade_smooth(); q=o.modifiers.new('b','BEVEL'); q.width=min(r*.3,.008); q.segments=3; return o
milk=M('milk',(.85,.86,.84),.3); bl=M('blue',(.05,.18,.45),.4); red=M('red',(.62,.05,.03),.3); gr=M('green',(.10,.32,.06),.45); ye=M('yel',(.80,.52,.05),.45); orr=M('or',(.85,.28,.03),.5); br=mat('bottle',(.10,.28,.12),.08,Alpha=.8)[0]
dl+=[cyl(-.18,y0-Dp/2+.05,.806,.036,.20,milk),cyl(-.18,y0-Dp/2+.05,1.006,.018,.03,bl),cyl(-.05,y0-Dp/2+.05,.806,.033,.17,br),cyl(-.05,y0-Dp/2+.05,.976,.013,.07,br),cyl(.09,y0-Dp/2+.05,.806,.035,.18,orr),cyl(-.12,y0-Dp/2+.05,1.206,.028,.10,red),cyl(.0,y0-Dp/2+.05,1.206,.03,.09,ye),cyl(.13,y0-Dp/2+.05,1.206,.028,.12,gr)]
for o in dl:
    o.parent=piv; o.matrix_parent_inverse=piv.matrix_world.inverted()
bpy.context.view_layer.update(); 
for o in dl: o.location.x+=0
piv.rotation_euler[2]=math.radians(112)
rg=np.random.default_rng(2)
def ball(x,y,z,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(x,y,z+r*.94),segments=32,ring_count=20); o=bpy.context.object; o.scale=(1,1,.94); add(o,m); bpy.ops.object.shade_smooth()
f=y0-.10
box(-.17,f,.526+.055,.16,.20,.11,M('b1',(.80,.62,.30),.6),.008); cyl(.0,f,.527,.055,.09,M('jar',(.45,.06,.03),.15)); cyl(.0,f,.617,.057,.018,milk); box(.17,f,.526+.035,.17,.22,.07,M('b2',(.15,.38,.42),.5),.012)
cyl(-.20,f,.827,.042,.21,milk); cyl(-.09,f,.827,.036,.16,ye); [ball(.05+(i%3)*.082,f-.04+(i//3)*.085,.826,.040,red if i%2 else gr) for i in range(6)]
bo=cyl(-.12,f,1.127,.10,.075,M('bowl',(.70,.72,.75),.25)); [ball(-.12+.05*math.cos(i*1.26),f+.05*math.sin(i*1.26),1.185,.034,orr) for i in range(5)]; box(.14,f,1.127+.045,.20,.17,.09,M('ch',(.85,.60,.12),.5),.006)
cyl(-.18,f,1.407,.035,.15,br); box(.05,f,1.407+.035,.22,.2,.07,M('b3',(.60,.12,.10),.5),.01)
[ball(-.135+rg.uniform(-.07,.07),y0-.12+rg.uniform(-.05,.05),.20+rg.uniform(0,.08),.036,gr) for _ in range(6)]; [ball(.135+rg.uniform(-.07,.07),y0-.12+rg.uniform(-.05,.05),.20+rg.uniform(0,.08),.036,orr) for _ in range(6)]
# cupboards
for s in(-1,): box(s*(W/2+.33),.42,.45,.62,.60,.88,cab,.006); box(s*(W/2+.33),.41,.905,.66,.64,.035,top,.006); box(s*(W/2+.33),.60,1.72,.62,.34,.66,cab,.006)
box(W/2+.42,.42,.45,.78,.60,.88,cab,.006); box(W/2+.42,.41,.905,.80,.64,.035,top,.006)
light('AREA',(0,.38,1.645),(0,.30,.2),15,(.86,.94,1),.42); light('AREA',(0,.12,1.0),(0,-2,.4),8,(.82,.92,1),.5); light('AREA',(0,.62,.75),(0,-1,.7),5,(.88,.95,1),.5); light('AREA',(-2.2,-1.6,2.2),(0,.3,.8),10,(.30,.42,.85),1.); 
cam((-.42,-2.75,1.18),(.08,.3,.90),44,(0,.15,1.),4.)
shot('build/lo_fridge.png' if lo else 'build/tall_fridge.png')
