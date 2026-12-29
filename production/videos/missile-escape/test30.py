"""30-second look test: blueprint -> flight path -> maths. python3 test30.py [t1 t2 ...] for stills."""
import sys, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
W,H,S,FPS,DUR=1280,720,1.5,30,33.0
BW,BH=int(W*S),int(H*S)
D='/usr/share/fonts/truetype/dejavu/'
def font(n,f='DejaVuSansMono.ttf'): return ImageFont.truetype(D+f,int(n*S))
F_S,F_M,F_B=font(18),font(26),font(44,'DejaVuSerif-Bold.ttf')
rng=np.random.default_rng(7)
def ease(x): x=min(max(x,0),1); return x*x*(3-2*x)
def mix(a,b,u): return tuple(int(p+(q-p)*u) for p,q in zip(a,b))
def V(*a): return np.array(a,float)
def unit(v): return v/(np.linalg.norm(v)+1e-9)
# ---- outer shapes only (+x = nose)
def body(xs,rs,n=14,sq=1.0):
    V_=[(x,r*sq*math.sin(a),r*math.cos(a)) for x,r in zip(xs,rs) for a in np.linspace(0,2*math.pi,n,endpoint=False)]
    F=[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(len(xs)-1) for j in range(n)]
    return [np.array([V_[k] for k in f]) for f in F]
def plate(p): return [np.array(p,float)]
def jet():
    F=body([3.6,2.7,1.6,0,-2,-2.9],[.01,.22,.42,.48,.40,.26],14,.72)
    for s in (1,-1):
        F+=plate([(1.3,0,.35*s),(-.9,0,2.5*s),(-1.5,0,2.5*s),(-1.3,0,.4*s)])
        F+=plate([(-1.8,0,.35*s),(-2.8,0,1.35*s),(-3.2,0,1.35*s),(-2.8,0,.3*s)])
        F+=plate([(-1.5,.3,.3*s),(-2.7,1.35,.65*s),(-3.1,1.35,.65*s),(-2.6,.3,.3*s)])
    F+=body([2.1,1.5,.9],[.01,.2,.01],10,.6) and [f+V(0,.3,0) for f in body([2.1,1.5,.7],[.01,.22,.01],10,.8)]
    return F
def missile():
    F=body([1.8,1.4,-1.6],[.02,.14,.14],10)
    for a in (0,.5,1,1.5):
        c,s=math.cos(a*math.pi),math.sin(a*math.pi)
        F+=plate([(-1.0,.13*s,.13*c),(-1.5,.55*s,.55*c),(-1.7,.55*s,.55*c),(-1.6,.13*s,.13*c)])
    return F
JET,MIS=jet(),missile()
def place(F,pos,fwd,roll=0,k=1.0):
    f=unit(fwd); r=unit(np.cross(f,V(0,1,0))); u=np.cross(r,f)
    c,s=math.cos(roll),math.sin(roll); u,r=u*c+r*s,r*c-u*s
    M=np.stack([f,u,r],1)*k
    return [p@M.T+pos for p in F]
class Cam:
    def __init__(s,eye,at,fov=42):
        s.e=eye; s.f=unit(at-eye); s.r=unit(np.cross(s.f,V(0,1,0.0001))); s.u=np.cross(s.r,s.f); s.k=BW/2/math.tan(math.radians(fov)/2)
    def p(s,P):
        q=P-s.e; z=q@s.f
        if np.min(z)<.3: return None
        return np.stack([BW/2+s.k*(q@s.r)/z, BH/2-s.k*(q@s.u)/z],-1)
LIGHT=unit(V(-.4,.8,.5))
def draw(d,cam,faces,base,edge=None,alpha=1.0,solid=1.0):
    for f in sorted(faces,key=lambda f:-np.linalg.norm(f.mean(0)-cam.e)):
        s=cam.p(f)
        if s is None: continue
        n=unit(np.cross(f[1]-f[0],f[2]-f[0])); sh=.25+.75*abs(n@LIGHT)
        pts=[tuple(x) for x in s]
        if solid>0: d.polygon(pts,fill=tuple(int(c*sh) for c in base)+(int(255*solid*alpha),))
        if edge: d.line(pts+[pts[0]],fill=edge+(int(255*alpha),),width=2)
def seg(d,cam,a,b,col,w=2,a_=255):
    s=cam.p(np.array([a,b]))
    if s is not None: d.line([tuple(s[0]),tuple(s[1])],fill=col+(a_,),width=int(w*S))
def text(d,x,y,t,f,col=(255,255,255),a=1.0,anchor='mm'):
    if a>0: d.text((x*S,y*S),t,font=f,fill=col+(int(255*a),),anchor=anchor)
def fin(img,glow=True):
    if glow:
        g=img.point(lambda v:max(0,v-120)*2).resize((BW//6,BH//6)).filter(ImageFilter.GaussianBlur(5)).resize((BW,BH))
        img=ImageChops.screen(img,g)
    return img.resize((W,H),Image.LANCZOS)
# ---- scene 1: blueprint -> solid
noise=rng.normal(0,5,(BH,BW,1))
BLUE=Image.fromarray(np.clip(V(18,58,112)+noise,0,255).astype(np.uint8))
def blueprint(t):
    img=BLUE.copy(); d=ImageDraw.Draw(img,'RGBA')
    for x in range(0,W,40): d.line([(x*S,0),(x*S,BH)],fill=(255,255,255,45 if x%200==0 else 20))
    for y in range(0,H,40): d.line([(0,y*S),(BW,y*S)],fill=(255,255,255,45 if y%200==0 else 20))
    d.rectangle([28*S,28*S,(W-28)*S,(H-28)*S],outline=(235,245,255,200),width=3)
    d.rectangle([880*S,590*S,(W-28)*S,(H-28)*S],outline=(235,245,255,200),width=2)
    text(d,900,620,'HOW DO YOU ESCAPE IT?',F_S,anchor='lm'); text(d,900,655,'SHEET 1  ·  THE TARGET',F_S,anchor='lm')
    lift=ease((t-2.4)/2.6); el=math.radians(89-64*lift); az=math.radians(-90+50*lift+4*t*lift)
    cam=Cam(V(math.cos(el)*math.cos(az),math.sin(el),math.cos(el)*math.sin(az)*-1)*(19-6*lift),V(0,0,0),38)
    faces=place(JET,V(0,0,0),V(1,0,0)); n=int(len(faces)*ease(t/2.2))
    draw(d,cam,faces[:n],(150,185,225),(235,245,255),solid=ease((t-3.6)/2))
    a=ease((t-1.6)/.8)*(1-lift)
    for x,y0,y1,l in ((300,170,550,'WINGSPAN'),):
        d.line([(x*S,y0*S),(x*S,y1*S)],fill=(255,255,255,int(220*a)),width=2); text(d,x-14,360,l,F_S,a=a,anchor='rm')
    return fin(img,False)
# ---- scene 2 and 3: flight
STAR=rng.normal(0,1,(900,3)); STAR/=np.linalg.norm(STAR,axis=1)[:,None]; STAR[:,1]=np.abs(STAR[:,1])*1.2-.35
DUST=rng.uniform(-60,60,(500,3))
def sky(cam):
    y=np.linspace(0,1,BH)[:,None,None]; img=Image.fromarray(np.broadcast_to(V(3,6,18)*(1-y)+V(22,34,66)*y,(BH,BW,3)).astype(np.uint8).copy())
    d=ImageDraw.Draw(img,'RGBA')
    for i,v in enumerate(STAR):
        s=cam.p(cam.e+v*500)
        if s is not None and 0<s[0]<BW and 0<s[1]<BH:
            r=1+(i%17==0); d.ellipse([s[0]-r,s[1]-r,s[0]+r,s[1]+r],fill=(220,230,255,60+i*7%180))
    return img,d
def flame(d,cam,tail,fwd,size,t):
    for i in range(34):
        p=tail-unit(fwd)*(i*size*.22); s=cam.p(p)
        if s is None: continue
        r=cam.k*size*(.42-i*.011)*(1+.12*math.sin(t*40+i))/max((p-cam.e)@cam.f,.5)
        d.ellipse([s[0]-r,s[1]-r,s[0]+r,s[1]+r],fill=mix((255,240,200),(255,90,30),i/33)+(int(170*(1-i/34)),))
def path(t):
    p=V(0,0,0.0); h=0.0; dt=.05; x=6.4
    while x<t:
        h+=dt*.42*ease((x-17.0)/1.5)*(1-ease((x-22.0)/1.0)); p=p+V(math.cos(h),0,math.sin(h))*24*dt; x+=dt
    return p+V(math.cos(h),0,math.sin(h))*24*(t-x)
def flight(t):
    jp=path(t); jf=unit(path(t+.1)-jp); side=unit(np.cross(jf,V(0,1,0)))
    gap=80-66*ease((t-6.4)/15)
    past=path(t-.55); mp=past-unit(path(t-.45)-past)*(gap-13)+side*math.sin(t*.7)*.6
    mf=unit(path(t+.5)-mp)
    u=ease((t-9)/3); v=ease((t-12.4)/2.5); top=ease((t-16.3)/3)
    ph=math.radians(28+132*u); eye=jp+(jf*math.cos(ph)+side*math.sin(ph))*16+V(0,3.5,0)
    eye=eye*(1-v)+(mp-mf*11+side*2.4+V(0,1.9,0))*v
    at=jp*(1-v*.35)+mp*v*.35
    eye=eye*(1-top)+((jp+mp)/2+V(-6,34,16))*top; at=at*(1-top)+(jp+mp)/2*top
    cam=Cam(eye,at,46); img,d=sky(cam)
    for q in DUST:
        q=jp+((q-jp+60)%120-60); seg(d,cam,q,q-jf*1.6,(170,190,230),1,70)
    for k in range(40):
        seg(d,cam,path(t-k*.05)-jf*2.8*0,path(t-(k+1)*.05),(150,200,255),1.6,int(150*(1-k/40)))
        old=lambda s:(lambda a:a-unit(path(s-.45)-a)*(80-66*ease((s-6.4)/15)-13))(path(s-.55))
        seg(d,cam,old(t-k*.06),old(t-(k+1)*.06),(255,150,90),2.2,int(190*(1-k/40)))
    roll=1.1*ease((t-16.5)/1)*(1-ease((t-22)/1))
    draw(d,cam,place(JET,jp,jf,-roll),(170,188,215),(90,140,210))
    flame(d,cam,jp-jf*3.0,jf,.55,t)
    draw(d,cam,place(MIS,mp,mf,0,1.1),(225,225,230))
    flame(d,cam,mp-mf*2.0,mf,.45+.5*ease((gap-45)/30),t)
    s=cam.p(mp); a=ease((t-7)/.6)*(1-ease((t-11.5)/1))
    if s is not None and a>0:
        r=26*S; d.ellipse([s[0]-r,s[1]-r,s[0]+r,s[1]+r],outline=(255,120,80,int(255*a)),width=3)
    text(d,W/2,650,'SEVERAL TIMES FASTER',F_M,a=ease((t-7.2)/.5)*(1-ease((t-9.3)/.5)))
    text(d,W/2,650,'TURNS FAR HARDER',F_M,a=ease((t-9.8)/.5)*(1-ease((t-12.2)/.5)))
    text(d,W/2,650,'BUILT TO NOT MISS',F_M,(255,150,110),ease((t-14)/.5)*(1-ease((t-16)/.5)))
    text(d,W/2,650,'YOU CANNOT OUTRUN IT',F_M,a=ease((t-20)/.5)*(1-ease((t-22.6)/.5)))
    return fin(img)
# ---- scene 4: maths
BLU,YEL,RED,TEA=(88,196,221),(255,255,0),(252,98,85),(92,208,179)
def maths(t):
    img=Image.new('RGB',(BW,BH),(0,0,0)); d=ImageDraw.Draw(img,'RGBA'); u=t-23.3
    text(d,W/2,80,'How do you escape it?',F_B,a=ease(u/.6)*(1-ease((t-25.8)/.5)))
    text(d,W/2,80,'First, see how it thinks.',F_B,a=ease((t-26.4)/.6))
    J0,M0,X=V(330,250),V(250,600),V(900,250)
    g=ease((t-25)/6.5); J=J0+(X-J0)*g; M=M0+(X-M0)*g
    def ln(a,b,c,w=4,al=255): d.line([tuple(a*S),tuple(b*S)],fill=c+(al,),width=int(w*S))
    ln(J0,J,BLU); ln(M0,M,RED)
    for i in range(int(g*5)+1):
        k=i/6; ln(J0+(X-J0)*k,M0+(X-M0)*k,TEA,2,110)
    ln(J,M,TEA,3)
    for p,c,l in ((J,BLU,'jet'),(M,RED,'missile')):
        x,y=p*S; d.ellipse([x-13,y-13,x+13,y+13],fill=c+(255,)); text(d,p[0],p[1]+34,l,F_M,c,1-(ease((t-30)/.6)))
    a=ease((t-28.5)/.8)
    for i in range(0,20,2): ln(M+(X-M)*i/20,M+(X-M)*(i+1)/20,RED,3,int(200*a))
    x,y=X*S; r=16*S; d.ellipse([x-r,y-r,x+r,y+r],outline=YEL+(int(255*a),),width=4)
    text(d,X[0]+30,X[1]-6,'meeting point',F_M,YEL,a,'lm')
    text(d,W/2,670,'It does not chase. It aims ahead.',F_M,a=ease((t-30.6)/.7))
    return fin(img)
def frame(t):
    if t<6.4: return blueprint(t)
    im=flight(t) if t<23.3 else maths(t)
    k=min(ease((t-6.4)/.5) if t<7 else 1, ease(abs(t-23.3)/.35))
    return Image.blend(blueprint(6.39),im,k) if t<7 else Image.blend(Image.new('RGB',(W,H)),im,max(k,.15))
if len(sys.argv)>1:
    ims=[frame(float(a)).resize((640,360)) for a in sys.argv[1:]]
    sheet=Image.new('RGB',(1280,360*((len(ims)+1)//2)))
    for i,m in enumerate(ims): sheet.paste(m,(640*(i%2),360*(i//2)))
    sheet.save('/home/claude/render/sheet.jpg',quality=85)
else:
    here=sys.path[0]
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-i',here+'/audio/part1.wav','-af','apad,loudnorm=I=-15:TP=-2','-t',str(DUR),'-c:v','libx264','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','/home/claude/render/missile_test30.mp4'],stdin=subprocess.PIPE)
    for i in range(int(DUR*FPS)): p.stdin.write(frame(i/FPS).tobytes())
    p.stdin.close(); p.wait()
