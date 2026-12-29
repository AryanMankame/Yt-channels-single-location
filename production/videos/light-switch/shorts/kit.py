"""Shared engine for the 9:16 Shorts of the light film."""
import os,sys,math,json,subprocess; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
import numpy as np,cv2,film as f, cairocffi as C
W,H,FPS=1080,1920,30; ez,cl,mix,PI=f.ez,f.cl,f.mix,math.pi; AMB,BLU=f.AMB,f.BLU
TF=[1.,0.,0.]
class PD(f.D):   # portrait canvas; TF maps the film's 1920x1080 drawings into it
    def __init__(s,bg=(.02,.025,.045),img=None):
        s.a=np.zeros((H,W,4),'u1'); s.id=TF[0]==1. and TF[1]==0.
        if img is not None: s.a[:,:,:3]=img
        s.s=C.ImageSurface.create_for_data(memoryview(s.a).cast('B'),C.FORMAT_RGB24,W,H); s.c=C.Context(s.s); s.c.set_line_cap(C.LINE_CAP_ROUND); s.c.set_line_join(C.LINE_JOIN_ROUND)
        if img is None: s.c.set_source_rgb(*bg); s.c.paint()
        s.c.translate(TF[1],TF[2]); s.c.scale(TF[0],TF[0])
    def text(s,x,y,t,size=34,c=(1,1,1),a=1,bold=True,al='l'):
        if not s.id and al=='l' and x<150: return   # the film's corner labels do not fit here
        super().text(x,y,t,size,c,a,bold,al)
f.D=PD
def sc(fn,s=1.7778,cx=960,cy=540):
    TF[:]=[s,540-cx*s,960-cy*s]
    try: return fn()
    finally: TF[:]=[1.,0.,0.]
rs=np.random.default_rng(11); yy,xx=np.mgrid[0:H,0:W]; VIG=((1-.30*(((xx-540)/700)**2+((yy-960)/1300)**2)).clip(.45,1)*255).astype('u1')[...,None].repeat(3,2)
GR=[rs.integers(0,8,(H,W,1),dtype='u1').repeat(3,2) for _ in range(5)]; G3=np.full((H,W,3),3,'u1'); P={}
def slices(k):
    if k not in P: P[k]=(np.memmap(f'build/{k}.u8','u1','r',shape=(292,1280,720,3)),json.load(open(f'build/{k}.json')))
    return P[k]
def nl(k):
    if k+'n' not in P: v=np.clip(np.array(slices(k)[0][1]).astype('f4').mean(2)/255,0,1)**1.5; P[k+'n']=np.clip(np.stack([v*92,v*52,v*34],-1)*1.1,0,255).astype('u1')
    return P[k+'n']
def left(k,ns):
    t=slices(k)[1]; i=f.idx(max(ns,.06))
    if i<289: j=int(i); return (t[j]+(t[j+1]-t[j])*(i-j))/t[1]
    tau=-(20*1.4)/math.log(t[289]/t[269]); return t[289]/t[1]*math.exp(-(ns-80.6)/tau)
def mv(im,z,cx=.5,cy=.5): h,w=im.shape[:2]; s=W/w*z; M=np.float32([[s,0,cl(W/2-cx*w*s,W-w*s,0)],[0,s,cl(H/2-cy*h*s,H-h*s,0)]]); return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_CUBIC if z<1.02 else cv2.INTER_LINEAR)
def room(k,ns=-1,z=1.,cx=.5,cy=.5,boost=0):
    m=slices(k)[0]
    if ns<0: x=np.array(m[0])
    else:
        i=max(1.,f.idx(ns))
        if i<289: j=int(i); x=cv2.addWeighted(np.array(m[j]),1-(i-j),np.array(m[j+1]),i-j,0)
        else: w=cl(left(k,ns)/left(k,80.5))**.5; x=cv2.addWeighted(np.array(m[289]),w,np.array(m[291]),1-w,0)
    x=np.ascontiguousarray(x[:,:,::-1])
    if boost:   # deeper shadow where the light has already gone (labelled on screen)
        if k+'r' not in P: P[k+'r']=cv2.GaussianBlur(np.array(m[1]).mean(2).astype('f4'),(0,0),1.2)+6
        r=np.clip((cv2.GaussianBlur(x.mean(2).astype('f4'),(0,0),1.2)+6)/P[k+'r'],0,1); r=np.clip((r-.52)/.44,0,1); r=(r*r*(3-2*r))[...,None]; y=x.astype('f4'); x=np.clip(y*(1-boost*.80*(1-r))+np.array([30,14,5],'f4')*(1-r)*boost,0,255).astype('u1')
    if ns>12: x=cv2.add(x,cv2.convertScaleAbs(nl(k),alpha=ez((ns-12)/70)))
    return mv(x,z,cx,cy)
def warm(k,amt,dim=0.,z=1.,cx=.5,cy=.5):
    if k+'h' not in P:
        l=cv2.GaussianBlur(np.array(slices(k)[0][1]).mean(2).astype('u1'),(0,0),1.5); d=np.array(slices(k)[0][291]).mean(2); l=np.clip(l-2.*d,0,255).astype('u1'); v=np.arange(256)/255.
        P[k+'h']=cv2.LUT(cv2.merge([l,l,l]),np.stack([v**2.4*50,v**1.6*112,v**1.1*226],1).clip(0,255).astype('u1')[None])
    return cv2.addWeighted(room(k,-1,z,cx,cy),1-dim,mv(P[k+'h'],z,cx,cy),amt,0)
def ir(k,t,z=1,cx=.5,cy=.5):
    if k not in P: P[k]=cv2.GaussianBlur(np.fromfile(f'build/{k}.f32','f4').reshape(H,W),(0,0),2.4)
    return f.heatmap(mv(P[k],z,cx,cy)+cv2.resize(f.SN[int(t*12)%6],(W,H))*.16,15,35.6,1.05)
def img(n):
    if n not in P: P[n]=cv2.imread(f'build/{n}.png')[:,:,:3]
    return P[n]
CAMS=dict(T2=((1.75,1.45,4.45),(2.62,1.05,.6),74),TT=((2.86,2.35,3.05),(2.86,.62,1.15),62),TE=((.35,2.45,4.30),(2.55,.75,1.2),76))
def cam(k,p):
    E,L,fov=CAMS[k]; E,L,p=map(np.array,(E,L,p)); g=L-E; g=g/np.linalg.norm(g); r=np.cross(g,(0,1,0)); r/=np.linalg.norm(r); u=np.cross(r,g); q=p-E; z=max(q@g,.05); h=math.tan(math.radians(fov/2)); return (540+q@r/z/h*960,960-q@u/z/h*960)
def bounce(im,k,u,v=2.6,paths=None):
    d=PD(img=im)
    for n,(pp,c) in enumerate(((f.PT,(1,.80,.42)),(f.PT2,(1,.62,.35)),(f.PT3,(1,.92,.65)))):
        s=max(0,u-n*.3)*v; al=1.
        for i in range(len(pp)-1):
            l=math.dist(pp[i],pp[i+1]); q=cl(s/l)
            if q<=0: break
            B=np.array(pp[i])+(np.array(pp[i+1])-pp[i])*q; d.beam([cam(k,pp[i]),cam(k,B)],c,al*(.85 if q<1 else .42),1.3)
            if q<1: d.glow(*cam(k,B),75,c,al)
            else: d.glow(*cam(k,pp[i+1]),mix(130,55,cl((s-l)/2)),c,al*.65)
            s-=l; al*=.80
    return d.out()
def txt(im,items):
    d=PD(img=im)
    for x,y,t,s,c,a in items: d.text(x,y,t,s,c,a,al='c')
    return d.out()
def caps(SEG):
    CAP=[]
    for a,b,s in SEG:
        q=s.split('|'); w=[len(x)+3 for x in q]; T=a
        for x,k in zip(q,w): e=T+(b-a)*k/sum(w); CAP.append([T,e,x]); T=e
    for i in range(len(CAP)-1): CAP[i][1]=min(CAP[i][1]+.35,CAP[i+1][0])
    return CAP
def caption(im,t,CAP,y=1420):
    for a,b,s in CAP:
        if a<=t<b:
            d=PD(img=im); c=d.c; hot=any(w.strip('?,.').isupper() and len(w.strip('?,.'))>2 for w in s.split()); size=92 if len(s)<15 else 80; c.select_font_face('Inter',weight=1); c.set_font_size(size); e=c.text_extents(s)
            if e[2]>960: size*=960/e[2]; c.set_font_size(size); e=c.text_extents(s)
            k=.92+.08*ez((t-a)/.10); c.translate(540,y); c.scale(k,k); c.move_to(-e[2]/2-e[0],0); c.text_path(s); c.set_line_join(1); c.set_source_rgba(0,0,0,.88); c.set_line_width(17); c.stroke_preserve(); c.set_source_rgb(*((1,.82,.25) if hot else (1,1,1))); c.fill(); return d.out()
    return im
def card(im,q):
    return txt(im,[(540,270,'FULL FILM',50,(1,.82,.25),q),(540,360,'Where Does the Light Go',70,(1,1,1),q),(540,446,'When You Turn It Off?',70,(1,1,1),q)]) if q>0 else im
def main(name,SC,SEG,END,clicks,card_at):
    CAP=caps(SEG); SC=SC+[(END,None,0)]; N=int(END*FPS)
    def pic(n):
        t=n/FPS; i=max(j for j in range(len(SC)-1) if SC[j][0]<=t); a,g,x=SC[i]; im=np.ascontiguousarray(g(t-a,t))
        if x>0 and t-a<x and i: a0,g0,_=SC[i-1]; im=f.fr(np.ascontiguousarray(g0(t-a0,t)),im,(t-a)/x)
        im=cv2.multiply(im,VIG,scale=1/255); im=caption(im,t,CAP); im=card(im,ez((t-card_at)/.4)); return cv2.subtract(cv2.add(im,GR[n%5]),G3)
    if sys.argv[1]=='stills':
        r=[cv2.resize(pic(int(float(s)*FPS)),(270,480),interpolation=cv2.INTER_AREA) for s in sys.argv[2].split(',')]; r+=[r[0]*0]*((-len(r))%8); cv2.imwrite(sys.argv[3],np.vstack([np.hstack(r[i:i+8]) for i in range(0,len(r),8)])); return
    # sound: voice and real light-switch clicks only
    R=48000; run=lambda y,af:np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar','48000','-ac','1','-i','-','-af',af,'-ar','48000','-f','f32le','-'],input=y.astype('f4').tobytes(),capture_output=True,check=True).stdout,'f4').copy()
    import re; lufs=lambda y:float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar','48000','-ac','1','-i','-','-af','ebur128','-f','null','-'],input=y.astype('f4').tobytes(),capture_output=True).stderr.decode())[-1])
    v=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'../../../out/light-voice/{name}.wav','-ar','48000','-ac','1','-f','f32le','-'],capture_output=True).stdout,'f4').copy()
    v=run(v,'highpass=f=75,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=0.09:ratio=2.5:attack=6:release=140:knee=4,deesser=i=0.25'); x=np.zeros(int(END*R),'f4'); m=min(len(v),len(x)); x[:m]=v[:m]; x*=10**((-13.4-lufs(x))/20)
    T=np.arange(int(.12*R))/R; c=.55*np.exp(-T*170)*np.convolve(rs.standard_normal(len(T)),np.ones(3)/3,'same')+.5*np.exp(-T*95)*np.sin(2*PI*880*T)+.35*np.exp(-T*60)*np.sin(2*PI*190*T)
    for a in clicks: i=int(a*R); x[i:i+len(c)]+=(c*.55).astype('f4')
    x=run(x,'aresample=192000,alimiter=limit=0.80:attack=4:release=60:level=false,aresample=48000'); print(name,'loudness',lufs(x)); wv=f'build/{name}.wav'; subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar','48000','-ac','1','-i','-','-ac','2','-c:a','pcm_s16le',wv],input=x.astype('f4').tobytes(),check=True)
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i',wv,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','20','-preset','veryfast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
    for n in range(N): p.stdin.write(pic(n).tobytes())
    p.stdin.close(); sys.exit(p.wait())
