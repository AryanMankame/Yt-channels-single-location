"""Short 1, 'Do You Glow in the Dark?', 1080x1920. short1.py stills t,t,.. out.jpg | short1.py render out.mp4"""
import os,sys,math,json,subprocess; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
import numpy as np,cv2,film as f
f.W,f.H=W,H=1080,1920; FPS=30; END=46.0; N=int(END*FPS); ez,cl,mix=f.ez,f.cl,f.mix
yy,xx=np.mgrid[0:H,0:W]; VIG=((1-.30*(((xx-540)/700)**2+((yy-960)/1300)**2)).clip(.45,1)*255).astype('u1')[...,None].repeat(3,2)
GR=[f.rs.integers(0,8,(H,W,1),dtype='u1').repeat(3,2) for _ in range(5)]; G3=np.full((H,W,3),3,'u1')
def tone(x): x=x*1.02; return (np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2)*255+.5)
def den(x): L=math.log(400); y=(np.log1p(x*20)/L).astype('f4'); return (np.exp(cv2.bilateralFilter(y,0,.05,3)*L)-1)/20
def night(l): v=np.clip(l.mean(2)/255,0,1)**1.5; return np.stack([v*92,v*52,v*34],-1)
P={}
def get(k):
    if k in P: return P[k]
    if k=='lit': a=np.fromfile('build/T1.f32','f4').reshape(H,W,-1,3); r=tone(den(a.sum(2)))[:,:,::-1]
    if k=='dark': a=np.fromfile('build/T1.f32','f4').reshape(H,W,-1,3); r=tone(cv2.GaussianBlur(a[:,:,-1].copy(),(0,0),1.2))[:,:,::-1]+night(get('lit').astype('f4'))*1.2
    if k[:2]=='IR': r=cv2.GaussianBlur(np.fromfile(f'build/{k}.f32','f4').reshape(H,W),(0,0),2.4); P[k]=r; return r
    if k=='mug': r=cv2.imread('build/tall_mug_day.png')[:,:,:3]
    if k=='heat': r=cv2.GaussianBlur(cv2.imread('build/tall_mug_heat.png',-1)[:,:,2].astype('f4')/65535*100,(0,0),2); P[k]=r; return r
    P[k]=np.clip(r,0,255).astype('u1'); return P[k]
def mv(im,z,cx=.5,cy=.5): h,w=im.shape[:2]; s=W/w*z; M=np.float32([[s,0,cl(W/2-cx*w*s,W-w*s,0)],[0,s,cl(H/2-cy*h*s,H-h*s,0)]]); return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_LINEAR)
def ir(k,t,z=1,cx=.5,cy=.5): n=cv2.resize(f.SN[int(t*12)%6],(W,H)); return f.heatmap(mv(get(k),z,cx,cy)+n*.16,15,35.6,1.05)
TL=None
def tall(ns):
    global TL
    if TL is None: TL=np.memmap('build/T2.u8','u1','r',shape=(292,1280,720,3)); P['n2']=np.clip(night(np.array(TL[1])[:,:,::-1].astype('f4'))*.85,0,255).astype('u1')
    if ns<0: x=np.array(TL[0])
    else: i=min(289.,max(1.,f.idx(ns))); j=int(i); x=cv2.addWeighted(np.array(TL[j]),1-(i-j),np.array(TL[min(j+1,291)]),i-j,0)
    x=x[:,:,::-1]
    if ns>12: x=cv2.add(np.ascontiguousarray(x),cv2.convertScaleAbs(P['n2'],alpha=ez((ns-12)/60)))
    return cv2.resize(np.ascontiguousarray(x),(W,H),interpolation=cv2.INTER_CUBIC)
def finder(im,t,a): # thermal camera frame
    d=f.D(img=im); 
    for x,y,sx,sy in((80,240,1,1),(1000,240,-1,1),(80,1260,1,-1),(1000,1260,-1,-1)): d.line([(x+sx*90,y),(x,y),(x,y+sy*90)],7,(1,1,1),.85*a)
    v=np.linspace(0,1,24)
    for i in range(24): c=cv2.applyColorMap(np.uint8([[int(255*(1-v[i]))]]),cv2.COLORMAP_INFERNO)[0,0][::-1]/255; d.rr(893,330+i*30,34,31,0,tuple(c),a)
    d.text(910,310,'warm',34,a=a,al='c'); d.text(910,1090,'cool',34,a=a,al='c'); return d.out()
def spectrum(u):
    d=f.D(bg=(.012,.012,.022)); x0,x1=90,700; k=ez(u/.5)
    n=140
    for i in range(n):
        p=i/n; h=mix(275,0,p); c=cv2.cvtColor(np.uint8([[[int(h/2),235,255]]]),cv2.COLOR_HSV2RGB)[0,0]/255; X=mix(x0,x1,p)
        if p<k: d.rr(X,700,(x1-x0)/n+1.5,330,0,tuple(c),.95*min(1,p*14+.15))
    q=ez((u-.35)/.6); d.c.set_source(d.grad((x1,0),(1010,0),[(0,(.95,.05,.03,.75*q)),(.5,(.55,.03,.05,.45*q)),(1,(.2,.0,.05,.12*q))])); d.c.rectangle(x1,700,310,330); d.c.fill(); d.glow(860,865,300,(.9,.08,.05),.45*q)
    d.text(395,640,'what you see',50,a=k,al='c'); d.text(860,640,'infrared',50,(1,.55,.45),q,al='c')
    for i in range(12): d.line([(x1+i*27,690),(x1+i*27+13,690)],4,(1,.5,.4),.8*q); 
    return d.out()
def mug(u,t):
    z=1.14+.05*u/4; im=mv(get('mug'),z,.52,.56); im=f.steam(im,t,505,790,600,620,.95); k=ez((u-1.5)/.8)
    if k>0: h=mv(get('heat'),z,.52,.56); im=cv2.addWeighted(im,1-k,f.heatmap(h+cv2.resize(f.SN[int(t*12)%6],(W,H))*.3,18,66,.8),k,0)
    return im
def split(a,b,y):
    y=int(cl(y,0,H)); o=b.copy(); o[:y]=a[:y]
    if 4<y<H-4: o[y-3:y+3]=245
    return o
SC=[(0,lambda u,t:ir('IRt3',t,1.10-.03*u,.45,.45),0),
 (2.30,lambda u,t:get('lit') if u<.55 else cv2.addWeighted(mv(get('dark'),1.02+.012*u,.5,.42),1,ir('IRt1',t,1.02+.012*u,.5,.42),.0,0),0),
 (4.35,lambda u,t:(lambda k,z:cv2.addWeighted(mv(get('dark'),z,.5,.42),1-.75*k,ir('IRt1',t,z,.5,.42),k,0))(ez(u/2.4)*.9,1.045+.012*u),0),
 (9.85,lambda u,t:mv(get('dark'),1.20-.02*u,.5,.36),.35),(13.55,lambda u,t:spectrum(u),.25),(15.40,mug,.25),(18.95,lambda u,t:ir('IRt2',t,1.55-.05*u,.80,.66),.3),
 (20.70,lambda u,t:finder(ir('IRt2',t,1.0+.03*u,.7,.6),t,ez(u/.35)),.3),(22.85,lambda u,t:mv(get('dark'),1.0+.012*u,.5,.45),0),
 (25.75,lambda u,t:split(ir('IRt1',t,1.035+.012*u,.5,.45),mv(get('dark'),1.035+.012*u,.5,.45),H*ez(u/1.1)),0),(28.90,lambda u,t:ir('IRt3',t,1.0+.03*u,.45,.45),.25),
 (31.45,lambda u,t:split(ir('IRt1',t),get('dark'),H*(.5+.42*math.sin(u*1.75+1.4))),.3),(36.05,lambda u,t:tall(-1),.35),(39.15,lambda u,t:tall(.05+4.2*u),0),(END,None,0)]
SEG=[(0,1.95,"You are|GLOWING|right now"),(2.38,6.68,"Even with|every light|switched off,|your skin|is giving off|LIGHT"),(6.90,9.40,"and it hasn't|stopped for|one second|of your life"),(10.06,13.50,"You can't see it,|because it's|a colour that|your eyes|can't pick up"),(13.84,15.30,"It's called|INFRARED"),(15.51,17.18,"and everything|warm gives it off,"),(17.48,20.14,"from a cup|of coffee|to the bed|you just|got out of"),
 (20.84,22.40,"A thermal camera|can see it, though"),(23.09,25.05,"This is|a completely|dark bedroom"),(25.96,28.40,"And this is|the same bedroom,|through|that camera"),(28.97,31.05,"One of the|brightest things|in it is|the PERSON"),(31.72,35.62,"So a dark room|is only dark|in the colours|that you|can see"),(36.24,38.05,"Which leaves|a stranger|question"),(38.53,39.87,"When you|switch off|a lamp,"),(40.13,41.90,"where does|its light|actually GO?"),(42.73,43.52,"Tell me|your guess,"),(43.69,44.42,"and then|watch the film")]
CAP=[]
for a,b,s in SEG:
    q=s.split('|'); w=[len(x)+3 for x in q]; T=a
    for x,k in zip(q,w): e=T+(b-a)*k/sum(w); CAP.append([T,e,x]); T=e
for i in range(len(CAP)-1): CAP[i][1]=min(CAP[i][1]+.35,CAP[i+1][0])
def caption(im,t):
    for a,b,s in CAP:
        if a<=t<b:
            d=f.D(img=im); c=d.c; hot=s.upper()==s or any(w.strip('?,').isupper() and len(w)>2 for w in s.split()); size=92 if len(s)<15 else 80; k=.92+.08*ez((t-a)/.10); c.select_font_face('Inter',weight=1); c.set_font_size(size); e=c.text_extents(s); c.translate(540,1420); c.scale(k,k); c.move_to(-e[2]/2-e[0],0); c.text_path(s); c.set_line_join(1); c.set_source_rgba(0,0,0,.88); c.set_line_width(17); c.stroke_preserve(); c.set_source_rgb(*((1,.82,.25) if hot else (1,1,1))); c.fill(); return d.out()
    return im
def pic(n):
    t=n/FPS; i=max(j for j in range(len(SC)-1) if SC[j][0]<=t); a,g,x=SC[i]; im=g(t-a,t)
    if x>0 and t-a<x: a0,g0,_=SC[i-1]; im=f.fr(np.ascontiguousarray(g0(t-a0,t)),np.ascontiguousarray(im),(t-a)/x)
    im=cv2.multiply(np.ascontiguousarray(im),VIG,scale=1/255); im=caption(im,t)
    q=ez((t-42.6)/.4)
    if q>0:
        d=f.D(img=im); d.text(540,300,'FULL FILM',54,(1,.82,.25),q,al='c'); d.text(540,400,'Where Does the Light Go',74,a=q,al='c'); d.text(540,496,'When You Turn It Off?',74,a=q,al='c'); im=d.out()
    if 25.9<t<31.3 or 20.9<t<22.8: d=f.D(img=im); d.text(540,1545,'calculated from typical temperatures',32,(.85,.88,.95),.85,False,'c'); im=d.out()
    return cv2.subtract(cv2.add(im,GR[n%5]),G3)
if __name__=='__main__':
    if sys.argv[1]=='stills':
        r=[cv2.resize(pic(int(float(s)*FPS)),(270,480),interpolation=cv2.INTER_AREA) for s in sys.argv[2].split(',')]; r+=[r[0]*0]*((-len(r))%7); cv2.imwrite(sys.argv[3],np.vstack([np.hstack(r[i:i+7]) for i in range(0,len(r),7)]))
    else:
        cv2.setNumThreads(2); p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','build/short1.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','20','-preset','veryfast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
        for n in range(N): p.stdin.write(pic(n).tobytes())
        p.stdin.close(); sys.exit(p.wait())
