"""The whole film as one function of time. film.py stills t1,t2,.. out.jpg | film.py render FROM TO out.mp4 (frames, 30 a second)."""
import json,math,sys,subprocess,os
import numpy as np,cv2,cairocffi as C
H0=os.path.dirname(os.path.abspath(__file__)); os.chdir(H0); cv2.setNumThreads(1)
TM=json.load(open('timing.json')); P=TM['parts']; END=P[7]['sent'][7][0]-.5; TOTAL=END+2.4  # the last sentence and second click are cut (the user, 2026-12-29)
S=lambda p,j:P[p-1]['sent'][j][0]
W,H,FPS=1920,1080,30; PI=math.pi
cl=lambda x,a=0.,b=1.:max(a,min(b,x)); mix=lambda a,b,k:a+(b-a)*k
def ez(x): x=cl(x); return x*x*(3-2*x)
rs=np.random.default_rng(5)
GR=[rs.integers(0,8,(H,W,1),dtype='u1').repeat(3,2) for _ in range(5)]; G4=np.full((H,W,3),3,'u1')
yy,xx=np.mgrid[0:H,0:W]; VIG=((1-.34*(((xx-960)/1150)**2+((yy-540)/760)**2)).clip(.4,1)*255).astype('u1')[...,None].repeat(3,2)
# ---------- the simulated room (BGR out)
SW,SH,B=1280,720,290; MM={}
def sl(k):
    if k not in MM: MM[k]=(np.memmap(f'build/{k}.u8','u1','r',shape=(B+2,SH,SW,3)),json.load(open(f'build/{k}.json')))
    return MM[k]
def idx(ns): return ns/12*(B-50) if ns<12 else B-50+(ns-12)/1.4
def left(k,ns):  # share of the light still in the room
    t=sl(k)[1]; i=idx(max(ns,.06)); 
    if i<B-1: j=int(i); return (t[j]+(t[j+1]-t[j])*(i-j))/t[1]
    tau=-(20*1.4)/math.log(t[B-1]/t[B-21]); return t[B-1]/t[1]*math.exp(-(ns-(12+49*1.4))/tau)
NG={}
def night(k,amt):  # the dark room is never a black screen: faint blue night light (the user, 2026-12-29)
    if k not in NG:
        a=sl(k)[0]; l=cv2.cvtColor(np.array(a[1]),cv2.COLOR_RGB2GRAY); d=cv2.cvtColor(np.array(a[B+1]),cv2.COLOR_RGB2GRAY); l=cv2.subtract(l,d*2); v=np.arange(256)/255.
        NG[k]=cv2.LUT(cv2.merge([l,l,l]),np.stack([v**1.5*34,v**1.5*52,v**1.5*92],1).astype('u1')[None])  # RGB
    return cv2.convertScaleAbs(NG[k],alpha=amt)
def room(k,ns=-1,zoom=None,nl=1.):
    m,_=sl(k)
    if ns<0: x=np.array(m[0])
    else:
        i=max(1.,idx(ns))
        if i<B-1: j=int(i); x=cv2.addWeighted(np.array(m[j]),1-(i-j),np.array(m[j+1]),i-j,0)
        else: w=cl(left(k,ns)/left(k,12+48.9*1.4))**.5; x=cv2.addWeighted(np.array(m[B-1]),w,np.array(m[B+1]),1-w,0)
    if ns>12 and nl>0 and k!='F': x=cv2.add(x,night(k,nl*ez((ns-12)/70)))
    if zoom:
        z,cx,cy=zoom; s=1.5*z; M=np.float32([[s,0,960-cx*SW*s],[0,s,540-cy*SH*s]])
        M[0,2]=cl(M[0,2],W-SW*s,0); M[1,2]=cl(M[1,2],H-SH*s,0); x=cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_CUBIC)
    else: x=cv2.resize(x,(W,H),interpolation=cv2.INTER_CUBIC)
    return cv2.cvtColor(x,cv2.COLOR_RGB2BGR)
dark=lambda k,z=None,nl=1.:room(k,1e6,z,nl)
HL={}
def warm(k,amt,base=None):  # where the light was absorbed: a warm stain
    if k not in HL:
        a=sl(k)[0]; l=cv2.cvtColor(cv2.resize(np.array(a[1]),(W,H),interpolation=cv2.INTER_CUBIC),cv2.COLOR_RGB2GRAY); d=cv2.cvtColor(cv2.resize(np.array(a[B+1]),(W,H)),cv2.COLOR_RGB2GRAY)
        l=cv2.GaussianBlur(cv2.subtract(l,d*2),(0,0),2); v=np.arange(256)/255.
        lut=np.stack([v**2.4*50,v**1.6*112,v**1.1*226],1).clip(0,255).astype('u1')[None]; HL[k]=cv2.LUT(cv2.merge([l,l,l]),lut)
    b=dark(k,None,.25) if base is None else base
    o=cv2.addWeighted(b,1,HL[k],float(amt),0)
    return o if base is None or k=='C' else cv2.max(o,cv2.multiply(cv2.subtract(room(k),np.full((H,W,3),246,'u1')),28))
IRC={}
def heatmap(q,lo,hi,g=.9): return cv2.applyColorMap((np.clip((q-lo)/(hi-lo),0,1)**g*255).astype('u1'),cv2.COLORMAP_INFERNO)
SN=[cv2.GaussianBlur(np.random.default_rng(k).normal(0,1,(H//3,W//3)).astype('f4'),(0,0),.7) for k in range(6)]
def ir(k,t=0):  # like a real thermal camera: slightly soft, a little sensor noise that lives
    if k not in IRC: IRC[k]=cv2.GaussianBlur(np.fromfile(f'build/IR{k}.f32','f4').reshape(H,W),(0,0),2.2)
    n=cv2.resize(SN[int(t*12)%6],(W,H),interpolation=cv2.INTER_LINEAR); return heatmap(IRC[k]+n*.16,15,35.6,1.05)
# ---------- drawing
class D:
    def __init__(s,bg=(.02,.025,.045),img=None):
        s.a=np.zeros((H,W,4),'u1')
        if img is not None: s.a[:,:,:3]=img
        s.s=C.ImageSurface.create_for_data(memoryview(s.a).cast("B"),C.FORMAT_RGB24,W,H); s.c=C.Context(s.s); s.c.set_line_cap(C.LINE_CAP_ROUND); s.c.set_line_join(C.LINE_JOIN_ROUND)
        if img is None: s.c.set_source_rgb(*bg); s.c.paint()
    def out(s): s.s.flush(); return s.a[:,:,:3].copy()
    def grad(s,p0,p1,stops):
        g=C.LinearGradient(*p0,*p1)
        for o,c in stops: g.add_color_stop_rgba(o,*c,*((1,) if len(c)==3 else ()))
        return g
    def glow(s,x,y,r,c,a=1):
        if a<=0 or r<=0: return
        g=C.RadialGradient(x,y,0,x,y,r)
        for o,k in((0,1),(.12,.62),(.3,.27),(.55,.08),(1,0)): g.add_color_stop_rgba(o,c[0],c[1],c[2],a*k)
        s.c.save(); s.c.set_operator(C.OPERATOR_ADD); s.c.set_source(g); s.c.arc(x,y,r,0,2*PI); s.c.fill(); s.c.restore()
    def disc(s,x,y,r,c,a=1): s.c.new_path(); s.c.set_source_rgba(*c,a); s.c.arc(x,y,max(r,0),0,2*PI); s.c.fill()
    def line(s,pts,w,c,a=1,add=False):
        s.c.save(); s.c.new_path()
        if add: s.c.set_operator(C.OPERATOR_ADD)
        s.c.set_source_rgba(*c,a); s.c.set_line_width(w); s.c.move_to(*pts[0])
        for p in pts[1:]: s.c.line_to(*p)
        s.c.stroke(); s.c.restore()
    def beam(s,pts,c,a=1,w=1):
        for q,k in((26,.07),(12,.14),(5,.4),(2,.9)): s.line(pts,q*w,c,a*k,True)
    def poly(s,pts,c,a=1):
        s.c.new_path(); s.c.move_to(*pts[0]); [s.c.line_to(*p) for p in pts[1:]]; s.c.close_path(); s.c.set_source(c) if isinstance(c,C.Pattern) else s.c.set_source_rgba(*c,a); s.c.fill()
    def rr(s,x,y,w,h,r,c,a=1):
        k=s.c; k.new_path(); k.arc(x+w-r,y+r,r,-PI/2,0); k.arc(x+w-r,y+h-r,r,0,PI/2); k.arc(x+r,y+h-r,r,PI/2,PI); k.arc(x+r,y+r,r,PI,1.5*PI); k.close_path()
        k.set_source(c) if isinstance(c,C.Pattern) else k.set_source_rgba(*c,a); k.fill()
    def text(s,x,y,t,size=34,c=(1,1,1),a=1,bold=True,al='l'):
        if a<=0: return
        s.c.select_font_face(FONT,weight=C.FONT_WEIGHT_BOLD if bold else C.FONT_WEIGHT_NORMAL); s.c.set_font_size(size); e=s.c.text_extents(t); x-= {'l':0,'c':e[2]/2,'r':e[2]}[al]
        for dx,aa in((2.5,.55*a),(0,a)): s.c.move_to(x+dx*.6,y+dx); s.c.set_source_rgba(*((0,0,0) if dx else c),aa); s.c.show_text(t)
FONT='Inter'
def fade(t,a,b,f=.5): return ez((t-a)/f)*ez((b-t)/f)
def label(img,items):
    d=D(img=img); [d.text(*i[0],**i[1]) for i in items]; return d.out()
def lab(img,t,a,b,txt,size=36,sub=None,x=96,y=990):
    f=fade(t,a,b)
    if f<=0: return img
    it=[(((x,y,txt)),dict(size=size,a=f))]
    if sub: it.append(((x,y+38,sub),dict(size=25,c=(.72,.79,.88),a=f,bold=False)))
    return label(img,it)
def num(ns): return f'{ns:.1f} billionths of a second after the click'
def fr(a,b,k): 
    k=ez(k); return a if k<=0 else b if k>=1 else cv2.addWeighted(a,1-k,b,k,0)
AMB=(1.,.78,.45); BLU=(.55,.75,1.)
ST=np.stack([rs.random(900)*2300-190,rs.random(900)*1400-160,rs.random(900)**4*2.9+.8,rs.random(900)],1)
def stars(d,ox=0,oy=0,z=1,a=1,tt=0,ymax=9e9):
    for x,y,r,h in ST:
        X=(x-960)*z+960+ox; Y=(y-540)*z+540+oy
        if -5<X<W+5 and -5<Y<min(H+5,ymax): d.disc(X,Y,r,(.8+.2*h,.86,1-.25*h),a*(.5+.5*h)*(1-.18*math.sin(tt*2+h*40)))
F3=np.stack([rs.uniform(-1,1,700),rs.uniform(-.6,.6,700),rs.random(700)],1)
def fly(d,s,a=1,cx=960,cy=540):  # stars streaming past
    for x,y,z in F3:
        q=(z-s)%1+.02; X=cx+x*330/q; Y=cy+y*330/q
        if 0<X<W and 0<Y<H: q2=q+.012; d.line([(X,Y),(cx+x*330/q2,cy+y*330/q2)],min(4.2,.8/q**.7),(.86,.91,1),a*cl((1-q)*1.6)*.8)
# ---------- drawn scenes: (u = seconds in, L = length, t = film time)
def switch(u,L,t):
    d=D(); d.c.set_source(d.grad((0,0),(W,H),[(0,(.80,.74,.64)),(1,(.52,.46,.39))])); d.c.paint(); d.glow(420,60,1500,(1,.86,.6),.35)
    d.rr(752,262,440,580,42,(.18,.14,.10),.28); d.rr(735,240,440,580,42,d.grad((735,240),(1175,820),[(0,(.99,.97,.92)),(1,(.86,.82,.75))]))
    k=ez((u-1.05)/.28); d.rr(823,352,264,356,22,(.55,.50,.44)); d.rr(831,360,248,340,18,d.grad((0,360),(0,700),[(0,(1,.99,.96)),(.5,(.95,.92,.87)),(1,(.80-.1*k,.76-.1*k,.70-.1*k))]))
    d.line([(850,530),(1060,530)],2,(.7,.66,.6),.8)
    q=ez(u/1.05); x=mix(1500,1010,q); y=mix(1130,640,q)+10*k; c=d.c; c.save(); c.translate(x,y); c.rotate(-.72)
    for o,a in((16,.10),(9,.14)): d.rr(-62+o,-24+o*1.4,124,900,62,(.15,.08,.04),a)
    d.rr(-60,-40,120,900,60,d.grad((-60,0),(60,0),[(0,(.60,.40,.29)),(.35,(.88,.66,.52)),(1,(.70,.47,.35))])); d.rr(-33,-30,66,82,30,d.grad((0,-30),(0,52),[(0,(.97,.86,.79)),(1,(.89,.70,.60))])); 
    for yy0 in(150,163): d.line([(-34,yy0),(34,yy0+3)],2.5,(.52,.33,.24),.45)
    c.restore(); return d.out()
def bottle(u,L,t):
    d=D(bg=(.015,.02,.035)); d.c.set_source(d.grad((0,760),(0,1080),[(0,(.03,.04,.07)),(1,(.06,.07,.11))])); d.c.rectangle(0,790,W,290); d.c.fill()
    x0,x1,cy=470,1450,560
    def shape():
        c=d.c; c.new_path(); c.move_to(x0,cy-105); c.curve_to(x0,cy-150,x0+15,cy-160,x0+60,cy-160); c.line_to(1130,cy-160); c.curve_to(1240,cy-160,1260,cy-52,1340,cy-48); c.line_to(x1,cy-48); c.line_to(x1,cy+48); c.line_to(1340,cy+48); c.curve_to(1260,cy+52,1240,cy+160,1130,cy+160); c.line_to(x0+60,cy+160); c.curve_to(x0+15,cy+160,x0,cy+150,x0,cy+105); c.close_path()
    shape(); d.c.set_source_rgba(.35,.5,.65,.13); d.c.fill(); k=(u%4.6)/4.0; x=mix(130,1800,k)
    d.c.save(); shape(); d.c.clip(); 
    for i in range(16): d.glow(x-i*20,cy,170-i*7,(.35,.75,1),.30*(1-i/16)**1.5)
    d.glow(x,cy,230,(.7,.92,1),.75); d.c.restore(); d.beam([(x-46,cy),(x,cy)],(.6,.85,1),cl(6*(1-k))*.9)
    shape(); d.c.set_source_rgba(.7,.85,1,.5); d.c.set_line_width(3); d.c.stroke(); d.rr(x1,cy-60,62,120,10,(.75,.25,.2)); d.line([(x0+70,cy-128),(1110,cy-128)],7,(1,1,1),.16)
    d.text(96,990,'MIT, 2011',36,a=fade(u,.5,L)); d.text(96,1028,'our drawing of the pulse, slowed down',25,(.72,.79,.88),fade(u,.5,L),False); return d.out()
PT=[(1.95,1.93,1.75),(.0,1.35,1.3),(1.35,2.70,2.2),(1.35,.02,1.9),(3.1,2.70,1.2),(3.45,.68,2.2),(4.4,1.9,1.6),(2.4,2.7,2.6),(1.3,1.7,.03)]
PT2=[(1.95,1.93,1.75),(3.3,.68,1.75),(2.2,2.7,.9),(.0,.7,2.1),(2.35,1.4,.02),(4.4,1.2,2.5),(3.0,2.7,2.4),(1.7,.02,2.4),(.0,2.0,.9)]
PT3=[(1.95,1.93,1.75),(4.4,2.2,1.9),(1.5,.02,2.6),(1.0,2.7,1.1),(2.3,1.9,.02),(3.7,.68,2.0),(.9,2.7,2.7),(.0,1.0,2.0)]
def cam(p,E=(1.75,1.45,4.45),Lk=(2.25,1.,.6),fov=62):
    E,Lk,p=map(np.array,(E,Lk,p)); f=Lk-E; f=f/np.linalg.norm(f); r=np.cross(f,(0,1,0)); r/=np.linalg.norm(r); u=np.cross(r,f); q=p-E; z=q@f; k=math.tan(math.radians(fov/2)); return (960+q@r/z/k*540,540-q@u/z/k*540)
def bounce(img,u,v=2.6,a=1):
    d=D(img=img)
    for n,(pp,c) in enumerate(((PT,(1,.80,.42)),(PT2,(1,.62,.35)),(PT3,(1,.92,.65)))):
        s=max(0,u-n*.35)*v; al=a
        for i in range(len(pp)-1):
            l=math.dist(pp[i],pp[i+1]); q=cl(s/l); A=np.array(pp[i]); Bp=A+(np.array(pp[i+1])-A)*q
            if q<=0: break
            d.beam([cam(A),cam(Bp)],c,al*(.8 if q<1 else .42),.9)
            if q<1: d.glow(*cam(Bp),46,c,al)
            else: d.glow(*cam(pp[i+1]),mix(80,34,cl((s-l)/2)),c,al*.65)
            s-=l; al*=.80
    return d.out()
def surfaces(u,L,t,t2):
    d=D(bg=(.03,.035,.055))
    for n,(x,cf,cb,keep,nm) in enumerate(((500,(.93,.91,.87),(.70,.68,.64),2,'white paint'),(1420,(.20,.34,.52),(.10,.18,.30),8,'dark blanket'))):
        q=u if n==0 else t-t2; a=1 if n==0 else ez((t-t2+.4)/.6); 
        if a<=0: continue
        d.rr(x-330,700,660,230,18,d.grad((0,700),(0,930),[(0,tuple(v*a for v in cf)),(1,tuple(v*a for v in cb))])); d.text(x,1005,nm,38,a=a,al='c')
        for i in range(10):
            px=x-190+i*42; k=(q-.35-i*.10)/.85; kp=((i*7)%10)<keep
            if k<=0: continue
            if k<1: X,Y=mix(px-330,px,k),mix(170,700,k); d.beam([(X-34,Y-54),(X,Y)],AMB,a); d.glow(X,Y,34,AMB,a)
            elif kp: d.glow(px,712,95,(1,.42,.12),a*.75*ez((k-1)*2)); d.disc(px,712,5,(1,.6,.25),a)
            else:
                X,Y=px+330*(k-1)*(.7+.08*i),700-530*(k-1)
                if Y>-60: d.beam([(X-24,Y+48),(X,Y)],AMB,a*.9); d.glow(X,Y,34,AMB,a)
    return d.out()
def eye(u,L,t,shut=0.,beam=None,refl=0):  # front view
    d=D(bg=(.10,.065,.05)); c=d.c; d.c.set_source(d.grad((0,0),(0,H),[(0,(.36,.235,.18)),(.5,(.50,.335,.265)),(1,(.32,.20,.155))])); d.c.paint()
    up=mix(300,-203,shut); lo=mix(235,215,shut); X0,X1,Y=330,1590,560
    def almond(): c.new_path(); c.move_to(X0,Y+20); c.curve_to(X0+330,Y-up*1.25,X1-430,Y-up*1.25,X1,Y+30); c.curve_to(X1-380,Y+lo*1.15,X0+380,Y+lo*1.2,X0,Y+20); c.close_path()
    c.save(); almond(); c.clip(); c.set_source(d.grad((0,300),(0,820),[(0,(.62,.60,.60)),(.35,(.93,.92,.91)),(1,(.80,.77,.76))])); c.paint()
    g=C.RadialGradient(960,545,60,960,545,232); 
    for o,k in((0,(.30,.17,.07)),(.45,(.52,.31,.13)),(.85,(.30,.17,.08)),(1,(.10,.06,.04))): g.add_color_stop_rgb(o,*k)
    c.set_source(g); c.arc(960,545,232,0,2*PI); c.fill()
    for i in range(90): an=i*2*PI/90+.02*math.sin(i*7); r=150+60*math.sin(i*3.7)**2; d.line([(960+98*math.cos(an),545+98*math.sin(an)),(960+r*math.cos(an),545+r*math.sin(an))],2.2,(.82,.58,.30),.28)
    pr=100; d.disc(960,545,pr,(.012,.01,.012))
    if refl: c.save(); c.translate(1035,455); c.rotate(.08); d.rr(-46,-46,92,92,8,(1,.95,.85),.75*refl); d.line([(0,-46),(0,46)],6,(.4,.3,.25),.8); d.line([(-46,0),(46,0)],6,(.4,.3,.25),.8); c.restore()
    d.c.set_source(d.grad((0,300),(0,520),[(0,(0,0,0,.55)),(1,(0,0,0,0))])); c.paint()
    if beam is not None:
        k=beam; x,y=mix(1980,960,cl(k)),mix(40,545,cl(k)); d.beam([(x+150*(1-cl(k-.0)),y-74*(1-cl(k))),(x,y)],BLU,1 if k<1 else 0,1.5); d.glow(x,y,mix(90,30,cl(k)) if k<1 else 240*(1+.6*cl(k-1)),BLU,1 if k<1 else cl(1.7-k)*.9)
    c.restore(); almond(); c.set_source_rgba(.13,.07,.05,.95); c.set_line_width(11); c.stroke()
    for i in range(17):
        k=(i+1)/18; q=1-k; x=q**3*X0+3*q*q*k*(X0+330)+3*q*k*k*(X1-430)+k**3*X1; y=q**3*(Y+20)+3*(q*q*k+q*k*k)*(Y-up*1.25)+k**3*(Y+30); an=mix(-2.35,-.8,k); l=78+22*math.sin(k*PI); s=1-1.9*shut
        c.new_path(); c.move_to(x,y); c.curve_to(x+l*.5*math.cos(an),y+l*.35*math.sin(an)*s,x+l*.9*math.cos(an),y+l*.7*math.sin(an)*s,x+l*math.cos(an),y+l*1.15*math.sin(an)*s); c.set_source_rgba(.09,.05,.04,.95); c.set_line_width(6); c.stroke()
    c.new_path(); c.move_to(X0+40,Y-70-up*.62); c.curve_to(X0+360,Y-190-up*.9,X1-430,Y-190-up*.9,X1-20,Y-60-up*.6); c.set_source_rgba(.20,.12,.09,.55); c.set_line_width(7); c.stroke()
    return d.out()
MO=[(x*128+(64 if y%2 else 0)-30,y*112+20,rs.random()*6.28,rs.random()*6.28) for y in range(-1,11) for x in range(-1,17)]
def atoms(u,L,t,t2):  # molecules in the paint
    d=D(bg=(.03,.035,.055)); heat=[]
    hits=[(1.0+i*.62,250+((i*617)%1450),260+((i*389)%640)) for i in range(22)]
    pos=[]
    for x,y,a,b in MO:
        h=.10+sum(.9*ez((u-T)/.35)*math.exp(-((x-X)**2+(y-Y)**2)/(2*(110+70*max(0,u-T))**2))*(.35+.65*math.exp(-max(0,u-T)*.35)) for T,X,Y in hits if u>T)+.5*ez((t-t2)/2.); h=min(h,1.25); m=3+15*h
        pos.append((x+m*math.sin(19*u+a),y+m*math.cos(23*u+b),h))
    for i,(x,y,h) in enumerate(pos):
        for x2,y2,_ in pos[i+1:i+19]:
            if math.hypot(x-x2,y-y2)<165: d.line([(x,y),(x2,y2)],7,(.22+.25*h,.24,.32),.8)
    for x,y,h in pos:
        d.glow(x,y,95,(1,.40,.10),.42*max(0,h-.12)); c=(mix(.36,1,cl(h)),mix(.44,.55,cl(h)),mix(.58,.22,cl(h))); d.disc(x,y,30,tuple(v*.55 for v in c)); d.disc(x-3,y-4,26,c); d.disc(x-10,y-12,8,(1,1,1),.25)
    for T,X,Y in hits:
        k=(u-T+.55)/.55
        if 0<k<1: x,y=mix(X-640,X,k),mix(Y-900,Y,k); d.beam([(x-50,y-70),(x,y)],AMB,1,1.2); d.glow(x,y,60,AMB,1)
    d.text(960,1000,'heat',64,a=fade(t,t2+.1,t2+20),al='c'); return d.out()
PL={}
def plate(n):
    if n not in PL: PL[n]=cv2.imread(f'build/{n}.png',-1)
    return PL[n]
def move(im,z,cx,cy):  # slow camera push, smooth below a pixel
    h,w=im.shape[:2]; s=W/w*z; M=np.float32([[s,0,cl(960-cx*w*s,W-w*s,0)],[0,s,cl(540-cy*h*s,H-h*s,0)]]); return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_LINEAR if z>1.02 else cv2.INTER_CUBIC),M
def sand(u,L,t):
    im,M=move(plate('legs')[:,:,:3],1.0+.035*u/L,.55,.5); P=lambda x,y:(M[0,0]*x+M[0,2],M[1,1]*y+M[1,2]); d=D(img=im); a=ez(u/.6); x0,ky=P(900,172); x1,_=P(1880,172); gx,g1=P(1300,985)
    for i in range(34): X=mix(x0,x1,i/34); d.line([(X,ky),(X+14,ky)],2.6,(1,1,1),.55*a)
    d.text(x1,ky-22,'knee height',32,(1,1,1),a,al='r'); T=u-1.2
    for n in range(4):
        q=T-n*1.75; h=.517
        if q<=-.4 or q>1.75: continue
        tf=math.sqrt(2*h/9.81)*1.9  # shown at about half speed
        k=cl(q/tf,0,1); y=mix(ky,g1,k*k); al=cl((q+.4)*4)*cl((1.7-q)*2)
        if 0<q<tf: v=2*k*(g1-ky)/tf/60; d.line([(gx,y-v),(gx,y+v*.3)],5,(1,.90,.70),.75*al)
        else:
            if q>=tf: b=q-tf; y=g1-26*max(0,math.sin(min(PI,b*9)))*math.exp(-b*3); gxx=gx+min(b,.5)*26; d.disc(gxx,g1+5,6,(0,0,0),.35*al); d.disc(gxx,y,4.2,(.93,.80,.58),al); d.disc(gxx-1.2,y-1.4,1.6,(1,.97,.88),al); continue
        d.glow(gx,y,26,(1,.85,.55),.55*al); d.disc(gx,y,4.2,(.95,.83,.62),al)
    d.text(96,1010,'one grain of sand',34,a=fade(u,1.0,L)); return d.out()
RB=[(.55,.25,.95),(.30,.35,1),(.20,.75,1),(.25,.9,.4),(1,.92,.25),(1,.58,.15),(1,.18,.12)]
def prism(u,L,t,t1,t2,t3):
    d=D(bg=(.028,.024,.03)); c=d.c; c.set_source(d.grad((0,640),(0,1080),[(0,(.24,.15,.09)),(1,(.11,.07,.05))])); c.rectangle(0,700,W,380); c.fill(); d.line([(0,700),(W,700)],3,(.40,.26,.16),.8)
    A,B_,Cc=(520,250),(375,500),(665,500); k=ez(u/1.2); hit=(455,372); d.beam([(-20,190),(mix(-20,hit[0],k),mix(190,hit[1],k))],(1,.95,.82),1,1.5)
    x0,x1=820,1330; q=ez((u-1.3)/1.4)
    if q>0:
        n=len(RB)
        for i,cc in enumerate(RB):
            a0=mix(x0,x1,i/n); a1=mix(x0,x1,(i+1)/n); ox,oy=590,395
            c.save(); c.set_operator(C.OPERATOR_ADD); g=d.grad((ox,oy),((a0+a1)/2,800),[(0,(*cc,.30)),(1,(*cc,.12))]); d.poly([(ox,oy-8+i*3),(ox+(a0-ox)*q,oy+(800-oy)*q),(ox+(a1-ox)*q,oy+(800-oy)*q),(ox,oy-5+i*3)],g); c.restore()
            if q>.97: 
                c.save(); c.set_operator(C.OPERATOR_ADD); d.poly([(a0,770),(a1+2,770),(a1+14,860),(a0+12,860)],cc,.75); c.restore(); d.glow((a0+a1)/2,815,120,cc,.18)
        d.beam([hit,(590,395)],(1,.95,.85),.5*q)
    d.poly([A,B_,Cc],(.65,.8,.95),.20); d.line([A,B_,Cc,A],4,(.8,.9,1),.75); d.line([(520,268),(395,488)],3,(1,1,1),.35)
    z=ez((t-t3)/1.6)
    if z>0: c.save(); c.set_operator(C.OPERATOR_ADD); d.poly([(1335,770),(1475,770),(1489,860),(1347,860)],d.grad((1335,0),(1489,0),[(0,(.8,.05,.03,.75*z)),(1,(.5,.02,.05,.0))])); d.poly([(590,410),(1335,800),(1480,800)],d.grad((590,400),(1400,800),[(0,(.6,.05,.03,.22*z)),(1,(.6,.05,.03,.12*z))])); c.restore(); d.glow(1410,815,220,(.9,.08,.04),.40*z); d.text(1420,930,'infrared',38,(1,.55,.45),z,al='c')
    v=cl((u-3.6)/max(.1,t1-(t-u)-4.4)); st=min(6,int(v*7)); fv=v*7-st; px=mix(x0,x1,(cl(st+ez((fv-.75)/.25),0,6)+.5)/7) if v<1 else 0; mv=ez((t-t1-.5)/2.2); px=mix(mix(x0,x1,6.5/7),1412,mv) if v>=1 else px
    base=[.22,.24,.27,.32,.37,.42,.48]; lv=(base[st]+(base[min(6,st+1)]-base[st])*ez((fv-.75)/.25)) if v<1 else .48; lv=mix(lv,.80,ez((t-t2+.8)/2.6)*mv); al=ez((u-2.6)/.7)
    if al>0:
        px+=6; d.rr(px-17,400,34,410,17,(.80,.88,.95),.26*al); d.rr(px-17,400,34,410,17,(.03,.03,.05),.45*al); d.disc(px,815,31,(.86,.90,.96),.45*al); d.disc(px,815,23,(.93,.16,.12),al); h=360*lv; d.rr(px-8,810-h,16,h,8,(.93,.16,.12),al)
        for i in range(9): d.line([(px+20,770-i*40),(px+(36 if i%2 else 46),770-i*40)],3,(.85,.9,1),.6*al)
        d.line([(px-10,415),(px-10,760)],3,(1,1,1),.3*al)
    d.text(96,1028,'William Herschel, 1800',30,a=fade(u,.6,7)); return d.out()
def _fbm(seed,n=512):
    g=np.random.default_rng(seed); o=np.zeros((n,n),'f4')
    for k in range(3,8): q=2**k; a=g.random((q,q)).astype('f4'); a=np.pad(a,((0,1),(0,1)),'wrap'); o+=cv2.resize(a,(n+n//q,n+n//q),interpolation=cv2.INTER_CUBIC)[:n,:n]*.5**(k-3)
    o-=o.min(); return o/o.max()
FB=[]
def steam(im,t,cx,cy,wd,ht,a):  # soft rising vapour over the cup
    if not FB: FB.extend([_fbm(1),_fbm(2)])
    h,w=135,110; Y,X=np.mgrid[0:h,0:w].astype('f4'); v=1-Y/h; x=(X/w-.5)*2; x=x+.30*v*np.sin(3.1*v*2-t*1.1)+.12*np.sin(9*v-t*2.0)*v
    n1=cv2.remap(FB[0],((x*70+200+t*3)%512).astype('f4'),((Y*1.0+t*42)%512).astype('f4'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); n2=cv2.remap(FB[1],((x*120+90-t*5)%512).astype('f4'),((Y*1.9+t*66)%512).astype('f4'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    m=np.clip(n1*n2*3.6-.62,0,1)*np.exp(-(x/(.34+.30*v))**2)*np.clip(v*7,0,1)*(1-v)**1.1; m=cv2.resize(cv2.GaussianBlur(m,(0,0),1.6),(int(wd),int(ht)),interpolation=cv2.INTER_CUBIC)
    x0,y0=int(cx-wd/2),int(cy-ht); y1=max(0,y0); m=m[y1-y0:]; R_=im[y1:y1+m.shape[0],x0:x0+m.shape[1]]; m=(m*a)[...,None]; R_[:]=np.clip(R_+(np.array([235,238,245],'f4')-R_)*np.clip(m,0,.75),0,255).astype('u1'); return im
def mug(u,L,t):
    z=1.0+.05*u/L; im,M=move(plate('mug_day')[:,:,:3],z,.5,.45); im=steam(im,t,960-20,372,620,600,1.0); k=ez((u-L*.36)/1.3)
    if k>0:
        if 'heat' not in PL: PL['heat']=cv2.GaussianBlur(cv2.imread('build/mug_heat.png',-1)[:,:,2].astype('f4')/65535*100,(0,0),1.8)
        h=cv2.warpAffine(PL['heat'],M,(W,H)); n=cv2.resize(SN[int(t*12)%6],(W,H)); im=cv2.addWeighted(im,1-k,heatmap(h+n*.3,18,66,.8),k,0); im=label(im,[((96,1010,'infrared'),dict(size=36,a=k))])
    return im
def house(u,L,t,lift=0.,warmw=1.,fan=1.,back=0):
    d=D(); c=d.c; o=lift; c.set_source(d.grad((0,-900+o),(0,1000+o),[(0,(.008,.01,.025)),(.5,(.02,.03,.075)),(1,(.09,.11,.20))])); c.paint(); stars(d,0,o*.35,1,.9,t,820+o)
    wx,wy=1010,600+o
    if fan>0:
        d.glow(wx,wy,1500,AMB,.42*fan)
        for i in range(6):
            r=((u*.20+i/6)%1); c.save(); c.set_operator(C.OPERATOR_ADD)
            for w,a in((90,.05),(34,.07),(8,.10)): c.new_path(); c.arc(wx,wy,120+r*2300,0,2*PI); c.set_source_rgba(1,.78,.45,a*1.5*fan*(1-r)**1.7*min(1,r*8)); c.set_line_width(w); c.stroke()
            c.restore()
    for x,y,s in((140,850,1.),(330,880,.72),(1540,860,.95),(1780,880,1.15)): d.rr(x-9*s,y-90*s+o,18*s,200*s,4,(.022,.024,.035)); [d.disc(x+dx*s,y-150*s+dy*s+o,r*s,(.028,.040,.052)) for dx,dy,r in((0,0,95),(-60,40,66),(62,36,70),(8,-62,64))]
    d.poly([(640,470+o),(960,290+o),(1280,470+o)],(.035,.035,.055)); d.rr(690,460+o,540,470,4,(.055,.057,.085)); d.rr(1130,330+o,46,110,3,(.04,.04,.06))
    d.rr(wx-68,wy-68,136,136,5,(.10,.10,.14)); d.rr(wx-58,wy-58,116,116,3,(mix(.05,1,warmw),mix(.06,.80,warmw),mix(.12,.47,warmw))); d.line([(wx,wy-58),(wx,wy+58)],6,(.12,.10,.11)); d.line([(wx-58,wy),(wx+58,wy)],6,(.12,.10,.11)); d.glow(wx,wy,330,AMB,.45*warmw)
    d.rr(770,700+o,100,230,4,(.030,.030,.048)); c.set_source(d.grad((0,900+o),(0,1100+o),[(0,(.030,.036,.045)),(1,(.012,.014,.022))])); c.rectangle(0,900+o,W,400); c.fill(); d.poly([(wx-150,905+o),(wx+250,905+o),(wx+620,1080+o),(wx-330,1080+o)],d.grad((0,905+o),(0,1080+o),[(0,(1,.75,.4,.15*warmw)),(1,(1,.75,.4,0))])); return d.out()
def limb(u,L,t):
    d=D(bg=(.006,.008,.018)); stars(d,0,-u*8,1,.9,t); k=u*22; cy=2150+k; g=C.RadialGradient(960,cy,1300,960,cy,1560)
    for o,q in((0,(.05,.13,.30,1)),(.02,(.20,.45,.85,.9)),(.16,(.12,.30,.70,.45)),(.45,(.06,.14,.40,.14)),(1,(0,0,0,0))): g.add_color_stop_rgba(o,*q)
    d.c.set_source(g); d.c.paint(); d.disc(960,cy,1305,(.018,.045,.10))
    for i in range(70): a=-PI/2+.62*math.sin(i*12.99)*1.0; r=1296-90*((i*.618)%1)**1.5; d.glow(960+r*math.cos(a),cy+r*math.sin(a),9+8*((i*.37)%1),(1,.75,.4),.65)
    sx,sy=960,cy-1300; q=u/L
    for i in range(3):
        r=60+(q*1.5-i*.13)*1500
        if r>0: d.c.save(); d.c.rectangle(0,0,W,sy+20); d.c.clip(); d.c.new_path(); d.c.set_operator(C.OPERATOR_ADD); d.c.arc(sx,sy,r,-PI*.98,-PI*.02)
        if r>0:
            for w,a in((60,.05),(22,.10),(5,.35)): d.c.set_source_rgba(1,.8,.5,a*(1-i*.3)*cl(1.5-r/1500)); d.c.set_line_width(w); d.c.stroke_preserve()
            d.c.restore()
    return d.out()
def shell(d,x,y,r,a,c=(1,.80,.48)):
    for w,k in((70,.05),(26,.10),(6,.45)): d.c.save(); d.c.new_path(); d.c.set_operator(C.OPERATOR_ADD); d.c.arc(x,y,max(r,1),0,2*PI); d.c.set_source_rgba(*c,a*k); d.c.set_line_width(w); d.c.stroke(); d.c.restore()
def ball(d,x,y,r,c0,c1):
    g=C.RadialGradient(x-r*.45,y-r*.4,r*.1,x,y,r*1.05); g.add_color_stop_rgb(0,*c0); g.add_color_stop_rgb(1,*c1); d.c.new_path(); d.c.set_source(g); d.c.arc(x,y,r,0,2*PI); d.c.fill()
def moon(u,L,t):  # sizes and distance to scale, real speed
    d=D(bg=(.006,.008,.018)); stars(d,0,0,1,.55,t); x0,x1,y=250,1690,500; ball(d,x0,y,24,(.45,.70,1),(.04,.12,.32)); d.glow(x0,y,80,(.2,.45,1),.35); ball(d,x1,y,6.5,(.95,.93,.9),(.45,.44,.43)); d.glow(x1,y,30,(.9,.9,1),.25)
    k=(u-.45)/1.28
    if k>0: shell(d,x0,y,(x1-x0)*k,cl(2.2-k)); d.glow(x1,y,170,AMB,.8*cl(1-abs(k-1)*3)) 
    d.text(x0,590,'Earth',32,al='c'); d.text(x1,590,'Moon',32,al='c'); d.text(96,990,f'{min(1.3,max(0,k)*1.28):.1f} seconds',44,AMB); d.text(96,1028,'real speed, sizes and distance to scale',25,(.72,.79,.88),1,False); return d.out()
def neptune(u,L,t):
    d=D(bg=(.006,.008,.018)); stars(d,-u*10,0,1.05,.7,t); x,y=1230-u*14,520; ball(d,x,y,250,(.45,.68,1),(.03,.08,.28)); c=d.c; c.save(); c.new_path(); c.arc(x,y,250,0,2*PI); c.clip()
    for i,(yy0,a) in enumerate(((-120,.12),(-40,.08),(50,.13),(130,.08))): c.save(); c.translate(x,y+yy0); c.scale(1,.13); d.disc(0,0,300,(.75,.88,1),a); c.restore()
    c.restore(); k=u/2.6; shell(d,-1500,y,1500+mix(150,1700,k),cl(2.6-k)*.9); d.glow(x-170,y,300,AMB,.35*cl(1-abs(k-.62)*2.2)); d.text(x,850,'Neptune',34,al='c'); d.text(96,990,'about 4 hours',44,AMB,fade(u,.2,99)); return d.out()
def empty(u,L,t):
    d=D(bg=(.005,.007,.015)); k=u/L; fly(d,.05*u,1.)
    for i in range(170):  # the light thins out: the same number of specks in ever more space
        z=1-2*(i+.5)/170; q=math.sqrt(1-z*z); an=i*2.39996+.05*u; r=70+1500*k**1.15; pz=1.9+z*r/700
        if pz<.25: continue
        X=960+q*math.cos(an)*r/pz*1.3; Y=540+q*math.sin(an)*r/pz*1.3; d.glow(X,Y,cl(32/pz,12,46),AMB,.95*(1-.35*k))
    return d.out()
def scale(u,L,t,t2,t3):  # home -> Vega
    d=D(bg=(.006,.008,.018)); stars(d,-u*2,0,1,.6,t); x0,x1,y=270,1640,520; k=ez((u-.4)/(t2-(t-u)+.2)); d.line([(x0,y),(x1,y)],2,(.6,.7,.85),.35)
    for i in range(6): X=mix(x0,x1,i/5); d.line([(X,y-10),(X,y+10)],2,(.6,.7,.85),.6); d.text(X,y+56,f'{i*5}',26,(.7,.78,.9),.9,False,'c')
    X=mix(x0,x1,k); d.beam([(x0,y),(X,y)],AMB,.7); d.glow(X,y,110,AMB,1); d.glow(x0,y,70,AMB,.8); d.text(x0,y-60,'home',34,al='c')
    v=ez((t-t2-.8)/1.4); d.glow(x1,y,mix(60,300,v),(.7,.82,1),mix(.5,1,v)); d.disc(x1,y,mix(3,11,v),(.95,.97,1)); d.text(x1,y-110,'Vega',46,a=v,al='c')
    n=k*25; d.text(960,y+190,f'{n:.0f} year{"" if round(n)==1 else "s"} old  =  {n:.0f} light-year{"" if round(n)==1 else "s"} away',50,AMB,ez(u/.8),al='c'); d.text(960,y+100,'distance in light-years',25,(.72,.79,.88),1,False,'c')
    if t>t3:
        for i in range(26): q=((t-t3)*.13+i/26)%1; f=i%2; Q=q if f else 1-q; yy0=y+(-26 if f else 26)*math.sin(q*PI)*(1+i%4); d.glow(mix(x0,x1,Q),yy0,24,AMB if f else BLU,.9*ez((t-t3)/1.)*min(1,q*8,(1-q)*8))
    return d.out()
def vega(u,L,t):
    d=D(bg=(.006,.008,.018)); z=1+.012*u; stars(d,0,0,z,.8,t); p=1+.05*math.sin(t*9)*math.sin(t*5.3); d.glow(960,470,420*p,(.45,.62,1),.55); d.glow(960,470,120*p,(.85,.92,1),1); d.disc(960,470,9,(1,1,1))
    for a in(0,PI/2): d.line([(960-190*p*math.cos(a),470-190*p*math.sin(a)),(960+190*p*math.cos(a),470+190*p*math.sin(a))],2,(.8,.9,1),.35,True)
    d.text(960,700,'Vega',44,a=fade(u,.5,99),al='c'); return d.out()
def travel(u,L,t):
    d=D(bg=(.006,.008,.018)); fly(d,.20*u,1,1240,420); k=u/L; d.beam([(1240,420),(mix(1100,820,k),mix(500,650,k))],BLU,.85,1.3); d.glow(mix(1100,820,k),mix(500,650,k),150,BLU,1); d.disc(mix(1100,820,k),mix(500,650,k),7,(1,1,1)); d.glow(1240,420,60,BLU,.7)
    n=int(mix(0,235,ez(k))); d.text(96,990,f'{n} trillion km',44,BLU,fade(u,.3,L)); return d.out()
def molecule(u,L,t):  # retinal: a chain that straightens when it catches light
    d=D(bg=(.10,.028,.03)); d.glow(960,560,1300,(.55,.12,.08),.35); hit=1.7; k=ez((u-hit)/.35); q=PI*.62*(1-k); pts=[(520.,600.)]; an=-.12
    for i in range(9):
        if i==5: an+=q
        a=an+(.45 if i%2 else -.45); pts.append((pts[-1][0]+112*math.cos(a),pts[-1][1]+112*math.sin(a)))
    j=3*(1-cl((u-hit)/6)) if u>hit else 1; pts=[(x+j*math.sin(u*17+i),y+j*math.cos(u*21+2*i)) for i,(x,y) in enumerate(pts)]
    ring=[(410+118*math.cos(a),600+118*math.sin(a)) for a in np.arange(6)*PI/3]; d.line(ring+ring[:1],15,(.80,.62,.50)); d.line(pts,15,(.85,.66,.52))
    for i,(x,y) in enumerate(ring+pts[1:]): d.disc(x,y,31,(.34,.20,.18)); d.disc(x-2,y-3,27,(.95,.80,.62)); d.disc(x-9,y-10,8,(1,1,1),.45)
    d.disc(*pts[-1],33,(.95,.35,.28)); T=pts[5]
    if u<hit: s=cl(u/hit); x,y=mix(2050,T[0],s),mix(-60,T[1],s); d.beam([(x+110,y-62),(x,y)],BLU,1,1.4); d.glow(x,y,100,BLU,1)
    else: d.glow(*T,700*cl((u-hit)*4),BLU,.9*math.exp(-(u-hit)*1.6))
    d.text(96,990,'one molecule at the back of your eye',36,a=fade(u,.4,L)); d.text(96,1028,'simplified: it changes shape when it catches the light',25,(.72,.79,.88),fade(u,2.2,L),False); return d.out()
def side(u,L,t,t2):  # light passing an eye
    d=D(bg=(.012,.014,.024)); c=d.c; x,y,r=1330,560,235; g=C.RadialGradient(x-60,y-70,30,x,y,r); g.add_color_stop_rgb(0,.80,.78,.77); g.add_color_stop_rgb(1,.36,.33,.34); c.set_source(g); c.arc(x,y,r,0,2*PI); c.fill(); d.disc(x,y,r-16,(.16,.05,.05))
    c.save(); c.translate(x-r+14,y); c.scale(.42,1); d.disc(0,0,122,(.60,.75,.86),.55); c.restore(); d.rr(x-r+52,y-118,13,78,6,(.50,.31,.14)); d.rr(x-r+52,y+40,13,78,6,(.50,.31,.14)); c.save(); c.translate(x-r+82,y); c.scale(.4,1); d.disc(0,0,66,(.80,.88,.95),.45); c.restore(); d.rr(x+r-52,y+62,170,58,24,(.50,.33,.31))
    q=t-t2
    for i,yo in enumerate((-430,-350,-290,300,365,440)): k=((u*.55+i*.31)%1); X=mix(-100,2050,k); d.line([(X-160,y+yo),(X,y+yo)],4,(.55,.62,.75),.34)
    if q>0:
        for i in range(5):
            k=q/1.1-i*.28; yo=(i-2)*17
            if k>0: X=mix(-60,x-r+80,cl(k)); d.beam([(-60,y+yo),(X,y+yo)],AMB,.7); 
            if k>1: m=cl((k-1)*2.4); d.beam([(x-r+80,y+yo),(mix(x-r+80,x+r-22,m),mix(y+yo,y,m))],AMB,.8); d.glow(x+r-24,y,mix(0,170,m),AMB,.35*m)
    d.text(96,990,'light that passes by: you never see it',36,a=fade(u,.3,t2-(t-u)+.2)); d.text(96,990,'light that ends in your eye',36,AMB,fade(q,.3,99)); return d.out()
# ---------- the film: (start, function, crossfade seconds)
BL=np.zeros((H,W,3),'u1'); R=1.25  # nanoseconds per film second = 800 million times slower
def run(k,n0,a,b=None,z=None):
    def f(u,L,t): ns=n0+R*u; return lab(room(k,ns,z),t,a,b or 1e9,num(ns))
    return f
CL1=S(1,2)-1.75
def s16(u,L,t): 
    g=max(0,u-1.2); return lab(lab(room('A',-1 if u<1.2 else .02+R*(g-0)),t,S(1,6)+1.6,S(1,7),'slowed down 800 million times'),t,0,-1,'')
def s36(u,L,t):
    a,b=S(3,7)-S(3,6),S(3,8)-S(3,6); ns=mix(14,82,u/a) if u<a else mix(82,410,min(1,(u-a)/(b-a-.7))); p=100*left('A',ns)
    return label(room('A',ns),[((96,950,f'{ns/8:.0f} collisions'),dict(size=44)),((96,1000,'light left: '+(f'{p:.0f}%' if p>=1 else 'less than 1%' if p>.005 else 'almost nothing')),dict(size=36,c=AMB)),((96,1036,'in our calculated room'),dict(size=24,c=(.72,.79,.88),bold=False))])
def s38(u,L,t): return room('A') if u%2.6<1.5 else dark('A')
def blink(u,L,t): q=u-1.3; return eye(u,L,t,shut=ez(q/.13) if q<.17 else 1-ez((q-.17)/.2),refl=1)
def s310(u,L,t): return warm('C',.55*ez((u-1.5)/6),room('C',mix(4,150,ez(u/5.5)**1.6)))
def s58(u,L,t):
    k=ez((u-.6)/3.4)*1.0; x=int(W*k); im=ir('C',t).copy(); q=dark('C',None,.7); im[:,:x]=q[:,:x]
    if 0<x<W-4: im[:,x:x+3]=(230,230,230)
    return label(im,[((70,90,'what you see'),dict(size=36,a=ez((k-.2)*4))),((1850,90,'infrared'),dict(size=36,al='r',a=ez((.75-k)*5)))])
def s59(u,L,t): return room('A',mix(14,60,ez(u/L)))
def s60(u,L,t): return lab(room('F',-1,(mix(1.75,1.0,ez(u/L)),.5,.5)),t,S(6,0)+1.8,S(6,1)-.2,'about 4 in every 100',sub='our estimate, for this room and window')
def s61(u,L,t): return house(u,L,t,lift=1500*ez((u-3.2)/(L-2.8))**1.3)
def s66(u,L,t,): return house(u+3,L,t,warmw=mix(.12,1,ez((t-S(6,7)-.4)/.9)),fan=ez((t-S(6,7)-1.)/1.2))
def s72(u,L,t): return eye(u,L,t,beam=u/1.35)
lit=lambda k,z=None:(lambda u,L,t:room(k,-1,z))
SC=[(0,lit('A'),0),(S(1,1)-.1,switch,.25),(S(1,1)+1.95,lit('A'),.0),(CL1,lambda u,L,t:cv2.convertScaleAbs(dark('A'),alpha=ez((u-.25)/1.1)),0),(S(1,4)+.6,lambda u,L,t:room('A',90*(1-ez(u/4.2))**2.2+.05),.0),(S(1,5)-.1,lambda u,L,t:room('E_',-1 if u<L-2.9 else 110*((u-L+2.9)/2.9)**2.2),.4),(S(1,6)-.2,s16,.5),
 (S(1,7)-.1,lambda u,L,t:room('D',16+R*2*u),.4),(S(1,8)-.1,lit('F'),.4),(S(1,9)-.1,lit('C'),.5),
 (P[0]['start']+P[0]['dur']+.9,lambda u,L,t:lab(room('A',-1 if t<S(2,1)-.3 else .06),t,S(2,1)+.4,S(2,2)+.3,'an ideal lamp',sub='real bulbs keep glowing a little longer'),.7),
 (S(2,2)+.2,run('A',.06,S(2,2)+.6),0),(S(2,4)-.1,run('E_',.06,S(2,4)),.4),(S(2,6)-.1,run('C',2.5,S(2,6)),.4),(S(2,7)-.1,run('D',4,S(2,7)),.4),
 (S(2,8)-.1,bottle,.5),(S(2,9)-.1,run('A',2,S(2,9)),.5),(S(2,10)-.1,run('E_',7.5,S(2,10)),.4),(S(2,11)-.2,run('A',12,S(2,11)),.4),
 (S(3,1)-.2,lambda u,L,t:bounce(cv2.convertScaleAbs(room('A',22),alpha=.62),u),.5),(S(3,2)-.1,run('D',18,S(3,2)),.5),(S(3,3)-.1,lambda u,L,t:surfaces(u-(S(3,4)-S(3,3)-1.3),L,t,S(3,5)),.5),
 (S(3,6)-.2,s36,.5),(S(3,8)-.1,s38,.3),(S(3,9)-.1,blink,.3),(S(3,10)-.2,s310,.5),
 (S(4,0)-.7,lambda u,L,t:atoms(u,L,t,S(4,2)),.7),(S(4,3)-.1,lambda u,L,t:warm('A',.08+.92*ez((t-S(4,4)+.3)/3.5)),.8),(S(4,5)-.1,lambda u,L,t:warm('C',.95-.35*ez(u/3)),.5),
 (S(4,6)-.2,sand,.5),(S(4,7)-.1,lambda u,L,t:warm('E_',.42*ez(u/6),cv2.convertScaleAbs(room('E_'),alpha=1-.34*ez(u/6))),.5),(S(4,8)-.1,lambda u,L,t:warm('A',.95-.35*ez(u/L)),.6),
 (S(5,0)-.8,lambda u,L,t:prism(u,L,t,S(5,1),S(5,2),S(5,3)),.8),(S(5,4)+.9,mug,.6),(S(5,5)-1.2,lambda u,L,t:dark('A'),.6),
 (S(5,5)-.1,lambda u,L,t:lab(ir('A',t),t,S(5,5)+1.2,S(5,6),'infrared view',sub='calculated from typical temperatures'),1.4),(S(5,6)+2.2,lambda u,L,t:ir('C',t),.6),(S(5,8)-.1,s58,0),(S(5,9)-.2,s59,.7),
 (S(6,0)-.6,s60,.8),(S(6,1)-.1,s61,.8),(S(6,1)+7.6,limb,.8),(S(6,2)+.4,moon,.5),(S(6,3)-.1,neptune,.5),(S(6,4)-.1,empty,.6),(S(6,6)-.4,s66,.9),(S(6,8)-.1,lambda u,L,t:scale(u,L,t,S(6,9),S(6,10)),.6),
 (S(7,0)-.9,vega,.9),(S(7,1)-.1,travel,.6),(S(7,2)-.1,s72,.5),(S(7,3)-.1,molecule,.5),(S(7,4)-.1,lit('C'),.6),(S(7,5)-.2,lambda u,L,t:side(u,L,t,S(7,6)),.5),(S(7,7)-.5,lit('A'),.8),
 (S(8,1)-.1,lambda u,L,t:warm('D',.36*ez(u/3),cv2.convertScaleAbs(room('D'),alpha=1-.3*ez(u/3))),.5),(S(8,2)-.1,lambda u,L,t:room('F',-1,(1+.03*u,.5,.5)),.5),(S(8,3)-.1,lit('C'),.5),(S(8,4)-1.6,lambda u,L,t:eye(u,L,t,refl=1),.5),(S(8,5)-.1,lit('E_'),.5),(S(8,6)-.1,lambda u,L,t:cv2.convertScaleAbs(room('C'),alpha=1-ez((t-TOTAL+1.)/.95)),.6),(TOTAL,None,0)]
def pic(n):
    t=n/FPS; i=max(j for j in range(len(SC)-1) if SC[j][0]<=t); a,f,x=SC[i]; L=SC[i+1][0]-a; im=f(t-a,L,t)
    if x>0 and t-a<x and i: a0,f0,_=SC[i-1]; im=fr(f0(t-a0,a-a0,t),im,(t-a)/x)
    im=cv2.multiply(im,VIG,scale=1/255)
    return cv2.subtract(cv2.add(im,GR[n%5]),G4)
if __name__=='__main__':
    if sys.argv[1]=='stills':
        r=[cv2.resize(pic(int(float(s)*FPS)),(640,360),interpolation=cv2.INTER_AREA) for s in sys.argv[2].split(',')]
        r+=[r[0]*0]*((-len(r))%3); cv2.imwrite(sys.argv[3],np.vstack([np.hstack(r[i:i+3]) for i in range(0,len(r),3)]))
    elif sys.argv[1]=='render':
        a,b=int(sys.argv[2]),int(sys.argv[3]); p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1920x1080','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','veryfast','-threads','1','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',sys.argv[4]],stdin=subprocess.PIPE)
        for n in range(a,b): p.stdin.write(pic(n).tobytes())
        p.stdin.close(); sys.exit(p.wait())
    else: print(TOTAL,int(TOTAL*FPS),CL1)
